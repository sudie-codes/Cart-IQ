import type { Store } from './types'

// Client-side store alias mapping for quick normalization
// This mirrors the database aliases for performance on the client
const STORE_ALIASES: Record<string, string[]> = {
  'Whole Foods': [
    'whole foods',
    'wfm',
    'whole foods market',
    'wholefoods',
  ],
  Target: [
    'target',
    'supertarget',
    'super target',
    'target store',
  ],
  Costco: [
    'costco',
    'costco wholesale',
    'costco warehouse',
  ],
  Safeway: [
    'safeway',
    'vons',
    'albertsons',
    'safeway inc',
  ],
}

// Supported store chain IDs for API lookups
export const SUPPORTED_CHAIN_IDS: Record<string, string> = {
  'Whole Foods': 'wholefoods',
  Target: 'target',
  Costco: 'costco',
  Safeway: 'safeway',
}

/**
 * Normalize a store name to its canonical form (client-side)
 * This is a fast client-side implementation that mirrors the database function
 */
export function normalizeStoreName(rawName: string): string {
  if (!rawName || rawName.trim() === '') {
    return rawName
  }

  const cleaned = rawName.toLowerCase().trim()

  for (const [canonical, aliases] of Object.entries(STORE_ALIASES)) {
    // Exact alias match
    if (aliases.includes(cleaned)) {
      return canonical
    }
    // Partial match - raw name contains alias
    for (const alias of aliases) {
      if (cleaned.includes(alias)) {
        return canonical
      }
    }
  }

  return rawName
}

/**
 * Get the chain ID for a store (used for API lookups)
 */
export function getChainId(storeName: string): string | null {
  const normalized = normalizeStoreName(storeName)
  return SUPPORTED_CHAIN_IDS[normalized] || null
}

/**
 * Check if a store is supported for deal fetching
 */
export function isStoreSupported(storeName: string): boolean {
  const normalized = normalizeStoreName(storeName)
  return normalized in SUPPORTED_CHAIN_IDS
}

/**
 * Get all supported store names
 */
export function getSupportedStoreNames(): string[] {
  return Object.keys(SUPPORTED_CHAIN_IDS)
}

/**
 * Filter a list of store names to only include supported stores
 */
export function filterSupportedStores(storeNames: string[]): string[] {
  return storeNames
    .map(normalizeStoreName)
    .filter(isStoreSupported)
    .filter((name, index, arr) => arr.indexOf(name) === index) // dedupe
}

/**
 * Get cache TTL in hours for a store (defaults to 24 if not found)
 */
export function getStoreCacheTTL(storeName: string): number {
  const normalized = normalizeStoreName(storeName)

  const ttlMap: Record<string, number> = {
    'Whole Foods': 24,
    Target: 12,
    Costco: 48,
    Safeway: 24,
  }

  return ttlMap[normalized] || 24
}
