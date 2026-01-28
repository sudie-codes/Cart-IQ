'use client'

import { Shield, AlertTriangle, Zap, Server, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AdminMetrics } from './mission-control'

interface AdminSystemHealthProps {
  metrics: AdminMetrics
}

export function AdminSystemHealth({ metrics }: AdminSystemHealthProps) {
  const { systemHealth, performance, pipeline } = metrics

  // Overall health score (0-100)
  const healthFactors: number[] = []

  // Factor 1: Error rate (24h) - lower is better
  const errorScore = Math.max(0, 100 - systemHealth.errorRate24h * 10)
  healthFactors.push(errorScore)

  // Factor 2: AI success rate
  healthFactors.push(performance.successRate)

  // Factor 3: Queue depth - 0 is ideal, penalize heavily above 10
  const queueScore = pipeline.queueDepth === 0 ? 100 : Math.max(0, 100 - pipeline.queueDepth * 5)
  healthFactors.push(queueScore)

  // Factor 4: Confidence score
  healthFactors.push(performance.avgConfidenceScore * 100)

  const overallHealth = healthFactors.length > 0
    ? Math.round(healthFactors.reduce((a, b) => a + b, 0) / healthFactors.length)
    : 100

  const getHealthColor = (score: number) => {
    if (score >= 90) return 'text-emerald-400'
    if (score >= 70) return 'text-amber-400'
    return 'text-red-400'
  }

  const getHealthBg = (score: number) => {
    if (score >= 90) return 'bg-emerald-500/20 border-emerald-500/30'
    if (score >= 70) return 'bg-amber-500/20 border-amber-500/30'
    return 'bg-red-500/20 border-red-500/30'
  }

  const getHealthLabel = (score: number) => {
    if (score >= 90) return 'Healthy'
    if (score >= 70) return 'Degraded'
    return 'Critical'
  }

  const getHealthIcon = (score: number) => {
    if (score >= 90) return <CheckCircle2 className="w-5 h-5 text-emerald-400" />
    if (score >= 70) return <AlertTriangle className="w-5 h-5 text-amber-400" />
    return <AlertTriangle className="w-5 h-5 text-red-400" />
  }

  return (
    <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-cyan-400" />
          <h3 className="font-[family-name:var(--font-display)] text-lg text-white">
            System Health
          </h3>
        </div>
        <div className={cn('flex items-center gap-2 px-3 py-1.5 rounded-full border', getHealthBg(overallHealth))}>
          {getHealthIcon(overallHealth)}
          <span className={cn('font-[family-name:var(--font-display)] text-sm', getHealthColor(overallHealth))}>
            {overallHealth}% {getHealthLabel(overallHealth)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Error Rate */}
        <div className="p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className={cn('w-4 h-4', systemHealth.errorRate24h > 5 ? 'text-red-400' : systemHealth.errorRate24h > 0 ? 'text-amber-400' : 'text-emerald-400')} />
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">
              Error Rate (24h)
            </p>
          </div>
          <p className={cn(
            'font-[family-name:var(--font-display)] text-xl',
            systemHealth.errorRate24h > 5 ? 'text-red-400' : systemHealth.errorRate24h > 0 ? 'text-amber-400' : 'text-emerald-400'
          )}>
            {systemHealth.errorRate24h}%
          </p>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-1">
            {systemHealth.failedRecent24h} of {systemHealth.totalRecent24h} receipts
          </p>
        </div>

        {/* API Response Time */}
        <div className="p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
          <div className="flex items-center gap-2 mb-2">
            <Zap className={cn('w-4 h-4', systemHealth.apiResponseTimeMs > 5000 ? 'text-red-400' : systemHealth.apiResponseTimeMs > 2000 ? 'text-amber-400' : 'text-emerald-400')} />
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">
              API Latency
            </p>
          </div>
          <p className={cn(
            'font-[family-name:var(--font-display)] text-xl',
            systemHealth.apiResponseTimeMs > 5000 ? 'text-red-400' : systemHealth.apiResponseTimeMs > 2000 ? 'text-amber-400' : 'text-emerald-400'
          )}>
            {systemHealth.apiResponseTimeMs >= 1000
              ? `${(systemHealth.apiResponseTimeMs / 1000).toFixed(1)}s`
              : `${systemHealth.apiResponseTimeMs}ms`}
          </p>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-1">
            Metrics endpoint
          </p>
        </div>

        {/* Queue Status */}
        <div className="p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
          <div className="flex items-center gap-2 mb-2">
            <Server className={cn('w-4 h-4', pipeline.queueDepth > 10 ? 'text-red-400' : pipeline.queueDepth > 0 ? 'text-amber-400' : 'text-emerald-400')} />
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">
              Queue Depth
            </p>
          </div>
          <p className={cn(
            'font-[family-name:var(--font-display)] text-xl',
            pipeline.queueDepth > 10 ? 'text-red-400' : pipeline.queueDepth > 0 ? 'text-amber-400' : 'text-emerald-400'
          )}>
            {pipeline.queueDepth}
          </p>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-1">
            {pipeline.statusBreakdown.pending} pending + {pipeline.statusBreakdown.processing} processing
          </p>
        </div>

        {/* AI Confidence */}
        <div className="p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className={cn('w-4 h-4', performance.avgConfidenceScore >= 0.8 ? 'text-emerald-400' : performance.avgConfidenceScore >= 0.5 ? 'text-amber-400' : 'text-red-400')} />
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">
              Avg Confidence
            </p>
          </div>
          <p className={cn(
            'font-[family-name:var(--font-display)] text-xl',
            performance.avgConfidenceScore >= 0.8 ? 'text-emerald-400' : performance.avgConfidenceScore >= 0.5 ? 'text-amber-400' : 'text-red-400'
          )}>
            {(performance.avgConfidenceScore * 100).toFixed(0)}%
          </p>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-1">
            OCR + AI parse quality
          </p>
        </div>
      </div>
    </div>
  )
}
