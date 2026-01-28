'use client'

import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { cn } from '@/lib/utils'

interface StoreData {
  storeName: string
  visitCount: number
  totalSpent: number
}

interface StoreFrequencyProps {
  data: StoreData[]
  className?: string
  maxStores?: number
}

const COLORS = [
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  '#f59e0b',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#64748b',
]

export function StoreFrequency({
  data,
  className,
  maxStores = 6,
}: StoreFrequencyProps) {
  const chartData = useMemo(() => {
    return data
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, maxStores)
      .map((item, index) => ({
        ...item,
        // Truncate long store names
        displayName:
          item.storeName.length > 12
            ? item.storeName.slice(0, 12) + '...'
            : item.storeName,
        color: COLORS[index % COLORS.length],
      }))
  }, [data, maxStores])

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const CustomTooltip = ({
    active,
    payload,
  }: {
    active?: boolean
    payload?: Array<{
      payload: { storeName: string; totalSpent: number; visitCount: number; color: string }
    }>
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-white dark:bg-stone-900 shadow-lg rounded-xl p-3 border border-stone-200 dark:border-stone-700">
          <p className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-800 dark:text-stone-100 mb-1">
            {data.storeName}
          </p>
          <p className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
            {formatCurrency(data.totalSpent)}
          </p>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">
            {data.visitCount} {data.visitCount === 1 ? 'visit' : 'visits'}
          </p>
        </div>
      )
    }
    return null
  }

  if (chartData.length === 0) {
    return (
      <div
        className={cn(
          'p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50',
          className
        )}
      >
        <h3 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100 mb-4">
          Top Stores
        </h3>
        <div className="h-64 flex items-center justify-center">
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-400">
            No store data available
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50',
        className
      )}
    >
      <h3 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100 mb-4">
        Top Stores
      </h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
          >
            <XAxis
              type="number"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 12,
                fill: '#78716c',
              }}
              tickFormatter={(value) => `$${value}`}
            />
            <YAxis
              type="category"
              dataKey="displayName"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 12,
                fill: '#78716c',
              }}
              width={80}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <Bar dataKey="totalSpent" radius={[0, 4, 4, 0]} barSize={24}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function StoreFrequencySkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 animate-pulse',
        className
      )}
    >
      <div className="h-5 w-28 bg-stone-200 dark:bg-stone-800 rounded mb-4" />
      <div className="h-64 space-y-3 py-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-20 h-4 bg-stone-100 dark:bg-stone-800/50 rounded" />
            <div
              className="h-6 bg-stone-200 dark:bg-stone-800 rounded"
              style={{ width: `${70 - i * 10}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
