'use client'

import { GitBranch, Clock, Target, Package } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AdminMetrics } from './mission-control'

interface AdminPipelineProps {
  metrics: AdminMetrics
}

export function AdminPipeline({ metrics }: AdminPipelineProps) {
  const { pipeline } = metrics
  const totalByStatus = pipeline.statusBreakdown.pending + pipeline.statusBreakdown.processing + pipeline.statusBreakdown.completed + pipeline.statusBreakdown.failed
  const confidenceTotal = pipeline.confidenceDistribution.high + pipeline.confidenceDistribution.medium + pipeline.confidenceDistribution.low

  const formatMs = (ms: number) => {
    if (ms >= 60000) return `${(ms / 60000).toFixed(1)}m`
    if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`
    return `${ms}ms`
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500'
      case 'processing': return 'bg-blue-500'
      case 'pending': return 'bg-amber-500'
      case 'failed': return 'bg-red-500'
      default: return 'bg-stone-500'
    }
  }

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-emerald-400'
      case 'processing': return 'text-blue-400'
      case 'pending': return 'text-amber-400'
      case 'failed': return 'text-red-400'
      default: return 'text-stone-400'
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Receipt Pipeline Status */}
      <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50">
        <div className="flex items-center gap-2 mb-4">
          <GitBranch className="w-5 h-5 text-blue-400" />
          <h3 className="font-[family-name:var(--font-display)] text-lg text-white">
            Receipt Pipeline
          </h3>
          {pipeline.queueDepth > 0 && (
            <span className="ml-auto px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-[family-name:var(--font-body)]">
              {pipeline.queueDepth} in queue
            </span>
          )}
        </div>

        {/* Status breakdown bar */}
        {totalByStatus > 0 && (
          <div className="mb-4">
            <div className="h-3 rounded-full overflow-hidden flex bg-stone-700">
              {(['completed', 'processing', 'pending', 'failed'] as const).map(status => {
                const count = pipeline.statusBreakdown[status]
                const pct = (count / totalByStatus) * 100
                if (pct === 0) return null
                return (
                  <div
                    key={status}
                    className={cn('h-full transition-all', getStatusColor(status))}
                    style={{ width: `${pct}%` }}
                  />
                )
              })}
            </div>
          </div>
        )}

        {/* Status counts */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {(['completed', 'processing', 'pending', 'failed'] as const).map(status => (
            <div key={status} className="text-center p-2 rounded-lg bg-stone-700/30">
              <p className={cn('font-[family-name:var(--font-display)] text-lg', getStatusTextColor(status))}>
                {pipeline.statusBreakdown[status].toLocaleString()}
              </p>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 capitalize">
                {status}
              </p>
            </div>
          ))}
        </div>

        {/* Items per receipt */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-stone-700/20 border border-stone-600/30">
          <Package className="w-4 h-4 text-purple-400" />
          <div className="flex-1">
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">Items per Receipt</p>
            <p className="font-[family-name:var(--font-display)] text-sm text-white">
              {pipeline.avgItemsPerReceipt} avg
              <span className="text-stone-500 text-xs ml-2">
                (max {pipeline.maxItemsPerReceipt})
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Latency & Confidence */}
      <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-cyan-400" />
          <h3 className="font-[family-name:var(--font-display)] text-lg text-white">
            Processing Latency
          </h3>
        </div>

        {/* Latency percentiles */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 mb-1">Avg</p>
            <p className="font-[family-name:var(--font-display)] text-lg text-white">
              {formatMs(pipeline.avgProcessingTimeMs)}
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 mb-1">p50</p>
            <p className="font-[family-name:var(--font-display)] text-lg text-white">
              {formatMs(pipeline.p50ProcessingTimeMs)}
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 mb-1">p95</p>
            <p className={cn(
              'font-[family-name:var(--font-display)] text-lg',
              pipeline.p95ProcessingTimeMs > 10000 ? 'text-amber-400' : 'text-white'
            )}>
              {formatMs(pipeline.p95ProcessingTimeMs)}
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 mb-1">p99</p>
            <p className={cn(
              'font-[family-name:var(--font-display)] text-lg',
              pipeline.p99ProcessingTimeMs > 30000 ? 'text-red-400' : pipeline.p99ProcessingTimeMs > 10000 ? 'text-amber-400' : 'text-white'
            )}>
              {formatMs(pipeline.p99ProcessingTimeMs)}
            </p>
          </div>
        </div>

        {/* Confidence Distribution */}
        <div className="flex items-center gap-2 mb-3">
          <Target className="w-4 h-4 text-emerald-400" />
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-300">
            Confidence Distribution
          </p>
        </div>

        {confidenceTotal > 0 ? (
          <>
            <div className="h-2.5 rounded-full overflow-hidden flex bg-stone-700 mb-2">
              {pipeline.confidenceDistribution.high > 0 && (
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${(pipeline.confidenceDistribution.high / confidenceTotal) * 100}%` }}
                />
              )}
              {pipeline.confidenceDistribution.medium > 0 && (
                <div
                  className="h-full bg-amber-500"
                  style={{ width: `${(pipeline.confidenceDistribution.medium / confidenceTotal) * 100}%` }}
                />
              )}
              {pipeline.confidenceDistribution.low > 0 && (
                <div
                  className="h-full bg-red-500"
                  style={{ width: `${(pipeline.confidenceDistribution.low / confidenceTotal) * 100}%` }}
                />
              )}
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                  High: {pipeline.confidenceDistribution.high}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                  Medium: {pipeline.confidenceDistribution.medium}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                  Low: {pipeline.confidenceDistribution.low}
                </span>
              </div>
            </div>
          </>
        ) : (
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
            No confidence data yet
          </p>
        )}
      </div>
    </div>
  )
}
