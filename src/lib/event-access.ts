import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyAccessToken } from "@/lib/utils/passcode";

export async function canManageEvent(supabase: Awaited<ReturnType<typeof createClient>>, eventId: string) {
  const { data } = await supabase.from("events").select("owner_id").eq("id", eventId).maybeSingle();
  return Boolean(data);
}

export async function canAccessGuestFeature(
  eventId: string,
  feature: "gallery_enabled" | "guest_book_enabled" | "upload_enabled",
) {
  const { data: event } = await createAdminClient().from("events")
    .select("privacy_mode, passcode_hash, gallery_enabled, guest_book_enabled, upload_enabled, starts_at, ends_at")
    .eq("id", eventId).maybeSingle();

  if (!event?.[feature]) return false;
  if (feature === "upload_enabled") {
    const now = Date.now();
    if (event.starts_at && Date.parse(event.starts_at) > now) return false;
    if (event.ends_at && Date.parse(event.ends_at) < now) return false;
  }

  if (event.privacy_mode !== "passcode") return true;
  if (!event.passcode_hash) return false;
  const token = (await cookies()).get(`event_access_${eventId}`)?.value;
  return Boolean(token && verifyAccessToken(token, eventId));
}
