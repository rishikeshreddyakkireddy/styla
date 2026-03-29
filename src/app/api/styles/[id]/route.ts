import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, styles } from "@/lib/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

// PATCH /api/styles/[id] — admin only
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const updateSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    sampleImageUrl: z.string().url().optional(),
    hiddenPrompt: z.string().min(1).optional(),
    negativePrompt: z.string().optional(),
    provider: z.enum(["stability", "falai", "gemini", "openai"]).optional(),
    creditCost: z.number().int().min(1).optional(),
    isActive: z.boolean().optional(),
    isTrending: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  });

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });
  }

  const [updated] = await db
    .update(styles)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(styles.id, id))
    .returning();

  if (!updated) return NextResponse.json({ error: "Style not found" }, { status: 404 });
  return NextResponse.json(updated);
}

// DELETE /api/styles/[id] — admin only
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  await db.update(styles).set({ isActive: false }).where(eq(styles.id, id));
  return NextResponse.json({ success: true });
}
