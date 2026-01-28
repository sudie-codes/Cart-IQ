// Deal types and interfaces
export * from './types'

// Store normalization utilities
export {
  normalizeStoreName,
  getChainId,
  isStoreSupported,
  getSupportedStoreNames,
  filterSupportedStores,
  getStoreCacheTTL,
} from './store-normalizer'

// Deal fetching with caching
export {
  extractZipCode,
  getUserStoresWithZip,
  getUserActivePostalCode,
  isCacheFresh,
  getPersonalizedDeals,
  getUserTopStores,
  getSupportedStores,
} from './deal-fetcher'

// Providers
export { fetchFlippDeals, fetchFlippDealsForStores } from './providers/flipp'
