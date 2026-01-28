'use client'

import { ArrowUp, ArrowDown, Receipt, Store, DollarSign, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  change?: number
  changeLabel?: string
  icon: React.ReactNode
  iconBgClass?: string
  iconColorClass?: string
}

function StatCard({
  title,
  value,
  change,
  changeLabel,
  icon,
  iconBgClass = 'bg-emerald-100 dark:bg-emerald-900/30',
  iconColorClass = 'text-emerald-600 dark:text-emerald-400',
}: StatCardProps) {
  const isPositive = change !== undefined && change >= 0
  const hasChange = change !== undefined

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 hover:shadow-lg hover:shadow-stone-500/5 transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 dark:text-stone-400">
            {title}
          </p>
          <p className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl text-stone-800 dark:text-stone-100 mt-1">
            {value}
          </p>
          {hasChange && (
            <div className="flex items-center gap-1 mt-2">
              <span
                className={cn(
                  'flex items-center gap-0.5 text-xs font-medium',
                  isPositive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                )}
              >
                {isPositive ? (
                  <ArrowUp className="w-3 h-3" />
                ) : (
                  <ArrowDown className="w-3 h-3" />
                )}
                {Math.abs(change).toFixed(1)}%
              </span>
              {changeLabel && (
                <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                  {changeLabel}
                </span>
              )}
            </div>
          )}
        </div>
        <div
          className={cn(
            'w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0',
            iconBgClass
          )}
        >
          <div className={iconColorClass}>{icon}</div>
        </div>
      </div>
    </div>
  )
}

interface StatsCardsProps {
  totalSpent: number
  totalSpentChange?: number
  receiptCount: number
  receiptCountChange?: number
  avgTransaction: number
  avgTransactionChange?: number
  topStore?: string
  topStoreCount?: number
}

export function StatsCards({
  totalSpent,
  totalSpentChange,
  receiptCount,
  receiptCountChange,
  avgTransaction,
  avgTransactionChange,
  topStore,
  topStoreCount,
}: StatsCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="Total Spent"
        value={formatCurrency(totalSpent)}
        change={totalSpentChange}
        changeLabel="vs last month"
        icon={<DollarSign className="w-6 h-6" />}
        iconBgClass="bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-950/20"
        iconColorClass="text-emerald-600 dark:text-emerald-400"
      />
      <StatCard
        title="Receipts"
        value={receiptCount}
        change={receiptCountChange}
        changeLabel="vs last month"
        icon={<Receipt className="w-6 h-6" />}
        iconBgClass="bg-gradient-to-br from-blue-100 to-blue-50 dark:from-blue-900/40 dark:to-blue-950/20"
        iconColorClass="text-blue-600 dark:text-blue-400"
      />
      <StatCard
        title="Avg Transaction"
        value={formatCurrency(avgTransaction)}
        change={avgTransactionChange}
        changeLabel="vs last month"
        icon={<TrendingUp className="w-6 h-6" />}
        iconBgClass="bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-900/40 dark:to-purple-950/20"
        iconColorClass="text-purple-600 dark:text-purple-400"
      />
      <StatCard
        title="Top Store"
        value={topStore || 'N/A'}
        change={undefined}
        icon={<Store className="w-6 h-6" />}
        iconBgClass="bg-gradient-to-br from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-950/20"
        iconColorClass="text-amber-600 dark:text-amber-400"
      />
    </div>
  )
}

export function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 animate-pulse"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="h-4 w-20 bg-stone-200 dark:bg-stone-800 rounded" />
              <div className="h-8 w-24 bg-stone-200 dark:bg-stone-800 rounded" />
              <div className="h-3 w-16 bg-stone-100 dark:bg-stone-800/50 rounded" />
            </div>
            <div className="w-12 h-12 bg-stone-200 dark:bg-stone-800 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  )
}
