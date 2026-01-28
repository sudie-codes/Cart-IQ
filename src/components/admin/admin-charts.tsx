'use client'

import { Store, TrendingUp, Calendar } from 'lucide-react'
import type { AdminMetrics } from './mission-control'

interface AdminChartsProps {
  metrics: AdminMetrics
}

export function AdminCharts({ metrics }: AdminChartsProps) {
  const { topStores } = metrics.financial
  const maxCount = Math.max(...topStores.map(s => s.count), 1)

  const formatCurrency = (amount: number) => {
    if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}K`
    return `$${amount.toFixed(0)}`
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Top Stores */}
      <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50">
        <div className="flex items-center gap-2 mb-4">
          <Store className="w-5 h-5 text-amber-400" />
          <h3 className="font-[family-name:var(--font-display)] text-lg text-white">
            Top Stores
          </h3>
        </div>
        {topStores.length === 0 ? (
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
            No store data yet
          </p>
        ) : (
          <div className="space-y-3">
            {topStores.slice(0, 6).map((store, idx) => (
              <div key={store.store} className="flex items-center gap-3">
                <span className="font-[family-name:var(--font-body)] text-xs text-stone-500 w-4">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-[family-name:var(--font-body)] text-sm text-stone-200 truncate">
                      {store.store}
                    </span>
                    <span className="font-[family-name:var(--font-body)] text-xs text-stone-400 ml-2 flex-shrink-0">
                      {store.count} visits
                    </span>
                  </div>
                  <div className="h-2 bg-stone-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all"
                      style={{ width: `${(store.count / maxCount) * 100}%` }}
                    />
                  </div>
                  <span className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                    {formatCurrency(store.total)} total
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity Summary */}
      <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <h3 className="font-[family-name:var(--font-display)] text-lg text-white">
            Activity Summary
          </h3>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 rounded-lg bg-stone-700/30">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Calendar className="w-3 h-3 text-stone-400" />
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                Today
              </span>
            </div>
            <p className="font-[family-name:var(--font-display)] text-2xl text-white">
              {metrics.usage.receiptsToday}
            </p>
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">
              receipts
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-stone-700/30">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Calendar className="w-3 h-3 text-stone-400" />
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                This Week
              </span>
            </div>
            <p className="font-[family-name:var(--font-display)] text-2xl text-white">
              {metrics.usage.receiptsWeek}
            </p>
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">
              receipts
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-stone-700/30">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Calendar className="w-3 h-3 text-stone-400" />
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                This Month
              </span>
            </div>
            <p className="font-[family-name:var(--font-display)] text-2xl text-white">
              {metrics.usage.receiptsMonth}
            </p>
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">
              receipts
            </p>
          </div>
        </div>

        {/* Quick stats */}
        <div className="mt-4 pt-4 border-t border-stone-700/50">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                New Users (30d)
              </p>
              <p className="font-[family-name:var(--font-display)] text-xl text-white">
                {metrics.adoption.newUsers30d}
              </p>
            </div>
            <div>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                Largest Receipt
              </p>
              <p className="font-[family-name:var(--font-display)] text-xl text-white">
                {formatCurrency(metrics.financial.largestReceipt)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function AdminChartsSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50 animate-pulse">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-5 h-5 bg-stone-700 rounded" />
          <div className="h-5 w-24 bg-stone-700 rounded" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-4 h-4 bg-stone-700 rounded" />
              <div className="flex-1">
                <div className="h-4 w-full bg-stone-700 rounded mb-1" />
                <div className="h-2 bg-stone-700 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50 animate-pulse">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-5 h-5 bg-stone-700 rounded" />
          <div className="h-5 w-32 bg-stone-700 rounded" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="text-center p-3 rounded-lg bg-stone-700/30">
              <div className="h-3 w-12 bg-stone-700 rounded mx-auto mb-2" />
              <div className="h-8 w-8 bg-stone-700 rounded mx-auto mb-1" />
              <div className="h-2 w-10 bg-stone-700 rounded mx-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
