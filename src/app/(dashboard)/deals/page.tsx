'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Tag,
  Store,
  Star,
  Search,
  X,
  Sparkles,
  Heart,
  RefreshCw,
  Receipt,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectSeparator,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ZipCodeSelector } from '@/components/deals/zip-code-selector'
import type { PersonalizedDeal, DiscoveredPostalCode, Store as StoreType, DealsApiResponse } from '@/lib/deals/types'

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'produce', label: 'Produce' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'meat & seafood', label: 'Meat & Seafood' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'frozen', label: 'Frozen' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'groceries', label: 'Groceries' },
]

const DEAL_TYPE_COLORS: Record<string, string> = {
  percentage: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  bogo: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  fixed_price: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  bundle: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  points: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
}

function DealCardSkeleton() {
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 animate-pulse">
      <div className="flex items-start justify-between mb-3">
        <div className="h-5 w-20 bg-stone-200 dark:bg-stone-700 rounded" />
        <div className="h-4 w-16 bg-stone-200 dark:bg-stone-700 rounded" />
      </div>
      <div className="h-6 w-3/4 bg-stone-200 dark:bg-stone-700 rounded mb-2" />
      <div className="h-4 w-full bg-stone-200 dark:bg-stone-700 rounded mb-3" />
      <div className="pt-3 border-t border-stone-100 dark:border-stone-800">
        <div className="h-4 w-24 bg-stone-200 dark:bg-stone-700 rounded" />
      </div>
    </div>
  )
}

export default function DealsPage() {
  const [deals, setDeals] = useState<PersonalizedDeal[]>([])
  const [userTopStores, setUserTopStores] = useState<string[]>([])
  const [supportedStores, setSupportedStores] = useState<StoreType[]>([])
  const [activePostalCode, setActivePostalCode] = useState('')
  const [discoveredPostalCodes, setDiscoveredPostalCodes] = useState<DiscoveredPostalCode[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedStore, setSelectedStore] = useState('all')

  const fetchDeals = useCallback(async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setError(null)

      const response = await fetch('/api/deals')
      const data: DealsApiResponse = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to fetch deals')
      }

      setDeals(data.data.deals)
      setUserTopStores(data.data.userTopStores)
      setSupportedStores(data.data.supportedStores)
      setActivePostalCode(data.data.activePostalCode)
      setDiscoveredPostalCodes(data.data.discoveredPostalCodes)
    } catch (err) {
      console.error('Error fetching deals:', err)
      setError(err instanceof Error ? err.message : 'Failed to load deals')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchDeals()
  }, [fetchDeals])

  // Get unique stores from deals for filter dropdown
  const storesFromDeals = [...new Set(deals.map((d) => d.store_name))]

  // Filter deals based on search, category, and store
  const filteredDeals = deals.filter((deal) => {
    const matchesSearch =
      searchQuery === '' ||
      deal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.store_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.product_name?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory =
      selectedCategory === 'all' ||
      deal.category_name?.toLowerCase() === selectedCategory.toLowerCase()
    const matchesStore =
      selectedStore === 'all' || deal.store_name === selectedStore
    return matchesSearch && matchesCategory && matchesStore
  })

  // Separate deals from user's stores vs other deals
  const userStoreDeals = filteredDeals.filter((d) => d.is_favorite_store)
  const otherDeals = filteredDeals.filter((d) => !d.is_favorite_store)

  // Sort by relevance score (already sorted from API, but ensure order)
  const sortedUserDeals = [...userStoreDeals].sort((a, b) => b.relevance_score - a.relevance_score)
  const sortedOtherDeals = [...otherDeals].sort((a, b) => b.relevance_score - a.relevance_score)

  const formatDealType = (deal: PersonalizedDeal) => {
    switch (deal.deal_type) {
      case 'percentage':
        return deal.discount_value ? `${deal.discount_value}% Off` : 'Discount'
      case 'bogo':
        return 'Buy 1 Get 1'
      case 'fixed_price':
        return deal.discount_value ? `$${deal.discount_value} Off` : 'Sale'
      case 'bundle':
        return 'Bundle Deal'
      case 'points':
        return 'Points Bonus'
      default:
        return 'Deal'
    }
  }

  const renderDealCard = (deal: PersonalizedDeal) => {
    const isExpiringSoon = deal.days_left !== null && deal.days_left <= 2

    return (
      <div
        key={deal.deal_id}
        className={cn(
          'group p-4 rounded-2xl bg-white dark:bg-stone-900 border transition-all hover:shadow-lg',
          deal.is_favorite_store
            ? 'border-emerald-200 dark:border-emerald-800 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-emerald-500/10'
            : 'border-stone-200/50 dark:border-stone-800/50 hover:border-stone-300 dark:hover:border-stone-700 hover:shadow-stone-500/5'
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className={cn('font-[family-name:var(--font-body)] text-xs', DEAL_TYPE_COLORS[deal.deal_type] || DEAL_TYPE_COLORS.percentage)}>
              {formatDealType(deal)}
            </Badge>
            {deal.is_favorite_store && (
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 font-[family-name:var(--font-body)] text-xs">
                <Heart className="w-3 h-3 mr-1 fill-current" />
                Your Store
              </Badge>
            )}
          </div>
          {deal.days_left !== null && (
            <span
              className={cn(
                'font-[family-name:var(--font-body)] text-xs whitespace-nowrap',
                isExpiringSoon ? 'text-red-500' : 'text-stone-500'
              )}
            >
              {deal.days_left === 0
                ? 'Ends today'
                : deal.days_left === 1
                ? '1 day left'
                : deal.days_left < 0
                ? 'Expired'
                : `${deal.days_left} days left`}
            </span>
          )}
        </div>

        {/* Title & Description */}
        <h3 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100 mb-1">
          {deal.title}
        </h3>
        {deal.description && (
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 mb-3 line-clamp-2">
            {deal.description}
          </p>
        )}

        {/* Product name if different from title */}
        {deal.product_name && !deal.title.toLowerCase().includes(deal.product_name.toLowerCase()) && (
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 mb-2">
            {deal.product_name}
          </p>
        )}

        {/* Store */}
        <div className="flex items-center gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
          <Store className="w-4 h-4 text-stone-400" />
          <span className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400">
            {deal.store_display_name || deal.store_name}
          </span>
          {deal.is_favorite_store && (
            <Star className="w-3 h-3 text-amber-500 fill-amber-500 ml-auto" />
          )}
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header skeleton */}
        <div>
          <div className="h-8 w-48 bg-stone-200 dark:bg-stone-700 rounded mb-2 animate-pulse" />
          <div className="h-4 w-64 bg-stone-200 dark:bg-stone-700 rounded animate-pulse" />
        </div>

        {/* Filters skeleton */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 h-11 bg-stone-200 dark:bg-stone-700 rounded-xl animate-pulse" />
          <div className="w-full sm:w-44 h-11 bg-stone-200 dark:bg-stone-700 rounded-xl animate-pulse" />
          <div className="w-full sm:w-44 h-11 bg-stone-200 dark:bg-stone-700 rounded-xl animate-pulse" />
        </div>

        {/* Deals grid skeleton */}
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <DealCardSkeleton key={i} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl text-stone-800 dark:text-stone-100">
            Deals & Savings
          </h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
              {userTopStores.length > 0
                ? `Personalized deals from ${userTopStores.slice(0, 3).join(', ')}${userTopStores.length > 3 ? ` and ${userTopStores.length - 3} more` : ''}`
                : 'Discover deals at your favorite stores'}
            </p>
            {activePostalCode && (
              <ZipCodeSelector
                activePostalCode={activePostalCode}
                discoveredPostalCodes={discoveredPostalCodes}
                onPostalCodeChange={(newZip) => {
                  setActivePostalCode(newZip)
                  fetchDeals(true)
                }}
              />
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => fetchDeals(true)}
          disabled={isRefreshing}
          className="text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
        >
          <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} />
        </Button>
      </div>

      {/* Error state */}
      {error && (
        <Card className="bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="text-red-500">Failed to load deals: {error}</div>
            <Button variant="outline" size="sm" onClick={() => fetchDeals()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <Input
            placeholder="Search deals..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11 font-[family-name:var(--font-body)] bg-white dark:bg-stone-900 rounded-xl"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full"
            >
              <X className="w-3 h-3 text-stone-400" />
            </button>
          )}
        </div>

        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-44 h-11 font-[family-name:var(--font-body)] rounded-xl">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStore} onValueChange={setSelectedStore}>
          <SelectTrigger className="w-full sm:w-44 h-11 font-[family-name:var(--font-body)] rounded-xl">
            <Store className="w-4 h-4 mr-2 text-stone-400" />
            <SelectValue placeholder="All stores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stores</SelectItem>
            {userTopStores.length > 0 && (
              <>
                <SelectSeparator />
                <div className="px-2 py-1.5 text-xs text-stone-500 font-[family-name:var(--font-body)]">
                  Your Stores
                </div>
                {userTopStores.map((store) => (
                  <SelectItem key={`user-${store}`} value={store}>
                    <div className="flex items-center gap-2">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      {store}
                    </div>
                  </SelectItem>
                ))}
              </>
            )}
            {storesFromDeals.filter((s) => !userTopStores.includes(s)).length > 0 && (
              <>
                <SelectSeparator />
                <div className="px-2 py-1.5 text-xs text-stone-500 font-[family-name:var(--font-body)]">
                  All Stores
                </div>
                {storesFromDeals
                  .filter((s) => !userTopStores.includes(s))
                  .map((store) => (
                    <SelectItem key={store} value={store}>
                      {store}
                    </SelectItem>
                  ))}
              </>
            )}
          </SelectContent>
        </Select>
      </div>

      {/* No Receipts State - user hasn't uploaded from supported stores */}
      {!error && deals.length === 0 && userTopStores.length === 0 && !searchQuery && selectedStore === 'all' && selectedCategory === 'all' && (
        <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800">
          <CardContent className="p-8">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center">
                <Receipt className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100 mb-2">
                Upload Receipts to See Deals
              </h2>
              <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400 max-w-md mx-auto mb-4">
                Scan receipts from stores you shop at and we'll show you this week's deals from those stores, personalized to your area.
              </p>
              <div className="flex flex-wrap justify-center gap-2 mb-4">
                {['Whole Foods', 'Target', 'Costco', 'Safeway'].map((store) => (
                  <Badge key={store} variant="secondary" className="font-[family-name:var(--font-body)]">
                    <Store className="w-3 h-3 mr-1" />
                    {store}
                  </Badge>
                ))}
              </div>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                We currently support deals from these stores, with more coming soon.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Deals From Your Stores Section */}
      {sortedUserDeals.length > 0 && selectedStore === 'all' && !searchQuery && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <Heart className="w-4 h-4 text-emerald-600 dark:text-emerald-400 fill-emerald-600 dark:fill-emerald-400" />
            </div>
            <h2 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
              Deals From Your Stores
            </h2>
            <Badge variant="secondary" className="ml-auto font-[family-name:var(--font-body)]">
              {sortedUserDeals.length} deal{sortedUserDeals.length !== 1 ? 's' : ''}
            </Badge>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            {sortedUserDeals.slice(0, 4).map(renderDealCard)}
          </div>
          {sortedUserDeals.length > 4 && (
            <Button
              variant="outline"
              className="w-full mb-6"
              onClick={() => setSelectedStore(userTopStores[0] || 'all')}
            >
              View all {sortedUserDeals.length} deals from your stores
            </Button>
          )}
        </div>
      )}

      {/* All Deals Section */}
      {filteredDeals.length === 0 ? (
        <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800">
          <CardContent className="p-8">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
                <Tag className="w-10 h-10 text-amber-600 dark:text-amber-400" />
              </div>
              <h2 className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100 mb-2">
                No Deals Found
              </h2>
              <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400 max-w-sm mx-auto">
                {searchQuery || selectedCategory !== 'all' || selectedStore !== 'all'
                  ? 'Try adjusting your filters to see more deals'
                  : userTopStores.length > 0
                  ? `Currently tracking: ${userTopStores.join(', ')}`
                  : 'Scan some receipts to see personalized deals from your favorite stores'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Other Deals Header (only show if we have user deals section above) */}
          {sortedUserDeals.length > 0 && sortedOtherDeals.length > 0 && selectedStore === 'all' && !searchQuery && (
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center">
                <Tag className="w-4 h-4 text-stone-600 dark:text-stone-400" />
              </div>
              <h2 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
                More Deals
              </h2>
            </div>
          )}

          {/* Deals Grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            {/* If showing user deals section separately, only show other deals here */}
            {sortedUserDeals.length > 0 && selectedStore === 'all' && !searchQuery
              ? sortedOtherDeals.map(renderDealCard)
              : filteredDeals.map(renderDealCard)}
          </div>
        </>
      )}

      {/* Personalization note */}
      <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/50 border border-stone-200/50 dark:border-stone-800/50">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h4 className="font-[family-name:var(--font-body)] font-medium text-stone-800 dark:text-stone-100 mb-1">
              {userTopStores.length > 0 ? 'Personalized for You' : 'Get Personalized Deals'}
            </h4>
            <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
              {userTopStores.length > 0
                ? `Deals from ${userTopStores.join(', ')} appear first because you shop there frequently.`
                : 'Scan receipts to see deals from stores you shop at most. The more receipts you scan, the better your recommendations become.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
