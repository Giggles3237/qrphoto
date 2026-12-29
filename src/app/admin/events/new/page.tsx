import { randomUUID } from "node:crypto";
import { DesignedEvent } from "@/components/admin/designed-event";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { EVENT_PRICE, HOLIDAY_CODE, HOLIDAY_PRICE, holidayOfferIsActive } from "@/lib/event-price";
import { checkoutIsConfigured } from "@/lib/stripe";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { startCheckout } from "./checkout";

export default async function NewEventPage({
  searchParams,
}: { searchParams: Promise<{ checkout?: string }> }) {
  const { checkout } = await searchParams;
  if (!isSupabaseConfigured()) return <p>Event setup is currently unavailable.</p>;

  const supabase = await createClient();
  const [operator, purchase] = await Promise.all([
    supabase.from("legacy_event_operators").select("user_id").limit(1).maybeSingle(),
    supabase.from("event_purchases").select("stripe_session_id").is("used_at", null).limit(1).maybeSingle(),
  ]);

  if (operator.data || purchase.data) {
    return (
      <div>
        <h1 className="mb-6 text-3xl font-bold">Create Event</h1>
        {checkout === "complete" && <p role="status" className="mb-4">Order confirmed. Set up your event below.</p>}
        <DesignedEvent paid />
      </div>
    );
  }

  if (operator.error || purchase.error || !checkoutIsConfigured()) {
    return <p>Event setup is currently unavailable. Please try again shortly.</p>;
  }

  const holiday = holidayOfferIsActive();
  const acceptsCode = holiday || Boolean(process.env.QRPHOTO_COMP_PROMOTION_ID);

  return (
    <section className="max-w-lg space-y-4">
      <h1 className="text-3xl font-bold">Create your QRPhoto event</h1>
      <DesignedEvent/>
      <p>One event for {EVENT_PRICE}. Guests scan your QR code to share their photos.</p>
      {checkout === "complete" ? (
        <>
          <p role="status">We’re waiting for Stripe to confirm your order. You can refresh in a moment.</p>
          <form method="get">
            <input type="hidden" name="checkout" value="complete" />
            <Button type="submit">Check order status</Button>
          </form>
        </>
      ) : (
        <form action={startCheckout} className="space-y-4">
          {checkout === "cancelled" && <p role="status">Checkout was closed. You can try again when you’re ready.</p>}
          {checkout === "error" && <p role="alert">Checkout is unavailable. Please try again shortly.</p>}
          {checkout === "invalid-code" && <p role="alert">That promo code is invalid or has expired. Check the code or continue without one.</p>}
          {acceptsCode && (
            <div className="space-y-2">
              <Label htmlFor="promo">Promo code (optional)</Label>
              <Input id="promo" name="promo" autoComplete="off" autoCapitalize="characters" maxLength={64} aria-describedby={holiday ? "promo-description" : undefined} />
              {holiday && <p id="promo-description" className="text-sm text-muted-foreground">Use {HOLIDAY_CODE} for 20% off. You’ll pay {HOLIDAY_PRICE} in Stripe Checkout.</p>}
            </div>
          )}
          <input type="hidden" name="attempt" value={randomUUID()} />
          <Button type="submit">{acceptsCode ? "Continue to Stripe" : `Pay ${EVENT_PRICE} with Stripe`}</Button>
        </form>
      )}
    </section>
  );
}
