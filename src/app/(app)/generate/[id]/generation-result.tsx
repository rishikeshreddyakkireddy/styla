"use client";

import Image from "next/image";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Share2, ArrowLeft, RefreshCw, Sparkles, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { Generation } from "@/lib/db/schema";

export function GenerationResult({ generation }: { generation: Generation }) {
  async function handleDownload() {
    if (!generation.outputImageUrl) return;
    const a = document.createElement("a");
    a.href = generation.outputImageUrl;
    a.download = `styla-${generation.styleName.toLowerCase().replace(/\s+/g, "-")}.png`;
    a.click();
  }

  async function handleShare() {
    try {
      await navigator.share({
        title: `My ${generation.styleName} style — Styla`,
        text: "Check out my AI styled photo!",
        url: window.location.href,
      });
    } catch {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard");
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      <Link href="/gallery" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm">
        <ArrowLeft className="w-4 h-4" /> Back to styles
      </Link>

      {/* Result card */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden">
        {generation.status === "completed" && generation.outputImageUrl ? (
          <>
            <div className="relative aspect-square">
              <Image
                src={generation.outputImageUrl}
                alt={`${generation.styleName} result`}
                fill
                className="object-cover"
              />
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-lg font-bold text-white">{generation.styleName}</h1>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400 capitalize">
                      {generation.provider}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-zinc-500">
                      <Sparkles className="w-3 h-3" /> {generation.creditsCost} credit{generation.creditsCost !== 1 ? "s" : ""}
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <Button onClick={handleDownload} className="flex-1 bg-white text-black hover:bg-zinc-100 gap-2">
                  <Download className="w-4 h-4" /> Download
                </Button>
                <Button onClick={handleShare} variant="outline" className="flex-1 border-zinc-700 text-zinc-300 hover:text-white gap-2">
                  <Share2 className="w-4 h-4" /> Share
                </Button>
              </div>
            </div>
          </>
        ) : generation.status === "failed" ? (
          <div className="p-8 text-center space-y-4">
            <XCircle className="w-12 h-12 text-red-400 mx-auto" />
            <h2 className="text-lg font-semibold text-white">Generation failed</h2>
            <p className="text-sm text-zinc-400">Your credits have been refunded.</p>
            {generation.errorMessage && (
              <p className="text-xs text-zinc-600 font-mono bg-zinc-900 p-3 rounded-lg">{generation.errorMessage}</p>
            )}
            <Link
                href="/gallery"
                className={buttonVariants({ className: "gap-2" })}
              >
                <RefreshCw className="w-4 h-4" /> Try again
              </Link>
          </div>
        ) : (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full border-2 border-violet-500 border-t-transparent animate-spin mx-auto" />
            <p className="text-zinc-400">Processing your image…</p>
          </div>
        )}
      </div>

      <div className="text-center">
        <Link
          href="/gallery"
          className={buttonVariants({ variant: "outline", className: "border-zinc-700 text-zinc-400 hover:text-white gap-2" })}
        >
          <Sparkles className="w-4 h-4" /> Try another style
        </Link>
      </div>
    </div>
  );
}
