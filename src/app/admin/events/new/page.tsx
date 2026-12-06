import { randomUUID } from "node:crypto";
import { EventForm } from "@/components/admin/event-form";
import { Button } from "@/components/ui/button";
import { EVENT_PRICE } from "@/lib/event-price";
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
        {checkout === "complete" && <p role="status" className="mb-4">Payment confirmed. Set up your event below.</p>}
        <EventForm mode="create" />
      </div>
    );
  }

  if (operator.error || purchase.error || !checkoutIsConfigured()) {
    return <p>Event setup is currently unavailable. Please try again shortly.</p>;
  }

  return (
    <section className="max-w-lg space-y-4">
      <h1 className="text-3xl font-bold">Create your QRPhoto event</h1>
      <p>One event for {EVENT_PRICE}. Guests scan your QR code to share their photos.</p>
      {checkout === "complete" ? (
        <>
          <p role="status">We’re waiting for Stripe to confirm your payment. You can refresh in a moment.</p>
          <Button asChild><a href="/admin/events/new?checkout=complete">Check payment status</a></Button>
        </>
      ) : (
        <form action={startCheckout} className="space-y-4">
          {checkout === "cancelled" && <p role="status">Checkout was closed. You can try again when you’re ready.</p>}
          {checkout === "error" && <p role="alert">Checkout is unavailable. Please try again shortly.</p>}
          <input type="hidden" name="attempt" value={randomUUID()} />
          <Button type="submit">Pay {EVENT_PRICE} with Stripe</Button>
        </form>
      )}
    </section>
  );
}
