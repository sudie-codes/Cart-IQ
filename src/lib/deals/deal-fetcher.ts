import { createClient } from '@/lib/supabase/server'
import type { DealInsert, DiscoveredPostalCode, PersonalizedDeal, Store } from './types'
import { fetchFlippDeals } from './providers/flipp'
import { normalizeStoreName, getStoreCacheTTL, getSupportedStoreNames, isStoreSupported } from './store-normalizer'

// Deal row type from database
interface DealRow {
  id: string
  store_name: string
  title: string
  description: string | null
  deal_type: 'percentage' | 'bogo' | 'fixed_price' | 'bundle' | 'points'
  discount_value: number | null
  product_name: string | null
  start_date: string | null
  end_date: string | null
  image_url: string | null
  source_url: string | null
  fetched_at: string
}

// User store info from receipts
interface UserStoreInfo {
  storeName: string
  canonicalName: string
  postalCode: string
  visitCount: number
  lastVisit: string
}

const DEFAULT_ZIP = '94110'

/**
 * Extract a US zip code from a store address string
 * Handles formats like:
 *   "123 Main St, San Francisco, CA 94110"
 *   "456 Oak Ave San Jose CA 95123-4567"
 *   "789 Elm Blvd, Portland, OR 97201"
 */
export function extractZipCode(address: string | null): string | null {
  if (!address) return null

  // Match 5-digit zip (optionally followed by -4 digit extension)
  const match = address.match(/\b(\d{5})(?:-\d{4})?\b/)
  return match ? match[1] : null
}

/**
 * Get the user's stores with their most recent zip codes from receipt data
 */
export async function getUserStoresWithZip(
  userId: string,
  householdId?: string | null
): Promise<UserStoreInfo[]> {
  const supabase = await createClient()

  // Get user's receipts with store info, most recent first
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query = (supabase as any)
    .from('receipts')
    .select('store_name, store_address, receipt_date')
    .eq('user_id', userId)
    .not('store_name', 'is', null)
    .order('receipt_date', { ascending: false })

  // Also include household shared receipts
  if (householdId) {
    query = (supabase as any)
      .from('receipts')
      .select('store_name, store_address, receipt_date')
      .or(`user_id.eq.${userId},and(household_id.eq.${householdId},is_shared.eq.true)`)
      .not('store_name', 'is', null)
      .order('receipt_date', { ascending: false })
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching user store receipts:', error)
    return []
  }

  type ReceiptRow = { store_name: string; store_address: string | null; receipt_date: string | null }
  const receipts = (data as ReceiptRow[]) || []

  // Group by normalized store name, track visit count and most recent zip
  const storeMap = new Map<string, {
    rawName: string
    postalCode: string | null
    visitCount: number
    lastVisit: string | null
  }>()

  for (const receipt of receipts) {
    const canonical = normalizeStoreName(receipt.store_name)
    const existing = storeMap.get(canonical)

    if (!existing) {
      storeMap.set(canonical, {
        rawName: receipt.store_name,
        postalCode: extractZipCode(receipt.store_address),
        visitCount: 1,
        lastVisit: receipt.receipt_date,
      })
    } else {
      existing.visitCount++
      // Use the most recent non-null zip code
      if (!existing.postalCode && receipt.store_address) {
        existing.postalCode = extractZipCode(receipt.store_address)
      }
    }
  }

  // Convert to array, filter to supported stores, sort by visit count
  const stores: UserStoreInfo[] = []

  for (const [canonical, info] of storeMap.entries()) {
    if (!isStoreSupported(canonical)) continue

    stores.push({
      storeName: info.rawName,
      canonicalName: canonical,
      postalCode: info.postalCode || DEFAULT_ZIP,
      visitCount: info.visitCount,
      lastVisit: info.lastVisit || new Date().toISOString(),
    })
  }

  // Sort by visit count descending
  stores.sort((a, b) => b.visitCount - a.visitCount)

  return stores
}

/**
 * Get the user's active postal code and all discovered postal codes.
 * Resolution order: explicit selection > most-used discovered > DEFAULT_ZIP
 */
export async function getUserActivePostalCode(
  userId: string
): Promise<{ activePostalCode: string; discoveredPostalCodes: DiscoveredPostalCode[] }> {
  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('user_deal_preferences')
    .select('active_postal_code, discovered_postal_codes')
    .eq('user_id', userId)
    .single()

  if (error || !data) {
    return { activePostalCode: DEFAULT_ZIP, discoveredPostalCodes: [] }
  }

  const discovered = (data.discovered_postal_codes || []) as DiscoveredPostalCode[]

  // Explicit selection takes priority
  let activePostalCode = data.active_postal_code as string | null
  if (!activePostalCode && discovered.length > 0) {
    // Fall back to most-used zip
    activePostalCode = [...discovered]
      .sort((a, b) => b.receiptCount - a.receiptCount)[0].postalCode
  }

  return {
    activePostalCode: activePostalCode || DEFAULT_ZIP,
    discoveredPostalCodes: discovered,
  }
}

/**
 * Check if cached deals for a store are still fresh
 */
export async function isCacheFresh(storeName: string): Promise<boolean> {
  const supabase = await createClient()
  const canonical = normalizeStoreName(storeName)
  const cacheTTL = getStoreCacheTTL(canonical)
  const cutoffTime = new Date(Date.now() - cacheTTL * 60 * 60 * 1000)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('deals')
    .select('fetched_at')
    .eq('store_name', canonical)
    .eq('is_active', true)
    .gte('fetched_at', cutoffTime.toISOString())
    .limit(1)

  if (error) {
    console.error('Error checking cache freshness:', error)
    return false
  }

  return (data?.length ?? 0) > 0
}

/**
 * Upsert deals to the database
 */
async function upsertDeals(deals: DealInsert[]): Promise<void> {
  if (deals.length === 0) return

  const supabase = await createClient()
  const fetchedAt = new Date().toISOString()

  const dealsWithTimestamp = deals.map((deal) => ({
    ...deal,
    fetched_at: fetchedAt,
  }))

  const storeNames = [...new Set(deals.map((d) => d.store_name))]

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabaseAny = supabase as any

  for (const storeName of storeNames) {
    // Mark old deals as inactive
    await supabaseAny
      .from('deals')
      .update({ is_active: false })
      .eq('store_name', storeName)
      .lt('fetched_at', fetchedAt)
  }

  // Insert new deals
  const { error } = await supabaseAny.from('deals').upsert(dealsWithTimestamp, {
    onConflict: 'store_name,title',
    ignoreDuplicates: false,
  })

  if (error) {
    console.error('Error upserting deals:', error)
    throw error
  }
}

/**
 * Ensure deals are fresh for a specific store + zip, fetching if stale
 */
async function ensureFreshDeals(storeName: string, postalCode: string): Promise<void> {
  const canonical = normalizeStoreName(storeName)
  const isFresh = await isCacheFresh(canonical)

  if (!isFresh) {
    console.log(`Refreshing deals for ${canonical} (zip: ${postalCode})`)
    const freshDeals = await fetchFlippDeals(canonical, postalCode)
    if (freshDeals.length > 0) {
      await upsertDeals(freshDeals)
    }
  } else {
    console.log(`Cache hit for ${canonical}`)
  }
}

/**
 * Get personalized deals for a user based on their receipt history.
 * Only fetches deals from stores the user has actually visited.
 * Uses the user's stored active postal code for location-specific deals.
 */
export async function getPersonalizedDeals(
  userId: string,
  householdId?: string | null,
  limit: number = 50
): Promise<{
  deals: PersonalizedDeal[]
  userStores: UserStoreInfo[]
  activePostalCode: string
  discoveredPostalCodes: DiscoveredPostalCode[]
}> {
  const supabase = await createClient()

  // Get user's active postal code and all discovered codes
  const { activePostalCode, discoveredPostalCodes } = await getUserActivePostalCode(userId)

  // Get user's stores from their receipts
  const userStores = await getUserStoresWithZip(userId, householdId)

  if (userStores.length === 0) {
    return { deals: [], userStores: [], activePostalCode, discoveredPostalCodes }
  }

  // Ensure deals are fresh for each store using the user's active postal code
  // Sequential to avoid database deadlocks on concurrent upserts
  for (const store of userStores) {
    await ensureFreshDeals(store.canonicalName, activePostalCode)
  }

  // Get personalized deals using the database function
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('get_personalized_deals', {
    p_user_id: userId,
    p_household_id: householdId || null,
    p_limit: limit,
  })

  if (error) {
    console.error('Error fetching personalized deals:', error)
    throw error
  }

  return {
    deals: (data as PersonalizedDeal[]) || [],
    userStores,
    activePostalCode,
    discoveredPostalCodes,
  }
}

/**
 * Get user's top store names (normalized)
 */
export async function getUserTopStores(
  userId: string,
  householdId?: string | null,
  limit: number = 5
): Promise<string[]> {
  const userStores = await getUserStoresWithZip(userId, householdId)
  return userStores.slice(0, limit).map((s) => s.canonicalName)
}

/**
 * Get all supported stores
 */
export async function getSupportedStores(): Promise<Store[]> {
  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('get_supported_stores')

  if (error) {
    console.error('Error fetching supported stores:', error)
    return getSupportedStoreNames().map((name, index) => ({
      id: `fallback-${index}`,
      canonical_name: name,
      display_name: name,
      chain_id: null,
      logo_url: null,
      deal_source: 'flipp',
      cache_ttl_hours: getStoreCacheTTL(name),
      is_supported: true,
    }))
  }

  return (data as Store[]) || []
}
