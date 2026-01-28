-- =============================================================================
-- Analytics & Utility Functions
-- =============================================================================

-- =============================================================================
-- SPENDING BY CATEGORY
-- =============================================================================
CREATE OR REPLACE FUNCTION get_spending_by_category(
    p_user_id UUID,
    p_household_id UUID DEFAULT NULL,
    p_start_date DATE DEFAULT (CURRENT_DATE - INTERVAL '30 days')::DATE,
    p_end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
    category_id UUID,
    category_name TEXT,
    category_color TEXT,
    total_spent DECIMAL(10, 2),
    item_count BIGINT,
    percentage DECIMAL(5, 2)
) AS $$
DECLARE
    v_total DECIMAL(10, 2);
BEGIN
    SELECT COALESCE(SUM(ri.total_price), 0) INTO v_total
    FROM public.receipt_items ri
    JOIN public.receipts r ON ri.receipt_id = r.id
    WHERE r.receipt_date BETWEEN p_start_date AND p_end_date
    AND (
        r.user_id = p_user_id
        OR (p_household_id IS NOT NULL AND r.household_id = p_household_id AND r.is_shared = TRUE)
    );

    RETURN QUERY
    SELECT
        c.id,
        c.name,
        c.color,
        COALESCE(SUM(ri.total_price), 0)::DECIMAL(10, 2) as total_spent,
        COUNT(ri.id) as item_count,
        CASE
            WHEN v_total > 0 THEN ROUND((SUM(ri.total_price) / v_total * 100)::NUMERIC, 2)
            ELSE 0
        END::DECIMAL(5, 2) as percentage
    FROM public.categories c
    LEFT JOIN public.receipt_items ri ON ri.category_id = c.id
    LEFT JOIN public.receipts r ON ri.receipt_id = r.id
        AND r.receipt_date BETWEEN p_start_date AND p_end_date
        AND (
            r.user_id = p_user_id
            OR (p_household_id IS NOT NULL AND r.household_id = p_household_id AND r.is_shared = TRUE)
        )
    GROUP BY c.id, c.name, c.color
    HAVING COALESCE(SUM(ri.total_price), 0) > 0
    ORDER BY total_spent DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- MONTHLY SPENDING TRENDS
-- =============================================================================
CREATE OR REPLACE FUNCTION get_monthly_spending_trends(
    p_user_id UUID,
    p_household_id UUID DEFAULT NULL,
    p_months INTEGER DEFAULT 6
)
RETURNS TABLE (
    month_year TEXT,
    month_start DATE,
    total_spent DECIMAL(10, 2),
    receipt_count BIGINT,
    avg_receipt DECIMAL(10, 2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        TO_CHAR(DATE_TRUNC('month', r.receipt_date), 'Mon YYYY'),
        DATE_TRUNC('month', r.receipt_date)::DATE,
        COALESCE(SUM(r.total), 0)::DECIMAL(10, 2),
        COUNT(r.id),
        COALESCE(AVG(r.total), 0)::DECIMAL(10, 2)
    FROM public.receipts r
    WHERE r.receipt_date >= DATE_TRUNC('month', CURRENT_DATE) - (p_months || ' months')::INTERVAL
    AND (
        r.user_id = p_user_id
        OR (p_household_id IS NOT NULL AND r.household_id = p_household_id AND r.is_shared = TRUE)
    )
    GROUP BY DATE_TRUNC('month', r.receipt_date)
    ORDER BY DATE_TRUNC('month', r.receipt_date);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- TOP STORES
-- =============================================================================
CREATE OR REPLACE FUNCTION get_top_stores(
    p_user_id UUID,
    p_household_id UUID DEFAULT NULL,
    p_start_date DATE DEFAULT (CURRENT_DATE - INTERVAL '90 days')::DATE,
    p_end_date DATE DEFAULT CURRENT_DATE,
    p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    store_name TEXT,
    visit_count BIGINT,
    total_spent DECIMAL(10, 2),
    avg_spent DECIMAL(10, 2),
    last_visit DATE
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.store_name,
        COUNT(r.id),
        COALESCE(SUM(r.total), 0)::DECIMAL(10, 2),
        COALESCE(AVG(r.total), 0)::DECIMAL(10, 2),
        MAX(r.receipt_date)
    FROM public.receipts r
    WHERE r.receipt_date BETWEEN p_start_date AND p_end_date
    AND r.store_name IS NOT NULL
    AND (
        r.user_id = p_user_id
        OR (p_household_id IS NOT NULL AND r.household_id = p_household_id AND r.is_shared = TRUE)
    )
    GROUP BY r.store_name
    ORDER BY total_spent DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- CREATE HOUSEHOLD
-- =============================================================================
CREATE OR REPLACE FUNCTION create_household(
    p_name TEXT,
    p_user_id UUID
)
RETURNS UUID AS $$
DECLARE
    v_household_id UUID;
BEGIN
    -- Create household
    INSERT INTO public.households (name, created_by)
    VALUES (p_name, p_user_id)
    RETURNING id INTO v_household_id;

    -- Add creator as owner
    INSERT INTO public.household_members (household_id, user_id, role)
    VALUES (v_household_id, p_user_id, 'owner');

    -- Set as default household if user doesn't have one
    UPDATE public.users
    SET default_household_id = v_household_id
    WHERE id = p_user_id AND default_household_id IS NULL;

    RETURN v_household_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- JOIN HOUSEHOLD BY INVITE
-- =============================================================================
CREATE OR REPLACE FUNCTION join_household_by_invite(
    p_invite_code TEXT,
    p_user_id UUID
)
RETURNS UUID AS $$
DECLARE
    v_household_id UUID;
BEGIN
    -- Find household by invite code
    SELECT id INTO v_household_id
    FROM public.households
    WHERE invite_code = p_invite_code
    AND (invite_expires_at IS NULL OR invite_expires_at > NOW());

    IF v_household_id IS NULL THEN
        RAISE EXCEPTION 'Invalid or expired invite code';
    END IF;

    -- Check if already a member
    IF EXISTS (
        SELECT 1 FROM public.household_members
        WHERE household_id = v_household_id AND user_id = p_user_id
    ) THEN
        RAISE EXCEPTION 'Already a member of this household';
    END IF;

    -- Add as member
    INSERT INTO public.household_members (household_id, user_id, role)
    VALUES (v_household_id, p_user_id, 'member');

    -- Set as default if no default
    UPDATE public.users
    SET default_household_id = v_household_id
    WHERE id = p_user_id AND default_household_id IS NULL;

    RETURN v_household_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- REGENERATE INVITE CODE
-- =============================================================================
CREATE OR REPLACE FUNCTION regenerate_invite_code(
    p_household_id UUID,
    p_expires_in_hours INTEGER DEFAULT NULL
)
RETURNS TEXT AS $$
DECLARE
    v_new_code TEXT;
BEGIN
    v_new_code := encode(gen_random_bytes(6), 'hex');

    UPDATE public.households
    SET
        invite_code = v_new_code,
        invite_expires_at = CASE
            WHEN p_expires_in_hours IS NOT NULL
            THEN NOW() + (p_expires_in_hours || ' hours')::INTERVAL
            ELSE NULL
        END
    WHERE id = p_household_id;

    RETURN v_new_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- GET FREQUENT ITEMS (for AI suggestions)
-- =============================================================================
CREATE OR REPLACE FUNCTION get_frequent_items(
    p_user_id UUID,
    p_household_id UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
    item_name TEXT,
    category_name TEXT,
    purchase_count BIGINT,
    last_purchased DATE,
    avg_price DECIMAL(10, 2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        ri.name,
        c.name,
        COUNT(ri.id),
        MAX(r.receipt_date),
        AVG(ri.total_price)::DECIMAL(10, 2)
    FROM public.receipt_items ri
    JOIN public.receipts r ON ri.receipt_id = r.id
    LEFT JOIN public.categories c ON ri.category_id = c.id
    WHERE (
        r.user_id = p_user_id
        OR (p_household_id IS NOT NULL AND r.household_id = p_household_id AND r.is_shared = TRUE)
    )
    GROUP BY ri.name, c.name
    ORDER BY COUNT(ri.id) DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
