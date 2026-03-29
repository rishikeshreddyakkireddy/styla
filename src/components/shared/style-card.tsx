"use client";

import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp, Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface StyleCardProps {
  id: string;
  name: string;
  description?: string | null;
  category: string;
  sampleImageUrl: string;
  creditCost: number;
  isTrending: boolean;
  totalGenerations: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export function StyleCard({
  id, name, description, category, sampleImageUrl,
  creditCost, isTrending, totalGenerations, isSelected, onSelect,
}: StyleCardProps) {
  const formattedCount = totalGenerations > 1000
    ? `${(totalGenerations / 1000).toFixed(1)}k`
    : totalGenerations.toString();

  return (
    <button
      onClick={() => onSelect(id)}
      className={cn(
        "group relative rounded-2xl overflow-hidden border-2 transition-all duration-200 text-left w-full",
        isSelected
          ? "border-violet-500 ring-2 ring-violet-500/30 scale-[1.02]"
          : "border-zinc-800 hover:border-zinc-600"
      )}
    >
      {/* Sample image */}
      <div className="aspect-[3/4] relative bg-zinc-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sampleImageUrl}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

        {/* Trending badge */}
        {isTrending && (
          <div className="absolute top-2 left-2">
            <Badge className="bg-orange-500/90 text-white border-0 text-xs gap-1">
              <TrendingUp className="w-3 h-3" /> Trending
            </Badge>
          </div>
        )}

        {/* Selected indicator */}
        {isSelected && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-violet-500 flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}

        {/* Bottom info */}
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <p className="text-white font-semibold text-sm leading-tight">{name}</p>
          {description && (
            <p className="text-zinc-400 text-xs mt-0.5 line-clamp-1">{description}</p>
          )}
          <div className="flex items-center justify-between mt-2">
            <span className="flex items-center gap-1 text-xs text-zinc-400">
              <Users className="w-3 h-3" />
              {formattedCount}
            </span>
            <span className="flex items-center gap-1 text-xs font-medium text-violet-300">
              <Sparkles className="w-3 h-3" />
              {creditCost} cr
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}
