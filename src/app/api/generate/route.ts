import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, styles, generations, creditTransactions, users } from "@/lib/db";
import { generateImage, resolveProvider } from "@/lib/ai/orchestrator";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";

const generateSchema = z.object({
  styleId: z.string().uuid(),
  imageBase64: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
  }

  const { styleId, imageBase64 } = parsed.data;

  // Fetch style
  const [style] = await db.select().from(styles).where(eq(styles.id, styleId));
  if (!style || !style.isActive) {
    return NextResponse.json({ error: "Style not found" }, { status: 404 });
  }

  // Check credits
  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user || user.isBanned) {
    return NextResponse.json({ error: "Account unavailable" }, { status: 403 });
  }
  if (user.credits < style.creditCost) {
    return NextResponse.json({ error: "Insufficient credits", credits: user.credits, required: style.creditCost }, { status: 402 });
  }

  // Deduct credits atomically
  const [updatedUser] = await db
    .update(users)
    .set({ credits: sql`${users.credits} - ${style.creditCost}` })
    .where(eq(users.id, session.user.id))
    .returning({ credits: users.credits });

  // Create generation record
  const provider = resolveProvider(user.tier, style.provider);
  const [generation] = await db
    .insert(generations)
    .values({
      userId: session.user.id,
      styleId: style.id,
      styleName: style.name,
      inputImageUrl: null,
      provider,
      creditsCost: style.creditCost,
      status: "processing",
    })
    .returning();

  try {
    const result = await generateImage({
      prompt: style.hiddenPrompt,
      negativePrompt: style.negativePrompt ?? undefined,
      imageBase64,
      provider,
    });

    // Update generation with result
    await db
      .update(generations)
      .set({ outputImageUrl: result.imageUrl, status: "completed" })
      .where(eq(generations.id, generation.id));

    // Log credit transaction
    await db.insert(creditTransactions).values({
      userId: session.user.id,
      amount: -style.creditCost,
      reason: `Generated "${style.name}"`,
      generationId: generation.id,
    });

    // Increment style generation count
    await db
      .update(styles)
      .set({ totalGenerations: sql`${styles.totalGenerations} + 1` })
      .where(eq(styles.id, style.id));

    return NextResponse.json({
      generationId: generation.id,
      imageUrl: result.imageUrl,
      creditsRemaining: updatedUser.credits,
    });
  } catch (error) {
    // Refund credits on failure
    await db
      .update(users)
      .set({ credits: sql`${users.credits} + ${style.creditCost}` })
      .where(eq(users.id, session.user.id));

    await db
      .update(generations)
      .set({ status: "failed", errorMessage: String(error) })
      .where(eq(generations.id, generation.id));

    console.error("Generation failed:", error);

    const errorMessage = String(error);
    let userMessage = "Generation failed. Credits refunded.";
    if (errorMessage.includes("public_figure") || errorMessage.includes("public figure")) {
      userMessage = "Our AI provider detected a public figure in this photo and cannot process it. Please use a personal photo. Credits refunded.";
    } else if (errorMessage.includes("content_moderation") || errorMessage.includes("NSFW")) {
      userMessage = "This image was flagged by content moderation and cannot be processed. Credits refunded.";
    } else if (errorMessage.includes("429") || errorMessage.includes("quota") || errorMessage.includes("RESOURCE_EXHAUSTED")) {
      userMessage = "AI provider quota exceeded. Please try again in a moment. Credits refunded.";
    }

    return NextResponse.json({ error: userMessage, detail: errorMessage }, { status: 500 });
  }
}
