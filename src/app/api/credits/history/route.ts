import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, generations } from "@/lib/db";
import { eq, desc } from "drizzle-orm";

// GET /api/credits/history — user's generation history
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const history = await db
    .select()
    .from(generations)
    .where(eq(generations.userId, session.user.id))
    .orderBy(desc(generations.createdAt))
    .limit(50);

  return NextResponse.json(history);
}
