'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { Plus, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatsCards, StatsCardsSkeleton } from '@/components/analytics/stats-cards'
import { SpendingChart, SpendingChartSkeleton } from '@/components/analytics/spending-chart'
import { TrendsChart, TrendsChartSkeleton } from '@/components/analytics/trends-chart'
import { StoreFrequency, StoreFrequencySkeleton } from '@/components/analytics/store-frequency'
import { DateRangePicker, type DateRange, getDateRangeFilter } from '@/components/analytics/date-range-picker'
import { createClient } from '@/lib/supabase/client'
import { useHousehold } from '@/context/household-context'

interface Receipt {
  id: string
  store_name: string | null
  receipt_date: string | null
  total: number
  receipt_items?: {
    category_id: string | null
    total_price: number
    categories?: {
      slug: string
      name: string
    } | null
  }[]
}

export default function DashboardPage() {
  const { activeHouseholdId, currentMode, currentHousehold } = useHousehold()
  const [dateRange, setDateRange] = useState<DateRange>('all')
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [userName, setUserName] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    const supabase = createClient()

    // Get user info
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.user_metadata?.full_name) {
      setUserName(user.user_metadata.full_name.split(' ')[0])
    }

    // Fetch receipts with items and their categories
    const dateFilter = getDateRangeFilter(dateRange)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from('receipts')
      .select('*, receipt_items(category_id, total_price, categories:category_id(slug, name))')

    // Filter based on household mode
    if (currentMode === 'household' && activeHouseholdId) {
      // Household mode: show shared receipts from the household
      query = query
        .eq('household_id', activeHouseholdId)
        .eq('is_shared', true)
    } else {
      // Personal mode: show user's individual receipts (not shared or no household)
      query = query.or('is_shared.eq.false,household_id.is.null')
    }

    query = query.order('receipt_date', { ascending: false })

    if (dateFilter.startDate) {
      query = query.gte('receipt_date', dateFilter.startDate)
    }
    if (dateFilter.endDate) {
      query = query.lte('receipt_date', dateFilter.endDate)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching receipts:', error)
    } else {
      setReceipts(data || [])
    }
    setIsLoading(false)
  }, [dateRange, activeHouseholdId, currentMode])

  // Fetch data on mount, date range change, or refresh
  useEffect(() => {
    fetchData()
  }, [fetchData, refreshKey])

  // Refetch when window regains focus (user navigates back)
  useEffect(() => {
    const handleFocus = () => {
      setRefreshKey(prev => prev + 1)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setRefreshKey(prev => prev + 1)
      }
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  // Calculate stats
  const stats = useMemo(() => {
    const totalSpent = receipts.reduce((sum, r) => sum + (r.total || 0), 0)
    const receiptCount = receipts.length
    const avgTransaction = receiptCount > 0 ? totalSpent / receiptCount : 0

    // Find top store
    const storeCount: Record<string, number> = {}
    receipts.forEach((r) => {
      if (r.store_name) {
        storeCount[r.store_name] = (storeCount[r.store_name] || 0) + 1
      }
    })
    const topStore = Object.entries(storeCount).sort((a, b) => b[1] - a[1])[0]

    return {
      totalSpent,
      receiptCount,
      avgTransaction,
      topStore: topStore?.[0],
      topStoreCount: topStore?.[1],
    }
  }, [receipts])

  // Calculate spending by category
  const categoryData = useMemo(() => {
    const categoryTotals: Record<string, number> = {}

    receipts.forEach((receipt) => {
      receipt.receipt_items?.forEach((item) => {
        // Use the joined category slug, fallback to 'other'
        const category = item.categories?.slug || 'other'
        categoryTotals[category] = (categoryTotals[category] || 0) + (item.total_price || 0)
      })
    })

    return Object.entries(categoryTotals).map(([category, amount]) => ({
      category,
      amount,
    }))
  }, [receipts])

  // Calculate monthly trends
  const trendsData = useMemo(() => {
    const monthlyTotals: Record<string, { amount: number; count: number }> = {}

    receipts.forEach((receipt) => {
      if (receipt.receipt_date) {
        const month = receipt.receipt_date.slice(0, 7) // YYYY-MM
        if (!monthlyTotals[month]) {
          monthlyTotals[month] = { amount: 0, count: 0 }
        }
        monthlyTotals[month].amount += receipt.total || 0
        monthlyTotals[month].count += 1
      }
    })

    return Object.entries(monthlyTotals)
      .map(([month, data]) => ({
        month,
        amount: data.amount,
        receiptCount: data.count,
      }))
      .sort((a, b) => a.month.localeCompare(b.month))
  }, [receipts])

  // Calculate store frequency
  const storeData = useMemo(() => {
    const stores: Record<string, { visitCount: number; totalSpent: number }> = {}

    receipts.forEach((receipt) => {
      const storeName = receipt.store_name || 'Unknown Store'
      if (!stores[storeName]) {
        stores[storeName] = { visitCount: 0, totalSpent: 0 }
      }
      stores[storeName].visitCount += 1
      stores[storeName].totalSpent += receipt.total || 0
    })

    return Object.entries(stores).map(([storeName, data]) => ({
      storeName,
      visitCount: data.visitCount,
      totalSpent: data.totalSpent,
    }))
  }, [receipts])

  const hasData = receipts.length > 0

  return (
    <div className="space-y-8">
      {/* Welcome section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl lg:text-3xl text-stone-800 dark:text-stone-100">
            Welcome back{userName ? `, ${userName}` : ''}!
          </h2>
          <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400 mt-1">
            {currentMode === 'household' && currentHousehold
              ? `Viewing ${currentHousehold.name} household spending.`
              : "Here's what's happening with your personal grocery spending."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <DateRangePicker value={dateRange} onChange={setDateRange} />
          <Link href="/receipts/new">
            <Button className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-md shadow-emerald-500/20">
              <Plus className="w-4 h-4 mr-2" />
              Scan Receipt
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats cards */}
      {isLoading ? (
        <StatsCardsSkeleton />
      ) : (
        <StatsCards
          totalSpent={stats.totalSpent}
          receiptCount={stats.receiptCount}
          avgTransaction={stats.avgTransaction}
          topStore={stats.topStore}
          topStoreCount={stats.topStoreCount}
        />
      )}

      {/* Charts section */}
      {hasData ? (
        <div className="grid lg:grid-cols-2 gap-6">
          {isLoading ? (
            <>
              <SpendingChartSkeleton />
              <TrendsChartSkeleton />
            </>
          ) : (
            <>
              <SpendingChart data={categoryData} />
              <TrendsChart data={trendsData} />
            </>
          )}
        </div>
      ) : null}

      {/* Store frequency */}
      {hasData ? (
        isLoading ? (
          <StoreFrequencySkeleton />
        ) : (
          <StoreFrequency data={storeData} />
        )
      ) : null}

      {/* Empty state / Getting started */}
      {!isLoading && !hasData && (
        <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800 shadow-sm">
          <CardHeader>
            <CardTitle className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100">
              Get Started
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="w-20 h-20 mx-auto mb-4 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center">
                <Receipt className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
              </div>

              <h3 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100 mb-2">
                No receipts yet
              </h3>
              <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400 max-w-sm mx-auto mb-6">
                Start tracking your grocery spending by scanning your first receipt. Our AI will automatically extract all the items.
              </p>

              <Link href="/receipts/new">
                <Button className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-md shadow-emerald-500/20">
                  <Plus className="w-4 h-4 mr-2" />
                  Scan Your First Receipt
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick actions grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link href="/lists">
          <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all group cursor-pointer">
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Plus className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h4 className="font-[family-name:var(--font-body)] font-medium text-stone-800 dark:text-stone-100">
                    Create Grocery List
                  </h4>
                  <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 dark:text-stone-400">
                    Get AI-powered suggestions
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/household">
          <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all group cursor-pointer">
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Plus className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h4 className="font-[family-name:var(--font-body)] font-medium text-stone-800 dark:text-stone-100">
                    Set Up Household
                  </h4>
                  <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 dark:text-stone-400">
                    Share with family members
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/deals">
          <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all group cursor-pointer sm:col-span-2 lg:col-span-1">
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Receipt className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h4 className="font-[family-name:var(--font-body)] font-medium text-stone-800 dark:text-stone-100">
                    Browse Deals
                  </h4>
                  <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 dark:text-stone-400">
                    Find savings at your stores
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
