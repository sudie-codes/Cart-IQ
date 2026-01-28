'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Search,
  Filter,
  Calendar,
  Store,
  Receipt,
  ChevronRight,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useHousehold } from '@/context/household-context'
import { SharedIndicator } from '@/components/ui/shared-indicator'
import type { Database } from '@/types/database'

type Receipt = Database['public']['Tables']['receipts']['Row']

export default function ReceiptsPage() {
  const router = useRouter()
  const { activeHouseholdId, currentMode } = useHousehold()
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'date' | 'total' | 'store'>('date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [filterStore, setFilterStore] = useState<string>('all')
  const [stores, setStores] = useState<string[]>([])

  useEffect(() => {
    const fetchReceipts = async () => {
      setIsLoading(true)
      const supabase = createClient()

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let query = (supabase as any)
        .from('receipts')
        .select('*')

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

      const { data, error } = await query.order('receipt_date', { ascending: false })

      if (error) {
        console.error('Error fetching receipts:', error)
      } else {
        const receiptsData = data as Receipt[]
        setReceipts(receiptsData || [])
        // Extract unique store names for filter
        const uniqueStores = [...new Set(receiptsData?.map((r) => r.store_name).filter(Boolean))] as string[]
        setStores(uniqueStores)
      }
      setIsLoading(false)
    }

    fetchReceipts()
  }, [activeHouseholdId, currentMode])

  // Filter and sort receipts
  const filteredReceipts = receipts
    .filter((receipt) => {
      const matchesSearch =
        searchQuery === '' ||
        receipt.store_name?.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStore =
        filterStore === 'all' || receipt.store_name === filterStore
      return matchesSearch && matchesStore
    })
    .sort((a, b) => {
      let comparison = 0
      switch (sortBy) {
        case 'date':
          comparison =
            new Date(a.receipt_date || 0).getTime() -
            new Date(b.receipt_date || 0).getTime()
          break
        case 'total':
          comparison = (a.total || 0) - (b.total || 0)
          break
        case 'store':
          comparison = (a.store_name || '').localeCompare(b.store_name || '')
          break
      }
      return sortOrder === 'desc' ? -comparison : comparison
    })

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Unknown date'
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '$0.00'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  // Calculate stats
  const totalSpent = receipts.reduce((sum, r) => sum + (r.total || 0), 0)
  const receiptCount = receipts.length
  const avgReceipt = receiptCount > 0 ? totalSpent / receiptCount : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl text-stone-800 dark:text-stone-100">
            Receipts
          </h1>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 mt-1">
            {receiptCount} receipts • {formatCurrency(totalSpent)} total
          </p>
        </div>

        <Link href="/receipts/new">
          <Button className="w-full sm:w-auto h-11 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-emerald-500/25">
            <Plus className="w-5 h-5 mr-2" />
            Scan Receipt
          </Button>
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/40 dark:to-emerald-900/20 border border-emerald-200/50 dark:border-emerald-800/30">
          <p className="font-[family-name:var(--font-body)] text-xs text-emerald-600 dark:text-emerald-400 mb-1">
            Total Spent
          </p>
          <p className="font-[family-name:var(--font-display)] text-lg sm:text-xl text-emerald-700 dark:text-emerald-300">
            {formatCurrency(totalSpent)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/50 border border-stone-200/50 dark:border-stone-800/30">
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mb-1">
            Receipts
          </p>
          <p className="font-[family-name:var(--font-display)] text-lg sm:text-xl text-stone-700 dark:text-stone-300">
            {receiptCount}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/50 border border-stone-200/50 dark:border-stone-800/30">
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mb-1">
            Average
          </p>
          <p className="font-[family-name:var(--font-display)] text-lg sm:text-xl text-stone-700 dark:text-stone-300">
            {formatCurrency(avgReceipt)}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <Input
            placeholder="Search receipts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11 font-[family-name:var(--font-body)] bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 rounded-xl"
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

        {/* Desktop filters */}
        <div className="hidden sm:flex gap-2">
          <Select value={filterStore} onValueChange={setFilterStore}>
            <SelectTrigger className="w-40 h-11 font-[family-name:var(--font-body)] rounded-xl">
              <Store className="w-4 h-4 mr-2 text-stone-400" />
              <SelectValue placeholder="All stores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stores</SelectItem>
              {stores.map((store) => (
                <SelectItem key={store} value={store}>
                  {store}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={`${sortBy}-${sortOrder}`}
            onValueChange={(value) => {
              const [sort, order] = value.split('-') as [typeof sortBy, typeof sortOrder]
              setSortBy(sort)
              setSortOrder(order)
            }}
          >
            <SelectTrigger className="w-40 h-11 font-[family-name:var(--font-body)] rounded-xl">
              <SlidersHorizontal className="w-4 h-4 mr-2 text-stone-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date-desc">Newest first</SelectItem>
              <SelectItem value="date-asc">Oldest first</SelectItem>
              <SelectItem value="total-desc">Highest amount</SelectItem>
              <SelectItem value="total-asc">Lowest amount</SelectItem>
              <SelectItem value="store-asc">Store A-Z</SelectItem>
              <SelectItem value="store-desc">Store Z-A</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Mobile filter sheet */}
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              className="sm:hidden h-11 font-[family-name:var(--font-body)] rounded-xl"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-3xl">
            <SheetHeader>
              <SheetTitle className="font-[family-name:var(--font-display)]">
                Filter & Sort
              </SheetTitle>
            </SheetHeader>
            <div className="py-6 space-y-4">
              <div>
                <label className="font-[family-name:var(--font-body)] text-sm text-stone-500 mb-2 block">
                  Store
                </label>
                <Select value={filterStore} onValueChange={setFilterStore}>
                  <SelectTrigger className="w-full h-12 font-[family-name:var(--font-body)] rounded-xl">
                    <SelectValue placeholder="All stores" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All stores</SelectItem>
                    {stores.map((store) => (
                      <SelectItem key={store} value={store}>
                        {store}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="font-[family-name:var(--font-body)] text-sm text-stone-500 mb-2 block">
                  Sort by
                </label>
                <Select
                  value={`${sortBy}-${sortOrder}`}
                  onValueChange={(value) => {
                    const [sort, order] = value.split('-') as [typeof sortBy, typeof sortOrder]
                    setSortBy(sort)
                    setSortOrder(order)
                  }}
                >
                  <SelectTrigger className="w-full h-12 font-[family-name:var(--font-body)] rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date-desc">Newest first</SelectItem>
                    <SelectItem value="date-asc">Oldest first</SelectItem>
                    <SelectItem value="total-desc">Highest amount</SelectItem>
                    <SelectItem value="total-asc">Lowest amount</SelectItem>
                    <SelectItem value="store-asc">Store A-Z</SelectItem>
                    <SelectItem value="store-desc">Store Z-A</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Receipt list */}
      <div className="space-y-3">
        {isLoading ? (
          // Loading skeleton
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 animate-pulse"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-stone-200 dark:bg-stone-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 bg-stone-200 dark:bg-stone-800 rounded" />
                  <div className="h-3 w-24 bg-stone-100 dark:bg-stone-800/50 rounded" />
                </div>
                <div className="h-5 w-16 bg-stone-200 dark:bg-stone-800 rounded" />
              </div>
            </div>
          ))
        ) : filteredReceipts.length === 0 ? (
          // Empty state
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
              <Receipt className="w-10 h-10 text-stone-400" />
            </div>
            <h3 className="font-[family-name:var(--font-display)] text-xl text-stone-700 dark:text-stone-300 mb-2">
              {searchQuery || filterStore !== 'all'
                ? 'No receipts found'
                : 'No receipts yet'}
            </h3>
            <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 mb-6 max-w-xs mx-auto">
              {searchQuery || filterStore !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Scan your first receipt to start tracking your spending'}
            </p>
            {!searchQuery && filterStore === 'all' && (
              <Link href="/receipts/new">
                <Button className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-emerald-500/25">
                  <Plus className="w-4 h-4 mr-2" />
                  Scan Your First Receipt
                </Button>
              </Link>
            )}
          </div>
        ) : (
          // Receipt cards
          filteredReceipts.map((receipt) => (
            <Link key={receipt.id} href={`/receipts/${receipt.id}`}>
              <div className="group p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-lg hover:shadow-emerald-500/5 transition-all duration-300 cursor-pointer">
                <div className="flex items-center gap-4">
                  {/* Store icon */}
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-950/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                    <Store className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>

                  {/* Receipt info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-[family-name:var(--font-display)] text-base text-stone-800 dark:text-stone-100 truncate">
                        {receipt.store_name || 'Unknown Store'}
                      </h3>
                      {receipt.is_shared && <SharedIndicator />}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Calendar className="w-3 h-3 text-stone-400" />
                      <span className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                        {formatDate(receipt.receipt_date)}
                      </span>
                      {receipt.receipt_number && (
                        <>
                          <span className="text-stone-300">•</span>
                          <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                            #{receipt.receipt_number}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Amount and arrow */}
                  <div className="flex items-center gap-2">
                    <span className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
                      {formatCurrency(receipt.total)}
                    </span>
                    <ChevronRight className="w-5 h-5 text-stone-300 dark:text-stone-600 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
