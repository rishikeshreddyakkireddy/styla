// Shared constants — safe to import in client and server components
export const CREDIT_PACKS = [
  { id: "pack_50", credits: 50, price: 500, label: "50 credits", popular: false },
  { id: "pack_200", credits: 200, price: 1500, label: "200 credits", popular: true },
  { id: "pack_600", credits: 600, price: 4000, label: "600 credits", popular: false },
] as const;

export const SUBSCRIPTION_PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: 900,
    interval: "month" as const,
    credits: 100,
    features: ["100 credits/month", "No watermarks", "No ads", "All standard styles"],
    stripePriceId: process.env.STRIPE_STARTER_PRICE_ID ?? "",
  },
  {
    id: "pro",
    name: "Pro",
    price: 2900,
    interval: "month" as const,
    credits: 500,
    features: ["500 credits/month", "HD output", "All AI models", "Face consistency (Phase 2)"],
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID ?? "",
    popular: true,
  },
  {
    id: "business",
    name: "Business",
    price: 9900,
    interval: "month" as const,
    credits: -1,
    features: ["Unlimited credits", "API access", "White-label", "Priority support"],
    stripePriceId: process.env.STRIPE_BUSINESS_PRICE_ID ?? "",
  },
] as const;

export type CreditPack = (typeof CREDIT_PACKS)[number];
export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];
