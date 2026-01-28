import type { Database } from '@/types/database'

export type DealType = Database['public']['Enums']['deal_type']

export interface Store {
  id: string
  canonical_name: string
  display_name: string
  chain_id: string | null
  logo_url: string | null
  deal_source: string | null
  cache_ttl_hours: number
  is_supported: boolean
}

export interface Deal {
  id: string
  store_name: string
  store_location: string | null
  store_id: string | null
  title: string
  description: string | null
  deal_type: DealType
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
}

export interface PersonalizedDeal {
  deal_id: string
  store_name: string
  store_display_name: string
  title: string
  description: string | null
  deal_type: DealType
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
}

export interface DealInsert {
  store_name: string
  store_id?: string | null
  title: string
  description?: string | null
  deal_type: DealType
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
}

export interface FlippDeal {
  id: string
  name: string
  description: string | null
  price_text: string | null
  sale_story: string | null
  valid_from: string | null
  valid_to: string | null
  image_url: string | null
  category: string | null
  merchant: string
  merchant_logo: string | null
}

export interface FlippFlyer {
  id: string
  merchant: string
  merchant_logo: string | null
  valid_from: string
  valid_to: string
  items: FlippDeal[]
}

export interface DealFetchResult {
  deals: DealInsert[]
  store: string
  source: string
  fetchedAt: string
}

export interface DiscoveredPostalCode {
  postalCode: string
  stores: string[]
  receiptCount: number
  lastSeenAt: string
  firstSeenAt: string
}

export interface DealsApiResponse {
  success: boolean
  data: {
    deals: PersonalizedDeal[]
    userTopStores: string[]
    supportedStores: Store[]
    totalCount: number
    activePostalCode: string
    discoveredPostalCodes: DiscoveredPostalCode[]
  }
  error?: string
}
