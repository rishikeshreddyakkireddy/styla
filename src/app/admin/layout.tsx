import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Link from "next/link";
import { Sparkles, Shield } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/gallery");

  return (
    <div className="min-h-screen bg-black">
      <header className="sticky top-0 z-50 border-b border-zinc-800/50 bg-black/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/gallery" className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-bold text-white tracking-tight">Styla</span>
            </Link>
            <div className="flex items-center gap-1 text-violet-400 text-sm">
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </div>
          </div>
          <nav className="flex items-center gap-4 text-sm text-zinc-400">
            <Link href="/admin" className="hover:text-white transition-colors">Dashboard</Link>
            <Link href="/admin/styles" className="hover:text-white transition-colors">Styles</Link>
            <Link href="/admin/users" className="hover:text-white transition-colors">Users</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
