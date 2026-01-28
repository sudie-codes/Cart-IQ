'use client'

import { useState, useEffect } from 'react'
import { FlaskConical, CheckCircle2, XCircle, AlertCircle, RefreshCw, Terminal } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CoverageData {
  coverage: {
    lines: number
    statements: number
    functions: number
    branches: number
  }
  counts: {
    totalFiles: number
    coveredLines: number
    totalLines: number
    coveredFunctions: number
    totalFunctions: number
  }
  categories: {
    components: number
    lib: number
    api: number
    other: number
  }
  lastUpdated: string | null
  message?: string
}

export function TechHealth() {
  const [data, setData] = useState<CoverageData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCoverage = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/admin/coverage')
      if (!response.ok) {
        throw new Error('Failed to fetch coverage')
      }
      const result = await response.json()
      setData(result.data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchCoverage()
  }, [])

  const getCoverageColor = (pct: number) => {
    if (pct >= 80) return 'text-emerald-400'
    if (pct >= 60) return 'text-amber-400'
    return 'text-red-400'
  }

  const getCoverageIcon = (pct: number) => {
    if (pct >= 80) return <CheckCircle2 className="w-4 h-4 text-emerald-400" />
    if (pct >= 60) return <AlertCircle className="w-4 h-4 text-amber-400" />
    return <XCircle className="w-4 h-4 text-red-400" />
  }

  return (
    <div className="p-5 rounded-xl bg-stone-800/50 border border-stone-700/50">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-purple-400" />
          <h3 className="font-[family-name:var(--font-display)] text-lg text-white">
            Technical Health
          </h3>
        </div>
        <button
          onClick={fetchCoverage}
          disabled={isLoading}
          className="p-1.5 rounded-lg hover:bg-stone-700/50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={cn('w-4 h-4 text-stone-400', isLoading && 'animate-spin')} />
        </button>
      </div>

      {isLoading && !data ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-red-500/10 border border-red-500/30">
          <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <p className="font-[family-name:var(--font-body)] text-sm text-red-300">{error}</p>
        </div>
      ) : data?.message ? (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-stone-700/30 border border-stone-600/30">
          <Terminal className="w-5 h-5 text-stone-400 flex-shrink-0" />
          <div>
            <p className="font-[family-name:var(--font-body)] text-sm text-stone-300">
              Coverage data not available
            </p>
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-1">
              Run{' '}
              <code className="px-1.5 py-0.5 bg-stone-700 rounded text-xs font-mono text-amber-400">
                npm run test:coverage
              </code>{' '}
              to generate coverage report
            </p>
          </div>
        </div>
      ) : data ? (
        <>
          {/* Main coverage metrics */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                {getCoverageIcon(data.coverage.lines)}
                <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">Lines</p>
              </div>
              <p className={cn('font-[family-name:var(--font-display)] text-lg', getCoverageColor(data.coverage.lines))}>
                {data.coverage.lines.toFixed(1)}%
              </p>
            </div>
            <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                {getCoverageIcon(data.coverage.statements)}
                <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">Statements</p>
              </div>
              <p className={cn('font-[family-name:var(--font-display)] text-lg', getCoverageColor(data.coverage.statements))}>
                {data.coverage.statements.toFixed(1)}%
              </p>
            </div>
            <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                {getCoverageIcon(data.coverage.functions)}
                <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">Functions</p>
              </div>
              <p className={cn('font-[family-name:var(--font-display)] text-lg', getCoverageColor(data.coverage.functions))}>
                {data.coverage.functions.toFixed(1)}%
              </p>
            </div>
            <div className="text-center p-3 rounded-lg bg-stone-700/30 border border-stone-600/30">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                {getCoverageIcon(data.coverage.branches)}
                <p className="font-[family-name:var(--font-body)] text-xs text-stone-400">Branches</p>
              </div>
              <p className={cn('font-[family-name:var(--font-display)] text-lg', getCoverageColor(data.coverage.branches))}>
                {data.coverage.branches.toFixed(1)}%
              </p>
            </div>
          </div>

          {/* Coverage breakdown */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 rounded-lg bg-stone-700/20 border border-stone-600/30">
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mb-2">Lines Covered</p>
              <p className="font-[family-name:var(--font-display)] text-sm text-stone-200">
                <span className="text-emerald-400">{data.counts.coveredLines.toLocaleString()}</span>
                <span className="text-stone-500"> / {data.counts.totalLines.toLocaleString()}</span>
              </p>
            </div>
            <div className="p-3 rounded-lg bg-stone-700/20 border border-stone-600/30">
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mb-2">Functions Covered</p>
              <p className="font-[family-name:var(--font-display)] text-sm text-stone-200">
                <span className="text-emerald-400">{data.counts.coveredFunctions.toLocaleString()}</span>
                <span className="text-stone-500"> / {data.counts.totalFunctions.toLocaleString()}</span>
              </p>
            </div>
          </div>

          {/* File categories */}
          <div className="p-3 rounded-lg bg-stone-700/20 border border-stone-600/30">
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mb-2">
              Files Covered ({data.counts.totalFiles} total)
            </p>
            <div className="flex gap-3">
              {Object.entries(data.categories).map(([category, count]) => (
                <div key={category} className="flex items-center gap-1.5">
                  <div className={cn(
                    'w-2 h-2 rounded-full',
                    category === 'components' && 'bg-blue-400',
                    category === 'lib' && 'bg-purple-400',
                    category === 'api' && 'bg-emerald-400',
                    category === 'other' && 'bg-stone-400'
                  )} />
                  <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                    {category}: {count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Last updated */}
          {data.lastUpdated && (
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-600 mt-3 text-right">
              Last updated: {new Date(data.lastUpdated).toLocaleString()}
            </p>
          )}
        </>
      ) : null}
    </div>
  )
}
