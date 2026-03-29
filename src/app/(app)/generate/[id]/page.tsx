import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db, generations } from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { GenerationResult } from "./generation-result";

export default async function GenerationPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;

  const [generation] = await db
    .select()
    .from(generations)
    .where(and(eq(generations.id, id), eq(generations.userId, session!.user.id)));

  if (!generation) notFound();

  return <GenerationResult generation={generation} />;
}
