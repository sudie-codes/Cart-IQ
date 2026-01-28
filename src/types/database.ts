export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          default_household_id: string | null
          preferences: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          default_household_id?: string | null
          preferences?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          default_household_id?: string | null
          preferences?: Json
          created_at?: string
          updated_at?: string
        }
      }
      households: {
        Row: {
          id: string
          name: string
          created_by: string
          invite_code: string | null
          invite_expires_at: string | null
          settings: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          created_by: string
          invite_code?: string | null
          invite_expires_at?: string | null
          settings?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          created_by?: string
          invite_code?: string | null
          invite_expires_at?: string | null
          settings?: Json
          created_at?: string
          updated_at?: string
        }
      }
      household_members: {
        Row: {
          id: string
          household_id: string
          user_id: string
          role: 'owner' | 'admin' | 'member'
          joined_at: string
          invited_by: string | null
        }
        Insert: {
          id?: string
          household_id: string
          user_id: string
          role?: 'owner' | 'admin' | 'member'
          joined_at?: string
          invited_by?: string | null
        }
        Update: {
          id?: string
          household_id?: string
          user_id?: string
          role?: 'owner' | 'admin' | 'member'
          joined_at?: string
          invited_by?: string | null
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          icon: string | null
          color: string | null
          parent_id: string | null
          is_system: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          icon?: string | null
          color?: string | null
          parent_id?: string | null
          is_system?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          icon?: string | null
          color?: string | null
          parent_id?: string | null
          is_system?: boolean
          created_at?: string
        }
      }
      receipts: {
        Row: {
          id: string
          user_id: string
          household_id: string | null
          store_name: string | null
          store_address: string | null
          store_phone: string | null
          receipt_date: string | null
          receipt_number: string | null
          subtotal: number | null
          tax: number | null
          total: number
          payment_method: string | null
          status: 'pending' | 'processing' | 'completed' | 'failed'
          raw_ocr_text: string | null
          confidence_score: number | null
          image_url: string | null
          image_storage_path: string | null
          notes: string | null
          tags: string[] | null
          is_shared: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          household_id?: string | null
          store_name?: string | null
          store_address?: string | null
          store_phone?: string | null
          receipt_date?: string | null
          receipt_number?: string | null
          subtotal?: number | null
          tax?: number | null
          total: number
          payment_method?: string | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          raw_ocr_text?: string | null
          confidence_score?: number | null
          image_url?: string | null
          image_storage_path?: string | null
          notes?: string | null
          tags?: string[] | null
          is_shared?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          household_id?: string | null
          store_name?: string | null
          store_address?: string | null
          store_phone?: string | null
          receipt_date?: string | null
          receipt_number?: string | null
          subtotal?: number | null
          tax?: number | null
          total?: number
          payment_method?: string | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          raw_ocr_text?: string | null
          confidence_score?: number | null
          image_url?: string | null
          image_storage_path?: string | null
          notes?: string | null
          tags?: string[] | null
          is_shared?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      receipt_items: {
        Row: {
          id: string
          receipt_id: string
          name: string
          description: string | null
          quantity: number
          unit: string | null
          unit_price: number | null
          total_price: number
          category_id: string | null
          is_taxable: boolean | null
          is_discounted: boolean
          original_price: number | null
          line_number: number | null
          created_at: string
        }
        Insert: {
          id?: string
          receipt_id: string
          name: string
          description?: string | null
          quantity?: number
          unit?: string | null
          unit_price?: number | null
          total_price: number
          category_id?: string | null
          is_taxable?: boolean | null
          is_discounted?: boolean
          original_price?: number | null
          line_number?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          receipt_id?: string
          name?: string
          description?: string | null
          quantity?: number
          unit?: string | null
          unit_price?: number | null
          total_price?: number
          category_id?: string | null
          is_taxable?: boolean | null
          is_discounted?: boolean
          original_price?: number | null
          line_number?: number | null
          created_at?: string
        }
      }
      grocery_lists: {
        Row: {
          id: string
          user_id: string
          household_id: string | null
          name: string
          description: string | null
          is_shared: boolean
          is_archived: boolean
          target_store: string | null
          budget: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          household_id?: string | null
          name: string
          description?: string | null
          is_shared?: boolean
          is_archived?: boolean
          target_store?: string | null
          budget?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          household_id?: string | null
          name?: string
          description?: string | null
          is_shared?: boolean
          is_archived?: boolean
          target_store?: string | null
          budget?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      grocery_list_items: {
        Row: {
          id: string
          list_id: string
          name: string
          quantity: number
          unit: string | null
          category_id: string | null
          is_checked: boolean
          checked_by: string | null
          checked_at: string | null
          is_ai_suggested: boolean
          suggestion_reason: string | null
          sort_order: number | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          list_id: string
          name: string
          quantity?: number
          unit?: string | null
          category_id?: string | null
          is_checked?: boolean
          checked_by?: string | null
          checked_at?: string | null
          is_ai_suggested?: boolean
          suggestion_reason?: string | null
          sort_order?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          list_id?: string
          name?: string
          quantity?: number
          unit?: string | null
          category_id?: string | null
          is_checked?: boolean
          checked_by?: string | null
          checked_at?: string | null
          is_ai_suggested?: boolean
          suggestion_reason?: string | null
          sort_order?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      deals: {
        Row: {
          id: string
          store_name: string
          store_location: string | null
          store_id: string | null
          title: string
          description: string | null
          deal_type: 'percentage' | 'bogo' | 'fixed_price' | 'bundle' | 'points'
          discount_value: number | null
          product_name: string | null
          product_category_id: string | null
          start_date: string | null
          end_date: string | null
          source_url: string | null
          source_name: string | null
          image_url: string | null
          terms_conditions: string | null
          is_active: boolean
          fetched_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          store_name: string
          store_location?: string | null
          store_id?: string | null
          title: string
          description?: string | null
          deal_type: 'percentage' | 'bogo' | 'fixed_price' | 'bundle' | 'points'
          discount_value?: number | null
          product_name?: string | null
          product_category_id?: string | null
          start_date?: string | null
          end_date?: string | null
          source_url?: string | null
          source_name?: string | null
          image_url?: string | null
          terms_conditions?: string | null
          is_active?: boolean
          fetched_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          store_name?: string
          store_location?: string | null
          store_id?: string | null
          title?: string
          description?: string | null
          deal_type?: 'percentage' | 'bogo' | 'fixed_price' | 'bundle' | 'points'
          discount_value?: number | null
          product_name?: string | null
          product_category_id?: string | null
          start_date?: string | null
          end_date?: string | null
          source_url?: string | null
          source_name?: string | null
          image_url?: string | null
          terms_conditions?: string | null
          is_active?: boolean
          fetched_at?: string
          created_at?: string
          updated_at?: string
        }
      }
      stores: {
        Row: {
          id: string
          canonical_name: string
          display_name: string
          aliases: string[]
          chain_id: string | null
          logo_url: string | null
          website_url: string | null
          deal_source: string | null
          cache_ttl_hours: number
          is_supported: boolean
          created_at: string
        }
        Insert: {
          id?: string
          canonical_name: string
          display_name: string
          aliases?: string[]
          chain_id?: string | null
          logo_url?: string | null
          website_url?: string | null
          deal_source?: string | null
          cache_ttl_hours?: number
          is_supported?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          canonical_name?: string
          display_name?: string
          aliases?: string[]
          chain_id?: string | null
          logo_url?: string | null
          website_url?: string | null
          deal_source?: string | null
          cache_ttl_hours?: number
          is_supported?: boolean
          created_at?: string
        }
      }
      user_deal_preferences: {
        Row: {
          id: string
          user_id: string
          favorite_stores: string[] | null
          favorite_categories: string[] | null
          price_sensitivity: number | null
          notify_favorite_stores: boolean
          notify_favorite_categories: boolean
          active_postal_code: string | null
          discovered_postal_codes: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          favorite_stores?: string[] | null
          favorite_categories?: string[] | null
          price_sensitivity?: number | null
          notify_favorite_stores?: boolean
          notify_favorite_categories?: boolean
          active_postal_code?: string | null
          discovered_postal_codes?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          favorite_stores?: string[] | null
          favorite_categories?: string[] | null
          price_sensitivity?: number | null
          notify_favorite_stores?: boolean
          notify_favorite_categories?: boolean
          active_postal_code?: string | null
          discovered_postal_codes?: Json
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_spending_by_category: {
        Args: {
          p_user_id: string
          p_household_id?: string
          p_start_date?: string
          p_end_date?: string
        }
        Returns: {
          category_id: string
          category_name: string
          category_color: string
          total_spent: number
          item_count: number
          percentage: number
        }[]
      }
      get_monthly_spending_trends: {
        Args: {
          p_user_id: string
          p_household_id?: string
          p_months?: number
        }
        Returns: {
          month_year: string
          month_start: string
          total_spent: number
          receipt_count: number
          avg_receipt: number
        }[]
      }
      get_top_stores: {
        Args: {
          p_user_id: string
          p_household_id?: string
          p_start_date?: string
          p_end_date?: string
          p_limit?: number
        }
        Returns: {
          store_name: string
          visit_count: number
          total_spent: number
          avg_spent: number
          last_visit: string
        }[]
      }
      create_household: {
        Args: {
          p_name: string
          p_user_id: string
        }
        Returns: string
      }
      join_household_by_invite: {
        Args: {
          p_invite_code: string
          p_user_id: string
        }
        Returns: string
      }
      get_frequent_items: {
        Args: {
          p_user_id: string
          p_household_id?: string
          p_limit?: number
        }
        Returns: {
          item_name: string
          category_name: string
          purchase_count: number
          last_purchased: string
          avg_price: number
        }[]
      }
      normalize_store_name: {
        Args: {
          p_raw_name: string
        }
        Returns: string
      }
      get_store_by_name: {
        Args: {
          p_store_name: string
        }
        Returns: {
          id: string
          canonical_name: string
          display_name: string
          chain_id: string | null
          deal_source: string | null
          cache_ttl_hours: number
          is_supported: boolean
        }[]
      }
      is_deals_cache_fresh: {
        Args: {
          p_store_name: string
        }
        Returns: boolean
      }
      get_personalized_deals: {
        Args: {
          p_user_id: string
          p_household_id?: string
          p_limit?: number
        }
        Returns: {
          deal_id: string
          store_name: string
          store_display_name: string
          title: string
          description: string | null
          deal_type: 'percentage' | 'bogo' | 'fixed_price' | 'bundle' | 'points'
          discount_value: number | null
          product_name: string | null
          category_name: string | null
          start_date: string | null
          end_date: string | null
          image_url: string | null
          source_url: string | null
          relevance_score: number
          days_left: number | null
          is_favorite_store: boolean
        }[]
      }
      get_supported_stores: {
        Args: Record<string, never>
        Returns: {
          id: string
          canonical_name: string
          display_name: string
          chain_id: string | null
          logo_url: string | null
          cache_ttl_hours: number
        }[]
      }
      upsert_discovered_postal_code: {
        Args: {
          p_user_id: string
          p_postal_code: string
          p_store_name?: string | null
        }
        Returns: void
      }
    }
    Enums: {
      household_role: 'owner' | 'admin' | 'member'
      receipt_status: 'pending' | 'processing' | 'completed' | 'failed'
      deal_type: 'percentage' | 'bogo' | 'fixed_price' | 'bundle' | 'points'
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]
