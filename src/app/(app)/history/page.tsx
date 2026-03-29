import { auth } from "@/lib/auth";
import { db, generations } from "@/lib/db";
import { eq, desc } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Clock, CheckCircle2, XCircle } from "lucide-react";

export default async function HistoryPage() {
  const session = await auth();

  const userGenerations = await db
    .select()
    .from(generations)
    .where(eq(generations.userId, session!.user.id))
    .orderBy(desc(generations.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Gallery</h1>
        <p className="text-zinc-400 mt-1">{userGenerations.length} generation{userGenerations.length !== 1 ? "s" : ""}</p>
      </div>

      {userGenerations.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-zinc-900 flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8 text-zinc-600" />
          </div>
          <p className="text-zinc-400">No generations yet. Go create something!</p>
          <Link
            href="/gallery"
            className="inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-4 h-8 text-sm font-medium transition-colors hover:opacity-90"
          >
            Browse Styles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {userGenerations.map((gen) => (
            <Link
              key={gen.id}
              href={`/generate/${gen.id}`}
              className="group relative rounded-xl overflow-hidden border border-zinc-800 hover:border-zinc-600 transition-all"
            >
              <div className="aspect-square relative bg-zinc-900">
                {gen.outputImageUrl ? (
                  <Image
                    src={gen.outputImageUrl}
                    alt={gen.styleName}
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {gen.status === "processing" ? (
                      <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-400" />
                    )}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-2">
                  <p className="text-xs text-white font-medium truncate">{gen.styleName}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    {gen.status === "completed" ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    ) : gen.status === "failed" ? (
                      <XCircle className="w-3 h-3 text-red-400" />
                    ) : (
                      <Clock className="w-3 h-3 text-zinc-400" />
                    )}
                    <Badge variant="outline" className="text-[10px] px-1 py-0 border-zinc-700 text-zinc-400 capitalize">
                      {gen.provider}
                    </Badge>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
