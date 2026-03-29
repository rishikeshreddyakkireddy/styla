"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { History, CreditCard, LogOut, Shield, Sparkles } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavbarProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
    credits: number;
    tier: string;
    role: string;
  };
}

export function Navbar({ user }: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800/50 bg-black/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/gallery" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">Styla</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
          <Link href="/gallery" className="hover:text-white transition-colors">Styles</Link>
          <Link href="/history" className="hover:text-white transition-colors">My Gallery</Link>
          <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
        </nav>

        <div className="flex items-center gap-3">
          {/* Credit balance */}
          <Link href="/pricing">
            <Badge variant="secondary" className="bg-violet-500/20 text-violet-300 border-violet-500/30 hover:bg-violet-500/30 transition-colors cursor-pointer">
              <Sparkles className="w-3 h-3 mr-1" />
              {user.credits} credits
            </Badge>
          </Link>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger render={
              <button className="rounded-full ring-2 ring-zinc-700 hover:ring-violet-500/50 transition-all">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user.image ?? undefined} alt={user.name ?? "User"} />
                  <AvatarFallback className="bg-zinc-800 text-zinc-300 text-xs">
                    {user.name?.[0]?.toUpperCase() ?? "U"}
                  </AvatarFallback>
                </Avatar>
              </button>
            } />
            <DropdownMenuContent align="end" className="w-52 bg-zinc-900 border-zinc-800">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                <Badge variant="outline" className="mt-1 text-xs capitalize border-zinc-700 text-zinc-400">
                  {user.tier}
                </Badge>
              </div>
              <DropdownMenuSeparator className="bg-zinc-800" />
              <DropdownMenuItem
                className="flex items-center gap-2 text-zinc-300 hover:text-white cursor-pointer"
                onClick={() => window.location.href = "/history"}
              >
                <History className="w-4 h-4" /> My Gallery
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-2 text-zinc-300 hover:text-white cursor-pointer"
                onClick={() => window.location.href = "/pricing"}
              >
                <CreditCard className="w-4 h-4" /> Buy Credits
              </DropdownMenuItem>
              {user.role === "admin" && (
                <>
                  <DropdownMenuSeparator className="bg-zinc-800" />
                  <DropdownMenuItem
                    className="flex items-center gap-2 text-violet-400 hover:text-violet-300 cursor-pointer"
                    onClick={() => window.location.href = "/admin"}
                  >
                    <Shield className="w-4 h-4" /> Admin Panel
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator className="bg-zinc-800" />
              <DropdownMenuItem
                className="flex items-center gap-2 text-red-400 hover:text-red-300 cursor-pointer"
                onClick={() => signOut({ callbackUrl: "/login" })}
              >
                <LogOut className="w-4 h-4" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
