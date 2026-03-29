"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Check, Loader2 } from "lucide-react";
import { CREDIT_PACKS, SUBSCRIPTION_PLANS } from "@/lib/stripe/plans";
import { toast } from "sonner";

export default function PricingPage() {
  const [loading, setLoading] = useState<string | null>(null);

  async function handleCheckout(type: "pack" | "subscription", id: string) {
    setLoading(id);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(type === "pack" ? { type: "pack", packId: id } : { type: "subscription", planId: id }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else throw new Error(data.error);
    } catch (err) {
      toast.error("Checkout failed", { description: String(err) });
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white">Simple, transparent pricing</h1>
        <p className="text-zinc-400 mt-2">Start free. Pay only when you need more.</p>
      </div>

      {/* Subscriptions */}
      <div>
        <h2 className="text-lg font-semibold text-zinc-300 mb-4">Monthly plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border p-5 space-y-4 relative ${
                "popular" in plan && plan.popular
                  ? "border-violet-500 bg-violet-500/5"
                  : "border-zinc-800 bg-zinc-950"
              }`}
            >
              {"popular" in plan && plan.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-violet-600 text-white border-0">
                  Most popular
                </Badge>
              )}
              <div>
                <h3 className="font-bold text-white text-lg">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-bold text-white">${(plan.price / 100).toFixed(0)}</span>
                  <span className="text-zinc-500 text-sm">/month</span>
                </div>
              </div>
              <ul className="space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-zinc-300">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                className="w-full"
                variant={"popular" in plan && plan.popular ? "default" : "outline"}
                onClick={() => handleCheckout("subscription", plan.id)}
                disabled={loading === plan.id}
              >
                {loading === plan.id ? <Loader2 className="w-4 h-4 animate-spin" /> : `Get ${plan.name}`}
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Credit packs */}
      <div>
        <h2 className="text-lg font-semibold text-zinc-300 mb-4">One-time credit packs</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {CREDIT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className={`rounded-2xl border p-5 space-y-3 relative ${
                pack.popular ? "border-violet-500 bg-violet-500/5" : "border-zinc-800 bg-zinc-950"
              }`}
            >
              {pack.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-violet-600 text-white border-0">
                  Best value
                </Badge>
              )}
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-violet-500/20 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <p className="font-bold text-white">{pack.credits} Credits</p>
                  <p className="text-zinc-500 text-sm">${(pack.price / 100).toFixed(0)} one-time</p>
                </div>
              </div>
              <Button
                className="w-full"
                variant="outline"
                onClick={() => handleCheckout("pack", pack.id)}
                disabled={loading === pack.id}
              >
                {loading === pack.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Buy now"}
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Free tier note */}
      <div className="text-center p-6 rounded-2xl border border-zinc-800 bg-zinc-950">
        <p className="text-zinc-300">
          <span className="font-semibold text-white">New users get 10 free credits</span> on signup — no card required.
        </p>
        <p className="text-zinc-500 text-sm mt-1">1 standard credit = 1 generation with Stability AI. 3 credits = HD generation with OpenAI or Gemini.</p>
      </div>
    </div>
  );
}
