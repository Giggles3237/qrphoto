import Stripe from "stripe";

export function checkoutIsConfigured() {
  return process.env.QRPHOTO_CHECKOUT_ENABLED === "true" &&
    Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function createStripeClient() {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Stripe checkout is unavailable");
  return new Stripe(secret);
}
