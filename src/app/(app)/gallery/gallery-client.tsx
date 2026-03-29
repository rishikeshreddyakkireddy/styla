"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StyleCard } from "@/components/shared/style-card";
import { PhotoUpload } from "@/components/shared/photo-upload";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

interface StyleItem {
  id: string;
  name: string;
  description?: string | null;
  category: string;
  sampleImageUrl: string;
  creditCost: number;
  isTrending: boolean;
  totalGenerations: number;
}

interface GalleryClientProps {
  styles: StyleItem[];
  categories: string[];
}

export function GalleryClient({ styles, categories }: GalleryClientProps) {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStyle, setSelectedStyle] = useState<StyleItem | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const filtered = selectedCategory === "All"
    ? styles
    : styles.filter((s) => s.category === selectedCategory);

  async function handleGenerate() {
    if (!selectedStyle || !photoBase64) return;
    setIsGenerating(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ styleId: selectedStyle.id, imageBase64: photoBase64 }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 402) {
          toast.error("Not enough credits", {
            description: `You need ${data.required} credits but have ${data.credits}.`,
            action: { label: "Buy credits", onClick: () => router.push("/pricing") },
          });
          return;
        }
        throw new Error(data.error ?? "Generation failed");
      }
      await update(); // refresh session credits
      router.push(`/generate/${data.generationId}`);
    } catch (error) {
      toast.error("Generation failed", { description: String(error) });
    } finally {
      setIsGenerating(false);
    }
  }

  const canGenerate = selectedStyle && photoBase64 && !isGenerating;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Choose your style</h1>
          <p className="text-zinc-400 mt-1">Pick a style, upload your photo — we handle the rest.</p>
        </div>
        {session?.user && (
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-300 border-zinc-700">
            <Sparkles className="w-3 h-3 mr-1 text-violet-400" />
            {session.user.credits} credits
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8">
        {/* Left: style selection */}
        <div className="space-y-4">
          {/* Category tabs */}
          <div className="flex gap-2 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  selectedCategory === cat
                    ? "bg-violet-600 text-white"
                    : "bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Style grid */}
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-zinc-500">
              No styles in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((style) => (
                <StyleCard
                  key={style.id}
                  {...style}
                  isSelected={selectedStyle?.id === style.id}
                  onSelect={() => setSelectedStyle(style)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right: upload + generate panel */}
        <div className="lg:sticky lg:top-20 h-fit space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-wide">
              Your Photo
            </h2>
            <PhotoUpload
              onUpload={(b64, preview) => { setPhotoBase64(b64); setPhotoPreview(preview); }}
              onRemove={() => { setPhotoBase64(null); setPhotoPreview(null); }}
              preview={photoPreview}
              disabled={isGenerating}
            />

            {/* Selected style preview */}
            {selectedStyle && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{selectedStyle.name}</p>
                  <p className="text-xs text-zinc-500">{selectedStyle.creditCost} credit{selectedStyle.creditCost !== 1 ? "s" : ""}</p>
                </div>
              </div>
            )}

            {/* Generate button */}
            <Button
              className="w-full bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white font-semibold h-11 rounded-xl gap-2 disabled:opacity-50"
              disabled={!canGenerate}
              onClick={handleGenerate}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Generating…
                </>
              ) : (
                <>
                  Generate <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>

            {!selectedStyle && (
              <p className="text-xs text-zinc-600 text-center">← Select a style to continue</p>
            )}
            {selectedStyle && !photoBase64 && (
              <p className="text-xs text-zinc-600 text-center">Upload your photo to generate</p>
            )}
          </div>

          {/* Privacy note */}
          <p className="text-xs text-zinc-600 text-center px-2">
            Your photo is processed once and deleted within 24h. We never train on your images.
          </p>
        </div>
      </div>
    </div>
  );
}
