-- =============================================================================
-- Row Level Security Policies
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receipt_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grocery_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grocery_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_deal_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- HELPER FUNCTIONS
-- =============================================================================

-- Check if user is member of a household
CREATE OR REPLACE FUNCTION is_household_member(household_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.household_members
        WHERE household_id = household_uuid
        AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user is admin/owner of a household
CREATE OR REPLACE FUNCTION is_household_admin(household_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.household_members
        WHERE household_id = household_uuid
        AND user_id = auth.uid()
        AND role IN ('owner', 'admin')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get user's household IDs
CREATE OR REPLACE FUNCTION get_user_household_ids()
RETURNS SETOF UUID AS $$
BEGIN
    RETURN QUERY
    SELECT household_id FROM public.household_members
    WHERE user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- USERS POLICIES
-- =============================================================================

CREATE POLICY "Users can view own profile"
    ON public.users FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.users FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can view household members"
    ON public.users FOR SELECT
    USING (
        id IN (
            SELECT hm.user_id FROM public.household_members hm
            WHERE hm.household_id IN (SELECT get_user_household_ids())
        )
    );

-- =============================================================================
-- HOUSEHOLDS POLICIES
-- =============================================================================

CREATE POLICY "Members can view households"
    ON public.households FOR SELECT
    USING (is_household_member(id));

CREATE POLICY "Users can create households"
    ON public.households FOR INSERT
    WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Admins can update households"
    ON public.households FOR UPDATE
    USING (is_household_admin(id));

CREATE POLICY "Owner can delete household"
    ON public.households FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.household_members
            WHERE household_id = id
            AND user_id = auth.uid()
            AND role = 'owner'
        )
    );

-- =============================================================================
-- HOUSEHOLD_MEMBERS POLICIES
-- =============================================================================

CREATE POLICY "Members can view household members"
    ON public.household_members FOR SELECT
    USING (is_household_member(household_id));

CREATE POLICY "Admins can add members"
    ON public.household_members FOR INSERT
    WITH CHECK (
        is_household_admin(household_id)
        OR auth.uid() = user_id
    );

CREATE POLICY "Admins can update members"
    ON public.household_members FOR UPDATE
    USING (is_household_admin(household_id));

CREATE POLICY "Admins can remove members"
    ON public.household_members FOR DELETE
    USING (
        is_household_admin(household_id)
        AND role != 'owner'
    );

CREATE POLICY "Users can leave households"
    ON public.household_members FOR DELETE
    USING (
        auth.uid() = user_id
        AND role != 'owner'
    );

-- =============================================================================
-- RECEIPTS POLICIES
-- =============================================================================

CREATE POLICY "Users can view own receipts"
    ON public.receipts FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Members can view shared receipts"
    ON public.receipts FOR SELECT
    USING (
        is_shared = TRUE
        AND household_id IN (SELECT get_user_household_ids())
    );

CREATE POLICY "Users can create receipts"
    ON public.receipts FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own receipts"
    ON public.receipts FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own receipts"
    ON public.receipts FOR DELETE
    USING (auth.uid() = user_id);

-- =============================================================================
-- RECEIPT_ITEMS POLICIES
-- =============================================================================

CREATE POLICY "Users can view receipt items"
    ON public.receipt_items FOR SELECT
    USING (
        receipt_id IN (
            SELECT id FROM public.receipts
            WHERE user_id = auth.uid()
            OR (is_shared = TRUE AND household_id IN (SELECT get_user_household_ids()))
        )
    );

CREATE POLICY "Users can insert receipt items"
    ON public.receipt_items FOR INSERT
    WITH CHECK (
        receipt_id IN (
            SELECT id FROM public.receipts WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own receipt items"
    ON public.receipt_items FOR UPDATE
    USING (
        receipt_id IN (
            SELECT id FROM public.receipts WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete own receipt items"
    ON public.receipt_items FOR DELETE
    USING (
        receipt_id IN (
            SELECT id FROM public.receipts WHERE user_id = auth.uid()
        )
    );

-- =============================================================================
-- GROCERY_LISTS POLICIES
-- =============================================================================

CREATE POLICY "Users can view own lists"
    ON public.grocery_lists FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Members can view shared lists"
    ON public.grocery_lists FOR SELECT
    USING (
        is_shared = TRUE
        AND household_id IN (SELECT get_user_household_ids())
    );

CREATE POLICY "Users can create lists"
    ON public.grocery_lists FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own lists"
    ON public.grocery_lists FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Members can update shared lists"
    ON public.grocery_lists FOR UPDATE
    USING (
        is_shared = TRUE
        AND household_id IN (SELECT get_user_household_ids())
    );

CREATE POLICY "Users can delete own lists"
    ON public.grocery_lists FOR DELETE
    USING (auth.uid() = user_id);

-- =============================================================================
-- GROCERY_LIST_ITEMS POLICIES
-- =============================================================================

CREATE POLICY "Users can view list items"
    ON public.grocery_list_items FOR SELECT
    USING (
        list_id IN (
            SELECT id FROM public.grocery_lists
            WHERE user_id = auth.uid()
            OR (is_shared = TRUE AND household_id IN (SELECT get_user_household_ids()))
        )
    );

CREATE POLICY "Users can insert list items"
    ON public.grocery_list_items FOR INSERT
    WITH CHECK (
        list_id IN (
            SELECT id FROM public.grocery_lists
            WHERE user_id = auth.uid()
            OR (is_shared = TRUE AND household_id IN (SELECT get_user_household_ids()))
        )
    );

CREATE POLICY "Users can update list items"
    ON public.grocery_list_items FOR UPDATE
    USING (
        list_id IN (
            SELECT id FROM public.grocery_lists
            WHERE user_id = auth.uid()
            OR (is_shared = TRUE AND household_id IN (SELECT get_user_household_ids()))
        )
    );

CREATE POLICY "Users can delete list items"
    ON public.grocery_list_items FOR DELETE
    USING (
        list_id IN (
            SELECT id FROM public.grocery_lists
            WHERE user_id = auth.uid()
            OR (is_shared = TRUE AND household_id IN (SELECT get_user_household_ids()))
        )
    );

-- =============================================================================
-- DEALS POLICIES (Public read)
-- =============================================================================

CREATE POLICY "Anyone can view active deals"
    ON public.deals FOR SELECT
    USING (is_active = TRUE);

-- =============================================================================
-- CATEGORIES POLICIES (Public read)
-- =============================================================================

CREATE POLICY "Anyone can view categories"
    ON public.categories FOR SELECT
    USING (TRUE);

-- =============================================================================
-- USER_DEAL_PREFERENCES POLICIES
-- =============================================================================

CREATE POLICY "Users can view own preferences"
    ON public.user_deal_preferences FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences"
    ON public.user_deal_preferences FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
    ON public.user_deal_preferences FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own preferences"
    ON public.user_deal_preferences FOR DELETE
    USING (auth.uid() = user_id);
