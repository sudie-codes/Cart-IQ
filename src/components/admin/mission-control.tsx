'use client'

import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Gauge } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminStats, AdminStatsSkeleton } from './admin-stats'
import { AdminCharts, AdminChartsSkeleton } from './admin-charts'
import { AdminPipeline } from './admin-pipeline'
import { AdminSystemHealth } from './admin-system-health'
import { TechHealth } from './tech-health'

export interface AdminMetrics {
  adoption: {
    totalUsers: number
    newUsers7d: number
    newUsers30d: number
    totalHouseholds: number
    avgHouseholdSize: number
    usersWithReceipts: number
    usersWithReceiptsPercent: number
  }
  usage: {
    totalReceipts: number
    receiptsToday: number
    receiptsWeek: number
    receiptsMonth: number
    avgReceiptsPerUser: number
    totalItems: number
    uniqueStores: number
    uniqueItems: number
    totalGroceryLists: number
  }
  financial: {
    totalSpendingTracked: number
    avgReceiptTotal: number
    largestReceipt: number
    topStores: { store: string; count: number; total: number }[]
  }
  performance: {
    successRate: number
    avgConfidenceScore: number
    failedParses: number
  }
  pipeline: {
    statusBreakdown: { pending: number; processing: number; completed: number; failed: number }
    queueDepth: number
    avgProcessingTimeMs: number
    p50ProcessingTimeMs: number
    p95ProcessingTimeMs: number
    p99ProcessingTimeMs: number
    confidenceDistribution: { high: number; medium: number; low: number }
    avgItemsPerReceipt: number
    maxItemsPerReceipt: number
  }
  scale: {
    dau: number
    wau: number
    mau: number
    stickiness: number
    receiptGrowthRate: number
    userGrowthRate: number
    totalDeals: number
    activeDeals: number
    totalDataPoints: number
  }
  systemHealth: {
    errorRate24h: number
    failedRecent24h: number
    totalRecent24h: number
    apiResponseTimeMs: number
  }
}

export function MissionControl() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchMetrics = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const response = await fetch('/api/admin/metrics')

      if (!response.ok) {
        if (response.status === 403) {
          setError('Admin access required')
          return
        }
        throw new Error('Failed to fetch metrics')
      }

      const data = await response.json()
      setMetrics(data.data)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load metrics')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMetrics()
  }, [fetchMetrics])

  if (error) {
    return null // Don't show anything if not admin
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-gradient-to-br from-stone-900 to-stone-800 dark:from-stone-950 dark:to-stone-900 rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-700/50">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/25">
              <Gauge className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl text-white">
                Mission Control
              </h2>
              <p className="font-[family-name:var(--font-body)] text-sm text-stone-400">
                Admin metrics dashboard
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMetrics}
              disabled={isLoading}
              className="bg-stone-800 border-stone-700 text-stone-200 hover:bg-stone-700 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Content */}
        {isLoading && !metrics ? (
          <div className="space-y-6">
            <AdminStatsSkeleton />
            <AdminChartsSkeleton />
          </div>
        ) : metrics ? (
          <div className="space-y-6">
            <AdminStats metrics={metrics} />
            <AdminCharts metrics={metrics} />
            <AdminPipeline metrics={metrics} />
            <AdminSystemHealth metrics={metrics} />
            <TechHealth />
          </div>
        ) : null}
      </div>
    </section>
  )
}
