import { NextRequest, NextResponse } from "next/server";
import { db, styles } from "@/lib/db";
import { auth } from "@/lib/auth";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";

// GET /api/styles — public, returns active styles
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");

  const conditions = [eq(styles.isActive, true)];
  if (category && category !== "all") {
    conditions.push(eq(styles.category, category));
  }

  const result = await db
    .select({
      id: styles.id,
      name: styles.name,
      description: styles.description,
      category: styles.category,
      sampleImageUrl: styles.sampleImageUrl,
      creditCost: styles.creditCost,
      isTrending: styles.isTrending,
      totalGenerations: styles.totalGenerations,
    })
    .from(styles)
    .where(and(...conditions))
    .orderBy(desc(styles.isTrending), desc(styles.totalGenerations), styles.sortOrder);

  return NextResponse.json(result);
}

// POST /api/styles — admin only
export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const styleSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    category: z.string().min(1),
    sampleImageUrl: z.string().url(),
    hiddenPrompt: z.string().min(1),
    negativePrompt: z.string().optional(),
    provider: z.enum(["stability", "falai", "gemini", "openai"]).default("stability"),
    creditCost: z.number().int().min(1).default(1),
    sortOrder: z.number().int().default(0),
  });

  const body = await req.json();
  const parsed = styleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });
  }

  const [style] = await db.insert(styles).values(parsed.data).returning();
  return NextResponse.json(style, { status: 201 });
}
