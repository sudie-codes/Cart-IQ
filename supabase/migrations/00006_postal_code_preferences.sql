-- =============================================================================
-- MIGRATION: Postal Code Preferences
-- Adds zip code tracking to user_deal_preferences so users can see deals
-- personalized to their area, with intelligent multi-zip selection.
-- =============================================================================

-- Add new columns to user_deal_preferences
ALTER TABLE public.user_deal_preferences
  ADD COLUMN IF NOT EXISTS active_postal_code TEXT,
  ADD COLUMN IF NOT EXISTS discovered_postal_codes JSONB DEFAULT '[]'::jsonb;

-- =============================================================================
-- FUNCTION: upsert_discovered_postal_code
-- Called after each receipt save to accumulate zip codes from store addresses.
-- Handles row creation, dedup, store tracking, and auto-selection.
-- =============================================================================
CREATE OR REPLACE FUNCTION public.upsert_discovered_postal_code(
  p_user_id UUID,
  p_postal_code TEXT,
  p_store_name TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing JSONB;
  v_idx INTEGER;
  v_entry JSONB;
  v_stores JSONB;
  v_now TEXT := to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
BEGIN
  -- Ensure the user_deal_preferences row exists
  INSERT INTO public.user_deal_preferences (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  -- Get current discovered_postal_codes
  SELECT COALESCE(discovered_postal_codes, '[]'::jsonb)
  INTO v_existing
  FROM public.user_deal_preferences
  WHERE user_id = p_user_id;

  -- Find index of existing postal code entry (0-based)
  v_idx := NULL;
  FOR i IN 0..jsonb_array_length(v_existing) - 1 LOOP
    IF v_existing->i->>'postalCode' = p_postal_code THEN
      v_idx := i;
      EXIT;
    END IF;
  END LOOP;

  IF v_idx IS NOT NULL THEN
    -- Update existing entry: increment count, update lastSeenAt
    v_entry := v_existing->v_idx;
    v_entry := jsonb_set(v_entry, '{receiptCount}', to_jsonb((v_entry->>'receiptCount')::int + 1));
    v_entry := jsonb_set(v_entry, '{lastSeenAt}', to_jsonb(v_now));

    -- Add store to stores array if not already present and not null
    IF p_store_name IS NOT NULL THEN
      v_stores := v_entry->'stores';
      IF NOT v_stores ? p_store_name THEN
        v_entry := jsonb_set(v_entry, '{stores}', v_stores || to_jsonb(p_store_name));
      END IF;
    END IF;

    -- Replace the entry in the array
    v_existing := jsonb_set(v_existing, ARRAY[v_idx::text], v_entry);
  ELSE
    -- Create new entry
    v_stores := CASE
      WHEN p_store_name IS NOT NULL THEN jsonb_build_array(p_store_name)
      ELSE '[]'::jsonb
    END;

    v_entry := jsonb_build_object(
      'postalCode', p_postal_code,
      'stores', v_stores,
      'receiptCount', 1,
      'lastSeenAt', v_now,
      'firstSeenAt', v_now
    );

    v_existing := v_existing || jsonb_build_array(v_entry);
  END IF;

  -- Update the row; auto-set active_postal_code if currently NULL
  UPDATE public.user_deal_preferences
  SET
    discovered_postal_codes = v_existing,
    active_postal_code = COALESCE(active_postal_code, p_postal_code),
    updated_at = NOW()
  WHERE user_id = p_user_id;
END;
$$;

-- =============================================================================
-- BACKFILL: Populate discovered_postal_codes from existing receipt data
-- =============================================================================
DO $$
DECLARE
  r RECORD;
  v_zip TEXT;
BEGIN
  FOR r IN
    SELECT DISTINCT ON (user_id, store_name)
      user_id,
      store_name,
      store_address,
      receipt_date
    FROM public.receipts
    WHERE store_address IS NOT NULL
      AND store_address ~ '\d{5}'
    ORDER BY user_id, store_name, receipt_date DESC
  LOOP
    -- Extract 5-digit zip code
    v_zip := (regexp_match(r.store_address, '\m(\d{5})(?:-\d{4})?\M'))[1];
    IF v_zip IS NOT NULL THEN
      PERFORM public.upsert_discovered_postal_code(
        r.user_id,
        v_zip,
        r.store_name
      );
    END IF;
  END LOOP;
END;
$$;
