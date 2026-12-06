import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { z } from "zod";
import { EVENT_CURRENCY, expectedPaidAmount } from "@/lib/event-price";
import { createStripeClient } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) {
    return new Response("Webhook unavailable", { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = createStripeClient().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return NextResponse.json({ received: true });
  const session = event.data.object;
  const host = z.uuid().safeParse(session.client_reference_id);
  const expectedAmount = expectedPaidAmount(session.metadata?.promotion);
  if (session.metadata?.product !== "qrphoto_event" || session.mode !== "payment" ||
      session.payment_status !== "paid" || session.currency !== EVENT_CURRENCY ||
      expectedAmount === null || session.amount_total !== expectedAmount || !host.success ||
      event.livemode !== process.env.STRIPE_SECRET_KEY.includes("_live_")) {
    return NextResponse.json({ received: true });
  }

  const { error } = await createAdminClient().from("event_purchases").upsert({
    stripe_session_id: session.id,
    user_id: host.data,
  }, { onConflict: "stripe_session_id", ignoreDuplicates: true });

  if (error) {
    console.error("Could not record QRPhoto purchase", error.code);
    return new Response("Could not record purchase", { status: 500 });
  }
  return NextResponse.json({ received: true });
}
