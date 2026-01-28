-- =============================================================================
-- Cart-IQ Initial Schema
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- =============================================================================
-- USERS TABLE (extends Supabase auth.users)
-- =============================================================================
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    default_household_id UUID,
    preferences JSONB DEFAULT '{
        "currency": "USD",
        "timezone": "America/New_York",
        "notifications": {
            "deals": true,
            "listReminders": true,
            "weeklyReport": true
        }
    }'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- HOUSEHOLDS TABLE
-- =============================================================================
CREATE TABLE public.households (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES public.users(id),
    invite_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
    invite_expires_at TIMESTAMPTZ,
    settings JSONB DEFAULT '{
        "shareReceipts": true,
        "shareLists": true,
        "shareAnalytics": true
    }'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add FK for default_household_id after households table exists
ALTER TABLE public.users
    ADD CONSTRAINT fk_default_household
    FOREIGN KEY (default_household_id)
    REFERENCES public.households(id) ON DELETE SET NULL;

-- =============================================================================
-- HOUSEHOLD MEMBERS (Join Table)
-- =============================================================================
CREATE TYPE household_role AS ENUM ('owner', 'admin', 'member');

CREATE TABLE public.household_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    role household_role NOT NULL DEFAULT 'member',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    invited_by UUID REFERENCES public.users(id),
    UNIQUE(household_id, user_id)
);

-- =============================================================================
-- CATEGORIES TABLE
-- =============================================================================
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT,
    color TEXT,
    parent_id UUID REFERENCES public.categories(id),
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed default categories
INSERT INTO public.categories (name, slug, icon, color, is_system) VALUES
    ('Groceries', 'groceries', 'shopping-cart', '#22c55e', TRUE),
    ('Produce', 'produce', 'apple', '#84cc16', TRUE),
    ('Dairy', 'dairy', 'milk', '#fbbf24', TRUE),
    ('Meat & Seafood', 'meat-seafood', 'beef', '#ef4444', TRUE),
    ('Bakery', 'bakery', 'croissant', '#f97316', TRUE),
    ('Frozen', 'frozen', 'snowflake', '#06b6d4', TRUE),
    ('Beverages', 'beverages', 'cup-soda', '#8b5cf6', TRUE),
    ('Snacks', 'snacks', 'cookie', '#ec4899', TRUE),
    ('Household', 'household', 'home', '#64748b', TRUE),
    ('Personal Care', 'personal-care', 'sparkles', '#a855f7', TRUE),
    ('Other', 'other', 'package', '#9ca3af', TRUE);

-- =============================================================================
-- RECEIPTS TABLE
-- =============================================================================
CREATE TYPE receipt_status AS ENUM ('pending', 'processing', 'completed', 'failed');

CREATE TABLE public.receipts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    household_id UUID REFERENCES public.households(id) ON DELETE SET NULL,

    -- Store information
    store_name TEXT,
    store_address TEXT,
    store_phone TEXT,

    -- Receipt details
    receipt_date DATE,
    receipt_number TEXT,
    subtotal DECIMAL(10, 2),
    tax DECIMAL(10, 2),
    total DECIMAL(10, 2) NOT NULL,
    payment_method TEXT,

    -- Processing
    status receipt_status DEFAULT 'pending',
    raw_ocr_text TEXT,
    confidence_score DECIMAL(3, 2),

    -- Storage
    image_url TEXT,
    image_storage_path TEXT,

    -- Metadata
    notes TEXT,
    tags TEXT[],
    is_shared BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for receipts
CREATE INDEX idx_receipts_user_id ON public.receipts(user_id);
CREATE INDEX idx_receipts_household_id ON public.receipts(household_id);
CREATE INDEX idx_receipts_receipt_date ON public.receipts(receipt_date DESC);
CREATE INDEX idx_receipts_store_name ON public.receipts USING gin(store_name gin_trgm_ops);
CREATE INDEX idx_receipts_status ON public.receipts(status);

-- =============================================================================
-- RECEIPT ITEMS TABLE
-- =============================================================================
CREATE TABLE public.receipt_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    receipt_id UUID NOT NULL REFERENCES public.receipts(id) ON DELETE CASCADE,

    -- Item details
    name TEXT NOT NULL,
    description TEXT,
    quantity DECIMAL(10, 3) DEFAULT 1,
    unit TEXT,
    unit_price DECIMAL(10, 2),
    total_price DECIMAL(10, 2) NOT NULL,

    -- Categorization
    category_id UUID REFERENCES public.categories(id),

    -- Tracking
    is_taxable BOOLEAN,
    is_discounted BOOLEAN DEFAULT FALSE,
    original_price DECIMAL(10, 2),

    -- Ordering
    line_number INTEGER,

    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_receipt_items_receipt_id ON public.receipt_items(receipt_id);
CREATE INDEX idx_receipt_items_category_id ON public.receipt_items(category_id);
CREATE INDEX idx_receipt_items_name ON public.receipt_items USING gin(name gin_trgm_ops);

-- =============================================================================
-- GROCERY LISTS TABLE
-- =============================================================================
CREATE TABLE public.grocery_lists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    household_id UUID REFERENCES public.households(id) ON DELETE SET NULL,

    name TEXT NOT NULL,
    description TEXT,

    is_shared BOOLEAN DEFAULT TRUE,
    is_archived BOOLEAN DEFAULT FALSE,

    -- Shopping context
    target_store TEXT,
    budget DECIMAL(10, 2),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_grocery_lists_user_id ON public.grocery_lists(user_id);
CREATE INDEX idx_grocery_lists_household_id ON public.grocery_lists(household_id);

-- =============================================================================
-- GROCERY LIST ITEMS TABLE
-- =============================================================================
CREATE TABLE public.grocery_list_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    list_id UUID NOT NULL REFERENCES public.grocery_lists(id) ON DELETE CASCADE,

    name TEXT NOT NULL,
    quantity DECIMAL(10, 3) DEFAULT 1,
    unit TEXT,

    category_id UUID REFERENCES public.categories(id),

    -- Status
    is_checked BOOLEAN DEFAULT FALSE,
    checked_by UUID REFERENCES public.users(id),
    checked_at TIMESTAMPTZ,

    -- AI suggestion metadata
    is_ai_suggested BOOLEAN DEFAULT FALSE,
    suggestion_reason TEXT,

    -- Ordering
    sort_order INTEGER,

    notes TEXT,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_grocery_list_items_list_id ON public.grocery_list_items(list_id);

-- =============================================================================
-- DEALS TABLE
-- =============================================================================
CREATE TYPE deal_type AS ENUM ('percentage', 'bogo', 'fixed_price', 'bundle', 'points');

CREATE TABLE public.deals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Store info
    store_name TEXT NOT NULL,
    store_location TEXT,

    -- Deal details
    title TEXT NOT NULL,
    description TEXT,
    deal_type deal_type NOT NULL,
    discount_value DECIMAL(10, 2),

    -- Products
    product_name TEXT,
    product_category_id UUID REFERENCES public.categories(id),

    -- Validity
    start_date DATE,
    end_date DATE,

    -- Source
    source_url TEXT,
    source_name TEXT,

    -- Metadata
    image_url TEXT,
    terms_conditions TEXT,

    is_active BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_deals_store_name ON public.deals(store_name);
CREATE INDEX idx_deals_category ON public.deals(product_category_id);
CREATE INDEX idx_deals_dates ON public.deals(start_date, end_date);
CREATE INDEX idx_deals_active ON public.deals(is_active) WHERE is_active = TRUE;

-- =============================================================================
-- USER DEAL PREFERENCES
-- =============================================================================
CREATE TABLE public.user_deal_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

    favorite_stores TEXT[],
    favorite_categories UUID[],
    price_sensitivity INTEGER CHECK (price_sensitivity BETWEEN 1 AND 5),

    notify_favorite_stores BOOLEAN DEFAULT TRUE,
    notify_favorite_categories BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(user_id)
);

-- =============================================================================
-- UPDATED_AT TRIGGER FUNCTION
-- =============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_households_updated_at BEFORE UPDATE ON public.households
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_receipts_updated_at BEFORE UPDATE ON public.receipts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_grocery_lists_updated_at BEFORE UPDATE ON public.grocery_lists
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_grocery_list_items_updated_at BEFORE UPDATE ON public.grocery_list_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_deals_updated_at BEFORE UPDATE ON public.deals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- USER CREATION TRIGGER (Auto-create profile on auth signup)
-- =============================================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
        NEW.raw_user_meta_data->>'avatar_url'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();
