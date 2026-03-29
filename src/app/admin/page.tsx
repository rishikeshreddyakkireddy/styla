import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db, users, generations, styles, orders } from "@/lib/db";
import { count, sum, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Palette, Zap, DollarSign, ArrowRight } from "lucide-react";

export default async function AdminPage() {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/gallery");

  const [[userCount], [genCount], [styleCount], revenue] = await Promise.all([
    db.select({ count: count() }).from(users),
    db.select({ count: count() }).from(generations),
    db.select({ count: count() }).from(styles).where(eq(styles.isActive, true)),
    db.select({ total: sum(orders.amount) }).from(orders).where(eq(orders.status, "completed")),
  ]);

  const recentGenerations = await db
    .select({ id: generations.id, styleName: generations.styleName, status: generations.status, provider: generations.provider, createdAt: generations.createdAt, userId: generations.userId })
    .from(generations)
    .orderBy(desc(generations.createdAt))
    .limit(10);

  const stats = [
    { label: "Total Users", value: userCount.count, icon: Users, color: "text-blue-400" },
    { label: "Generations", value: genCount.count, icon: Zap, color: "text-violet-400" },
    { label: "Active Styles", value: styleCount.count, icon: Palette, color: "text-pink-400" },
    { label: "Revenue", value: `$${((Number(revenue[0]?.total) || 0) / 100).toFixed(2)}`, icon: DollarSign, color: "text-emerald-400" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-zinc-400 mt-1">Manage Styla</p>
        </div>
        <Badge className="bg-violet-500/20 text-violet-300 border-violet-500/30">Admin</Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <stat.icon className={`w-5 h-5 ${stat.color} mb-3`} />
            <p className="text-2xl font-bold text-white">{stat.value}</p>
            <p className="text-sm text-zinc-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/admin/styles" className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 hover:border-zinc-600 transition-colors group">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">Style Catalog</h2>
              <p className="text-zinc-500 text-sm mt-1">Create and manage style templates</p>
            </div>
            <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-white transition-colors" />
          </div>
        </Link>
        <Link href="/admin/users" className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 hover:border-zinc-600 transition-colors group">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">User Management</h2>
              <p className="text-zinc-500 text-sm mt-1">View, ban, and adjust credits</p>
            </div>
            <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-white transition-colors" />
          </div>
        </Link>
      </div>

      {/* Recent generations */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden">
        <div className="p-5 border-b border-zinc-800">
          <h2 className="font-semibold text-white">Recent Generations</h2>
        </div>
        <div className="divide-y divide-zinc-800">
          {recentGenerations.map((gen) => (
            <div key={gen.id} className="px-5 py-3 flex items-center justify-between">
              <div>
                <p className="text-sm text-white font-medium">{gen.styleName}</p>
                <p className="text-xs text-zinc-500">{gen.userId.slice(0, 8)}… · {new Date(gen.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400 capitalize">{gen.provider}</Badge>
                <Badge
                  variant="outline"
                  className={`text-xs capitalize ${
                    gen.status === "completed" ? "border-emerald-700 text-emerald-400"
                    : gen.status === "failed" ? "border-red-700 text-red-400"
                    : "border-zinc-700 text-zinc-400"
                  }`}
                >
                  {gen.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
