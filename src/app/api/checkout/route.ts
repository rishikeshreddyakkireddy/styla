import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe/config";
import { CREDIT_PACKS, SUBSCRIPTION_PLANS } from "@/lib/stripe/plans";
import { z } from "zod";

const checkoutSchema = z.union([
  z.object({ type: z.literal("pack"), packId: z.string() }),
  z.object({ type: z.literal("subscription"), planId: z.string() }),
]);

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL!;

  if (parsed.data.type === "pack") {
    const packData = parsed.data;
    const pack = CREDIT_PACKS.find((p) => p.id === packData.packId);
    if (!pack) return NextResponse.json({ error: "Pack not found" }, { status: 404 });

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: `${pack.credits} Styla Credits` },
            unit_amount: pack.price,
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId: session.user.id,
        credits: pack.credits.toString(),
        type: "pack",
      },
      success_url: `${appUrl}/gallery?success=true`,
      cancel_url: `${appUrl}/pricing`,
    });

    return NextResponse.json({ url: checkoutSession.url });
  }

  if (parsed.data.type === "subscription") {
    const subData = parsed.data;
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === subData.planId);
    if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: session.user.email,
      line_items: [{ price: plan.stripePriceId, quantity: 1 }],
      metadata: {
        userId: session.user.id,
        planId: plan.id,
        type: "subscription",
      },
      success_url: `${appUrl}/gallery?success=true`,
      cancel_url: `${appUrl}/pricing`,
    });

    return NextResponse.json({ url: checkoutSession.url });
  }
}
