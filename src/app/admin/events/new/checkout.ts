"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/site";
import { checkoutIsConfigured, createStripeClient } from "@/lib/stripe";
import { checkoutPriceInCents, COMP_EVENT_PROMOTION, EVENT_CURRENCY, EVENT_PRICE_CENTS, HOLIDAY_CODE, HOLIDAY_PRICE_CENTS } from "@/lib/event-price";

const newEventPath = "/admin/events/new";

export async function startCheckout(formData: FormData) {
  const attempt = z.uuid().safeParse(formData.get("attempt"));
  if (!attempt.success || !checkoutIsConfigured()) redirect(newEventPath + "?checkout=error");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=" + encodeURIComponent(newEventPath));

  const { data: purchase, error } = await supabase.from("event_purchases")
    .select("stripe_session_id").is("used_at", null).limit(1).maybeSingle();
  if (error) redirect(newEventPath + "?checkout=error");
  if (purchase) redirect(newEventPath);

  const code = String(formData.get("promo") ?? "").trim().toUpperCase();
  const amount = checkoutPriceInCents(code);
  const compPromotionId = process.env.QRPHOTO_COMP_PROMOTION_ID;
  if (amount === null && !compPromotionId) redirect(newEventPath + "?checkout=invalid-code");
  const holiday = amount === HOLIDAY_PRICE_CENTS;

  let url: string | null = null;
  let invalidCode = false;
  try {
    const stripe = createStripeClient();
    let comp = false;
    if (amount === null && compPromotionId) {
      const promotion = await stripe.promotionCodes.retrieve(compPromotionId, { expand: ["promotion.coupon"] });
      const coupon = promotion.promotion.coupon;
      comp = promotion.code.toUpperCase() === code && promotion.active &&
        promotion.max_redemptions === 1 && promotion.times_redeemed === 0 &&
        typeof coupon === "object" && coupon !== null && coupon.valid && coupon.percent_off === 100;
      invalidCode = !comp;
    }
    if (!invalidCode) {
      const origin = new URL(process.env.STRIPE_CHECKOUT_ORIGIN ?? SITE_URL).origin;
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        branding_settings: {
          display_name: "QRPhoto",
          logo: { type: "url", url: `${SITE_URL}/checkout-logo.png` },
          button_color: "#214b3d",
          border_style: "rounded",
        },
        allowed_payment_method_types: ["card"],
        ...(comp && compPromotionId ? { discounts: [{ promotion_code: compPromotionId }] } : {}),
        customer_email: user.email,
        client_reference_id: user.id,
        metadata: { product: "qrphoto_event", ...(comp ? { promotion: COMP_EVENT_PROMOTION } : holiday ? { promotion: HOLIDAY_CODE } : {}) },
        line_items: [{
          quantity: 1,
          price_data: {
            currency: EVENT_CURRENCY,
            unit_amount: amount ?? EVENT_PRICE_CENTS,
            product_data: { name: holiday ? "QRPhoto · One event (20% holiday offer)" : "QRPhoto · One event" },
          },
        }],
        success_url: origin + newEventPath + "?checkout=complete",
        cancel_url: origin + newEventPath + "?checkout=cancelled",
      }, { idempotencyKey: `qrphoto-event-${user.id}-${attempt.data}-${comp ? compPromotionId : amount}-qrphoto-brand` });
      url = session.url;
    }
  } catch (error) {
    console.error("Could not create QRPhoto checkout", error instanceof Error ? error.name : "unknown");
  }

  if (invalidCode) redirect(newEventPath + "?checkout=invalid-code");
  redirect(url ?? newEventPath + "?checkout=error");
}
