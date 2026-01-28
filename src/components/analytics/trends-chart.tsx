'use client'

import { useMemo } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { cn } from '@/lib/utils'

interface MonthlyData {
  month: string
  amount: number
  receiptCount: number
}

interface TrendsChartProps {
  data: MonthlyData[]
  className?: string
}

export function TrendsChart({ data, className }: TrendsChartProps) {
  const chartData = useMemo(() => {
    return data.map((item) => ({
      ...item,
      // Format month for display (e.g., "2024-01" -> "Jan")
      monthLabel: formatMonthLabel(item.month),
    }))
  }, [data])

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
    label,
  }: {
    active?: boolean
    payload?: Array<{ value: number; dataKey: string }>
    label?: string
  }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-stone-900 shadow-lg rounded-xl p-3 border border-stone-200 dark:border-stone-700">
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mb-1">
            {label}
          </p>
          <p className="font-[family-name:var(--font-display)] text-lg text-emerald-600 dark:text-emerald-400">
            {formatCurrency(payload[0].value)}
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
          Spending Trends
        </h3>
        <div className="h-64 flex items-center justify-center">
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-400">
            No trend data available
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
        Spending Trends
      </h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e7e5e4"
              className="dark:stroke-stone-800"
            />
            <XAxis
              dataKey="monthLabel"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 12,
                fill: '#78716c',
              }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 12,
                fill: '#78716c',
              }}
              tickFormatter={(value) => `$${value}`}
              dx={-10}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="#22c55e"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorAmount)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function formatMonthLabel(monthStr: string): string {
  try {
    const [year, month] = monthStr.split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1)
    return date.toLocaleDateString('en-US', { month: 'short' })
  } catch {
    return monthStr
  }
}

export function TrendsChartSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 animate-pulse',
        className
      )}
    >
      <div className="h-5 w-36 bg-stone-200 dark:bg-stone-800 rounded mb-4" />
      <div className="h-64 flex items-end gap-2 px-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 bg-stone-200 dark:bg-stone-800 rounded-t"
            style={{ height: `${30 + Math.random() * 60}%` }}
          />
        ))}
      </div>
    </div>
  )
}
