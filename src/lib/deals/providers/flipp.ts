import type { DealInsert } from '../types'
import { normalizeStoreName } from '../store-normalizer'

const BACKFLIPP_BASE_URL = 'https://backflipp.wishabi.com/flipp/items/search'
const DEFAULT_LOCALE = 'en-us'
const DEFAULT_ZIP = '94110'

interface FlippItem {
  id: number
  name: string
  current_price: number | null
  original_price: number | null
  pre_price_text: string | null
  post_price_text: string | null
  valid_from: string
  valid_to: string
  clean_image_url: string | null
  clipping_image_url: string | null
  merchant: string
  merchant_id: number
  merchant_name: string | null
  merchant_logo: string | null
  flyer_id: number
  _L1: string | null // category
  _L2: string | null // subcategory
  description: string | null
  sale_story: string | null
}

interface FlippSearchResponse {
  items: FlippItem[]
  ecom_items?: unknown[]
}

/**
 * Determine deal type from Flipp item data
 */
function inferDealType(item: FlippItem): {
  type: 'percentage' | 'bogo' | 'fixed_price' | 'bundle' | 'points'
  value: number | null
} {
  const name = (item.name || '').toLowerCase()
  const prePriceText = (item.pre_price_text || '').toLowerCase()
  const saleStory = (item.sale_story || '').toLowerCase()
  const combined = `${name} ${prePriceText} ${saleStory}`

  // BOGO patterns
  if (
    combined.includes('buy 1 get 1') ||
    combined.includes('bogo') ||
    combined.includes('buy one get one') ||
    combined.includes('b1g1')
  ) {
    return { type: 'bogo', value: null }
  }

  // Bundle patterns (X for $Y)
  const bundleMatch = combined.match(/(\d+)\s*(?:for|\/)\s*\$(\d+(?:\.\d{2})?)/i)
  if (bundleMatch) {
    return { type: 'bundle', value: parseFloat(bundleMatch[2]) }
  }

  // Percentage off
  const percentMatch = combined.match(/(\d+)\s*%\s*off/i)
  if (percentMatch) {
    return { type: 'percentage', value: parseInt(percentMatch[1], 10) }
  }

  // Fixed dollar off
  if (item.current_price && item.original_price && item.original_price > item.current_price) {
    const diff = item.original_price - item.current_price
    return { type: 'fixed_price', value: Math.round(diff * 100) / 100 }
  }

  const dollarOffMatch = combined.match(/\$(\d+(?:\.\d{2})?)\s*off/i)
  if (dollarOffMatch) {
    return { type: 'fixed_price', value: parseFloat(dollarOffMatch[1]) }
  }

  // Default - if there's a current price, it's a fixed price deal
  if (item.current_price) {
    return { type: 'fixed_price', value: null }
  }

  return { type: 'percentage', value: null }
}

/**
 * Convert a Flipp item to our DealInsert format
 */
function flippItemToDeal(item: FlippItem, storeName: string): DealInsert {
  const { type, value } = inferDealType(item)

  // Build a descriptive title
  let title = item.name || 'Deal'
  if (item.current_price && item.original_price && item.original_price > item.current_price) {
    const savings = (item.original_price - item.current_price).toFixed(2)
    title = `$${savings} Off ${item.name}`
  } else if (item.pre_price_text) {
    title = `${item.pre_price_text} ${item.name}`
  }

  // Build description
  const descParts: string[] = []
  if (item.description) descParts.push(item.description)
  if (item.current_price) descParts.push(`Now $${item.current_price.toFixed(2)}`)
  if (item.original_price && item.original_price !== item.current_price) {
    descParts.push(`Was $${item.original_price.toFixed(2)}`)
  }
  const description = descParts.length > 0 ? descParts.join(' - ') : null

  return {
    store_name: normalizeStoreName(storeName),
    title: title.substring(0, 255), // Truncate to reasonable length
    description,
    deal_type: type,
    discount_value: value,
    product_name: item.name,
    start_date: item.valid_from ? item.valid_from.split('T')[0] : null,
    end_date: item.valid_to ? item.valid_to.split('T')[0] : null,
    source_url: null,
    source_name: 'Flipp',
    image_url: item.clean_image_url || item.clipping_image_url || null,
    is_active: true,
  }
}

/**
 * Fetch deals from the Flipp backflipp API for a specific store and zip code
 */
export async function fetchFlippDeals(
  storeName: string,
  postalCode: string = DEFAULT_ZIP
): Promise<DealInsert[]> {
  const canonical = normalizeStoreName(storeName)

  const url = new URL(BACKFLIPP_BASE_URL)
  url.searchParams.set('locale', DEFAULT_LOCALE)
  url.searchParams.set('postal_code', postalCode)
  url.searchParams.set('q', canonical)

  try {
    const response = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'CartIQ/1.0',
        Accept: 'application/json',
      },
      next: { revalidate: 3600 }, // Cache at fetch level for 1 hour
    })

    if (!response.ok) {
      console.error(`Flipp API error: ${response.status} ${response.statusText}`)
      return []
    }

    const data: FlippSearchResponse = await response.json()

    if (!data.items || data.items.length === 0) {
      console.log(`No flyer items found for ${canonical} in ${postalCode}`)
      return []
    }

    // Filter to only items from the requested merchant
    const merchantItems = data.items.filter((item) => {
      const merchant = (item.merchant || item.merchant_name || '').toLowerCase()
      return merchant.includes(canonical.toLowerCase()) ||
        canonical.toLowerCase().includes(merchant)
    })

    // If strict matching returned nothing, use all items (the query already filtered)
    const itemsToUse = merchantItems.length > 0 ? merchantItems : data.items

    // Convert to our deal format and deduplicate by name
    const seen = new Set<string>()
    const deals: DealInsert[] = []

    for (const item of itemsToUse) {
      const key = `${canonical}:${item.name}`.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      deals.push(flippItemToDeal(item, canonical))
    }

    console.log(`Fetched ${deals.length} deals for ${canonical} (zip: ${postalCode})`)
    return deals
  } catch (error) {
    console.error(`Error fetching Flipp deals for ${canonical}:`, error)
    return []
  }
}

/**
 * Fetch deals for multiple stores with their respective zip codes
 */
export async function fetchFlippDealsForStores(
  storeZipPairs: { storeName: string; postalCode: string }[]
): Promise<DealInsert[]> {
  const allDeals: DealInsert[] = []

  // Fetch in parallel with concurrency limit
  const batchSize = 3
  for (let i = 0; i < storeZipPairs.length; i += batchSize) {
    const batch = storeZipPairs.slice(i, i + batchSize)
    const results = await Promise.all(
      batch.map(({ storeName, postalCode }) =>
        fetchFlippDeals(storeName, postalCode)
      )
    )
    for (const deals of results) {
      allDeals.push(...deals)
    }
  }

  return allDeals
}
