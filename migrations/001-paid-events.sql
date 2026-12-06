BEGIN;

-- For an existing installation, set the approved Auth UUIDs in your deployment copy.
-- SET LOCAL qrphoto.legacy_operator_ids = 'uuid1,uuid2';

ALTER TABLE public.events ADD COLUMN owner_id uuid REFERENCES auth.users(id);
CREATE INDEX events_owner_idx ON public.events(owner_id);

CREATE TABLE public.legacy_event_operators (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
DO $$
DECLARE
  operator_ids text := nullif(btrim(current_setting('qrphoto.legacy_operator_ids', true)), '');
BEGIN
  IF operator_ids IS NULL THEN
    IF EXISTS (SELECT 1 FROM public.events) THEN
      RAISE EXCEPTION 'Set qrphoto.legacy_operator_ids before migrating existing events';
    END IF;
  ELSE
    INSERT INTO public.legacy_event_operators (user_id)
    SELECT DISTINCT btrim(id)::uuid FROM unnest(string_to_array(operator_ids, ',')) AS ids(id);
  END IF;
END $$;

CREATE TABLE public.event_purchases (
  stripe_session_id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  used_at timestamptz
);
CREATE INDEX event_purchases_available_idx ON public.event_purchases(user_id, created_at) WHERE used_at IS NULL;
ALTER TABLE public.legacy_event_operators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY legacy_operator_self ON public.legacy_event_operators FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY event_purchase_self ON public.event_purchases FOR SELECT TO authenticated USING (user_id = auth.uid());
GRANT SELECT ON public.legacy_event_operators, public.event_purchases TO authenticated;
GRANT ALL ON public.legacy_event_operators, public.event_purchases TO service_role;
REVOKE INSERT, UPDATE, DELETE ON public.legacy_event_operators, public.event_purchases FROM anon, authenticated;

-- Guest-facing routes use the server client with service credentials and check event access.
-- Host-facing reads use the signed-in client and these ownership policies.
DO $$
DECLARE policy_row record;
BEGIN
  FOR policy_row IN
    SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('events', 'media', 'guest_book_entries', 'download_jobs')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', policy_row.policyname, policy_row.tablename);
  END LOOP;
END $$;

CREATE POLICY host_event_read ON public.events FOR SELECT TO authenticated USING (
  owner_id = auth.uid() OR (
    owner_id IS NULL AND EXISTS (SELECT 1 FROM public.legacy_event_operators WHERE user_id = auth.uid())
  )
);
CREATE POLICY host_media_read ON public.media FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.events WHERE events.id = media.event_id)
);

CREATE FUNCTION public.create_paid_event(host_id uuid, payload jsonb)
RETURNS public.events LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  purchase_id text;
  event_data public.events;
  created_event public.events;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.legacy_event_operators WHERE user_id = host_id) THEN
    SELECT stripe_session_id INTO purchase_id FROM public.event_purchases
    WHERE user_id = host_id AND used_at IS NULL
    ORDER BY created_at, stripe_session_id LIMIT 1 FOR UPDATE;
    IF purchase_id IS NULL THEN
      RAISE EXCEPTION 'A paid event purchase is required' USING ERRCODE = 'PT402';
    END IF;
    UPDATE public.event_purchases SET used_at = now() WHERE stripe_session_id = purchase_id;
  END IF;

  event_data := jsonb_populate_record(NULL::public.events, payload);
  INSERT INTO public.events (
    id, owner_id, name, brand_key, theme, upload_enabled, gallery_enabled,
    guest_book_enabled, starts_at, ends_at, privacy_mode, passcode_hash,
    max_file_size_mb, allowed_types
  ) VALUES (
    event_data.id, host_id, event_data.name, event_data.brand_key, event_data.theme,
    event_data.upload_enabled, event_data.gallery_enabled, event_data.guest_book_enabled,
    event_data.starts_at, event_data.ends_at, event_data.privacy_mode,
    event_data.passcode_hash, event_data.max_file_size_mb, event_data.allowed_types
  ) RETURNING * INTO created_event;
  RETURN created_event;
END $$;
REVOKE ALL ON FUNCTION public.create_paid_event(uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_paid_event(uuid, jsonb) TO service_role;

COMMIT;
