import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/config";
import { db, users, orders, creditTransactions } from "@/lib/db";
import { eq, sql } from "drizzle-orm";
import Stripe from "stripe";

const PLAN_CREDITS: Record<string, number> = {
  starter: 100,
  pro: 500,
  business: 9999,
};

const PLAN_TIERS: Record<string, "starter" | "pro" | "business"> = {
  starter: "starter",
  pro: "pro",
  business: "business",
};

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const { userId, credits, type, planId } = session.metadata ?? {};
    if (!userId) return NextResponse.json({ ok: true });

    await db.insert(orders).values({
      userId,
      stripeSessionId: session.id,
      priceId: session.metadata?.priceId ?? null,
      amount: session.amount_total ?? 0,
      credits: credits ? parseInt(credits) : null,
      status: "completed",
    });

    if (type === "pack" && credits) {
      const creditAmount = parseInt(credits);
      await db
        .update(users)
        .set({ credits: sql`${users.credits} + ${creditAmount}` })
        .where(eq(users.id, userId));

      await db.insert(creditTransactions).values({
        userId,
        amount: creditAmount,
        reason: `Purchased ${creditAmount} credits`,
      });
    }

    if (type === "subscription" && planId) {
      const tierCredits = PLAN_CREDITS[planId] ?? 0;
      const tier = PLAN_TIERS[planId];
      if (tier) {
        await db
          .update(users)
          .set({
            tier,
            credits: sql`${users.credits} + ${tierCredits}`,
          })
          .where(eq(users.id, userId));

        await db.insert(creditTransactions).values({
          userId,
          amount: tierCredits,
          reason: `${planId} subscription — monthly credits`,
        });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
