-- Fix 1: EXTRACT(DAY FROM integer) doesn't work in PostgreSQL
--   DATE - DATE already returns an integer (number of days), no EXTRACT needed.
-- Fix 2: get_top_stores filters by receipt_date, excluding NULL-date receipts.
--   Use a direct receipts query instead so all user stores are included.

CREATE OR REPLACE FUNCTION get_personalized_deals(
    p_user_id UUID,
    p_household_id UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
    deal_id UUID,
    store_name TEXT,
    store_display_name TEXT,
    title TEXT,
    description TEXT,
    deal_type deal_type,
    discount_value DECIMAL,
    product_name TEXT,
    category_name TEXT,
    start_date DATE,
    end_date DATE,
    image_url TEXT,
    source_url TEXT,
    relevance_score DECIMAL,
    days_left INTEGER,
    is_favorite_store BOOLEAN
) AS $$
DECLARE
    v_user_stores TEXT[];
BEGIN
    -- Get user's stores directly from receipts (includes NULL-date receipts)
    SELECT ARRAY(
        SELECT DISTINCT normalize_store_name(r.store_name)
        FROM public.receipts r
        WHERE r.store_name IS NOT NULL
          AND (
            r.user_id = p_user_id
            OR (p_household_id IS NOT NULL AND r.household_id = p_household_id AND r.is_shared = TRUE)
          )
        LIMIT 20
    ) INTO v_user_stores;

    RETURN QUERY
    SELECT
        d.id AS deal_id,
        d.store_name,
        COALESCE(s.display_name, d.store_name) AS store_display_name,
        d.title,
        d.description,
        d.deal_type,
        d.discount_value,
        d.product_name,
        c.name AS category_name,
        d.start_date,
        d.end_date,
        d.image_url,
        d.source_url,
        -- Relevance scoring
        (
            CASE
                WHEN d.store_name = ANY(v_user_stores) THEN 100.0
                ELSE 10.0
            END +
            CASE
                WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 3 THEN 20.0
                WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 7 THEN 10.0
                ELSE 0.0
            END +
            COALESCE(d.discount_value, 0) * 0.5
        )::DECIMAL AS relevance_score,
        -- Days left: DATE - DATE returns integer directly in PostgreSQL
        CASE
            WHEN d.end_date IS NULL THEN NULL
            ELSE (d.end_date - CURRENT_DATE)::INTEGER
        END AS days_left,
        d.store_name = ANY(v_user_stores) AS is_favorite_store
    FROM public.deals d
    LEFT JOIN public.categories c ON d.product_category_id = c.id
    LEFT JOIN public.stores s ON d.store_name = s.canonical_name
    WHERE d.is_active = TRUE
      AND (d.end_date IS NULL OR d.end_date >= CURRENT_DATE)
      AND (d.start_date IS NULL OR d.start_date <= CURRENT_DATE)
    ORDER BY
        CASE WHEN d.store_name = ANY(v_user_stores) THEN 0 ELSE 1 END,
        (
            CASE WHEN d.store_name = ANY(v_user_stores) THEN 100.0 ELSE 10.0 END +
            CASE WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 3 THEN 20.0
                 WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 7 THEN 10.0
                 ELSE 0.0 END +
            COALESCE(d.discount_value, 0) * 0.5
        ) DESC,
        d.end_date ASC NULLS LAST
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
