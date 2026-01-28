-- =============================================================================
-- Stores Master Table and Deal Personalization
-- =============================================================================

-- =============================================================================
-- STORES TABLE (Canonical store data for normalization and deal fetching)
-- =============================================================================
CREATE TABLE public.stores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_name TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    aliases TEXT[] NOT NULL DEFAULT '{}',
    chain_id TEXT UNIQUE,
    logo_url TEXT,
    website_url TEXT,
    deal_source TEXT,  -- 'flipp' | 'scrape' | 'api'
    cache_ttl_hours INTEGER DEFAULT 24,
    is_supported BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for alias lookups
CREATE INDEX idx_stores_aliases ON public.stores USING gin(aliases);
CREATE INDEX idx_stores_canonical_trgm ON public.stores USING gin(canonical_name gin_trgm_ops);
CREATE INDEX idx_stores_supported ON public.stores(is_supported) WHERE is_supported = TRUE;

-- Seed supported stores
INSERT INTO public.stores (canonical_name, display_name, aliases, chain_id, deal_source, cache_ttl_hours, is_supported) VALUES
    ('Whole Foods', 'Whole Foods Market',
     ARRAY['WHOLE FOODS', 'WFM', 'WHOLE FOODS MARKET', 'Whole Foods Market', 'whole foods', 'wholefoods'],
     'wholefoods', 'flipp', 24, TRUE),
    ('Target', 'Target',
     ARRAY['TARGET', 'SuperTarget', 'SUPERTARGET', 'target', 'Target Store'],
     'target', 'flipp', 12, TRUE),
    ('Costco', 'Costco Wholesale',
     ARRAY['COSTCO', 'COSTCO WHOLESALE', 'Costco Wholesale', 'costco', 'Costco Warehouse'],
     'costco', 'flipp', 48, TRUE),
    ('Safeway', 'Safeway',
     ARRAY['SAFEWAY', 'safeway', 'Safeway Inc', 'SAFEWAY INC', 'Vons', 'VONS', 'vons', 'Albertsons', 'ALBERTSONS'],
     'safeway', 'flipp', 24, TRUE);

-- =============================================================================
-- ADD FETCHED_AT TO DEALS TABLE (for cache invalidation)
-- =============================================================================
ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS fetched_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(id);

-- Index for cache lookups
CREATE INDEX IF NOT EXISTS idx_deals_fetched_at ON public.deals(fetched_at);
CREATE INDEX IF NOT EXISTS idx_deals_store_id ON public.deals(store_id);

-- Unique constraint for upsert (store_name + title)
ALTER TABLE public.deals ADD CONSTRAINT deals_store_title_unique UNIQUE (store_name, title);

-- =============================================================================
-- STORE NAME NORMALIZATION FUNCTION
-- =============================================================================
CREATE OR REPLACE FUNCTION normalize_store_name(p_raw_name TEXT)
RETURNS TEXT AS $$
DECLARE
    v_canonical TEXT;
    v_cleaned TEXT;
BEGIN
    -- Handle null or empty
    IF p_raw_name IS NULL OR TRIM(p_raw_name) = '' THEN
        RETURN p_raw_name;
    END IF;

    -- Clean input
    v_cleaned := TRIM(p_raw_name);

    -- Try exact alias match first (case-insensitive)
    SELECT s.canonical_name INTO v_canonical
    FROM public.stores s
    WHERE UPPER(v_cleaned) = ANY(SELECT UPPER(unnest(s.aliases)));

    IF v_canonical IS NOT NULL THEN
        RETURN v_canonical;
    END IF;

    -- Try partial match (store name contains alias or vice versa)
    SELECT s.canonical_name INTO v_canonical
    FROM public.stores s
    WHERE EXISTS (
        SELECT 1 FROM unnest(s.aliases) AS alias
        WHERE UPPER(v_cleaned) LIKE '%' || UPPER(alias) || '%'
           OR UPPER(alias) LIKE '%' || UPPER(v_cleaned) || '%'
    )
    LIMIT 1;

    IF v_canonical IS NOT NULL THEN
        RETURN v_canonical;
    END IF;

    -- Try trigram similarity match (fuzzy)
    SELECT s.canonical_name INTO v_canonical
    FROM public.stores s
    WHERE similarity(s.canonical_name, v_cleaned) > 0.3
       OR EXISTS (
           SELECT 1 FROM unnest(s.aliases) AS alias
           WHERE similarity(alias, v_cleaned) > 0.4
       )
    ORDER BY similarity(s.canonical_name, v_cleaned) DESC
    LIMIT 1;

    IF v_canonical IS NOT NULL THEN
        RETURN v_canonical;
    END IF;

    -- Return original if no match
    RETURN p_raw_name;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================================================
-- GET STORE BY NAME (returns store record with cache TTL)
-- =============================================================================
CREATE OR REPLACE FUNCTION get_store_by_name(p_store_name TEXT)
RETURNS TABLE (
    id UUID,
    canonical_name TEXT,
    display_name TEXT,
    chain_id TEXT,
    deal_source TEXT,
    cache_ttl_hours INTEGER,
    is_supported BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        s.id,
        s.canonical_name,
        s.display_name,
        s.chain_id,
        s.deal_source,
        s.cache_ttl_hours,
        s.is_supported
    FROM public.stores s
    WHERE s.canonical_name = normalize_store_name(p_store_name)
       OR s.canonical_name = p_store_name;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================================================
-- CHECK IF DEALS CACHE IS FRESH FOR A STORE
-- =============================================================================
CREATE OR REPLACE FUNCTION is_deals_cache_fresh(p_store_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    v_canonical TEXT;
    v_cache_ttl INTEGER;
    v_latest_fetch TIMESTAMPTZ;
BEGIN
    -- Get canonical name and TTL
    SELECT s.canonical_name, s.cache_ttl_hours
    INTO v_canonical, v_cache_ttl
    FROM public.stores s
    WHERE s.canonical_name = normalize_store_name(p_store_name);

    IF v_canonical IS NULL THEN
        RETURN FALSE;
    END IF;

    -- Get most recent fetch time for this store
    SELECT MAX(d.fetched_at) INTO v_latest_fetch
    FROM public.deals d
    WHERE d.store_name = v_canonical
      AND d.is_active = TRUE;

    IF v_latest_fetch IS NULL THEN
        RETURN FALSE;
    END IF;

    -- Check if within TTL
    RETURN v_latest_fetch > NOW() - (v_cache_ttl || ' hours')::INTERVAL;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================================================
-- GET PERSONALIZED DEALS
-- =============================================================================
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
    -- Get user's top stores (normalized)
    SELECT ARRAY(
        SELECT DISTINCT normalize_store_name(ts.store_name)
        FROM get_top_stores(p_user_id, p_household_id) AS ts
        WHERE ts.store_name IS NOT NULL
        LIMIT 10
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
            -- Boost for ending soon
            CASE
                WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 3 THEN 20.0
                WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 7 THEN 10.0
                ELSE 0.0
            END +
            -- Boost for higher discounts
            COALESCE(d.discount_value, 0) * 0.5
        )::DECIMAL AS relevance_score,
        -- Days left
        CASE
            WHEN d.end_date IS NULL THEN NULL
            ELSE (d.end_date - CURRENT_DATE)::INTEGER
        END AS days_left,
        -- Is favorite store
        d.store_name = ANY(v_user_stores) AS is_favorite_store
    FROM public.deals d
    LEFT JOIN public.categories c ON d.product_category_id = c.id
    LEFT JOIN public.stores s ON d.store_name = s.canonical_name
    WHERE d.is_active = TRUE
      AND (d.end_date IS NULL OR d.end_date >= CURRENT_DATE)
      AND (d.start_date IS NULL OR d.start_date <= CURRENT_DATE)
    ORDER BY
        -- Favorite stores first
        CASE WHEN d.store_name = ANY(v_user_stores) THEN 0 ELSE 1 END,
        -- Then by relevance score
        (
            CASE WHEN d.store_name = ANY(v_user_stores) THEN 100.0 ELSE 10.0 END +
            CASE WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 3 THEN 20.0
                 WHEN d.end_date IS NOT NULL AND d.end_date <= CURRENT_DATE + 7 THEN 10.0
                 ELSE 0.0 END +
            COALESCE(d.discount_value, 0) * 0.5
        ) DESC,
        -- Then by end date (expiring soon first)
        d.end_date ASC NULLS LAST
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- GET SUPPORTED STORES (for UI store list)
-- =============================================================================
CREATE OR REPLACE FUNCTION get_supported_stores()
RETURNS TABLE (
    id UUID,
    canonical_name TEXT,
    display_name TEXT,
    chain_id TEXT,
    logo_url TEXT,
    cache_ttl_hours INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        s.id,
        s.canonical_name,
        s.display_name,
        s.chain_id,
        s.logo_url,
        s.cache_ttl_hours
    FROM public.stores s
    WHERE s.is_supported = TRUE
    ORDER BY s.display_name;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================================================
-- RLS POLICIES FOR STORES (public read, admin write)
-- =============================================================================
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Stores are viewable by everyone" ON public.stores
    FOR SELECT USING (true);

-- Deals table already has RLS from initial schema, but let's ensure it
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Deals are viewable by authenticated users" ON public.deals
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Deals can be inserted by authenticated users" ON public.deals
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Deals can be updated by authenticated users" ON public.deals
    FOR UPDATE TO authenticated USING (true);
