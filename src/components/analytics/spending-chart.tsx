'use client'

import { useMemo } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'
import { cn } from '@/lib/utils'

const CATEGORY_COLORS: Record<string, string> = {
  produce: '#84cc16',
  dairy: '#fbbf24',
  'meat-seafood': '#ef4444',
  bakery: '#f97316',
  frozen: '#06b6d4',
  beverages: '#8b5cf6',
  snacks: '#ec4899',
  household: '#64748b',
  'personal-care': '#a855f7',
  groceries: '#22c55e',
  other: '#9ca3af',
}

const CATEGORY_LABELS: Record<string, string> = {
  produce: 'Produce',
  dairy: 'Dairy',
  'meat-seafood': 'Meat & Seafood',
  bakery: 'Bakery',
  frozen: 'Frozen',
  beverages: 'Beverages',
  snacks: 'Snacks',
  household: 'Household',
  'personal-care': 'Personal Care',
  groceries: 'Groceries',
  other: 'Other',
}

interface CategoryData {
  category: string
  amount: number
  percentage?: number
}

interface SpendingChartProps {
  data: CategoryData[]
  className?: string
}

export function SpendingChart({ data, className }: SpendingChartProps) {
  const chartData = useMemo(() => {
    const total = data.reduce((sum, item) => sum + item.amount, 0)
    return data
      .map((item) => ({
        name: CATEGORY_LABELS[item.category] || item.category,
        value: item.amount,
        percentage: total > 0 ? (item.amount / total) * 100 : 0,
        color: CATEGORY_COLORS[item.category] || '#9ca3af',
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)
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
  }: {
    active?: boolean
    payload?: Array<{ payload: { name: string; value: number; percentage: number; color: string } }>
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-white dark:bg-stone-900 shadow-lg rounded-xl p-3 border border-stone-200 dark:border-stone-700">
          <div className="flex items-center gap-2 mb-1">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: data.color }}
            />
            <span className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-800 dark:text-stone-100">
              {data.name}
            </span>
          </div>
          <p className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
            {formatCurrency(data.value)}
          </p>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">
            {data.percentage.toFixed(1)}% of total
          </p>
        </div>
      )
    }
    return null
  }

  const CustomLegend = ({
    payload,
  }: {
    payload?: Array<{ value: string; color: string }>
  }) => {
    if (!payload) return null
    return (
      <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center mt-4">
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="font-[family-name:var(--font-body)] text-xs text-stone-600 dark:text-stone-400">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    )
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
          Spending by Category
        </h3>
        <div className="h-64 flex items-center justify-center">
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-400">
            No spending data available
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
        Spending by Category
      </h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={2}
              dataKey="value"
              stroke="none"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend content={<CustomLegend />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function SpendingChartSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 animate-pulse',
        className
      )}
    >
      <div className="h-5 w-40 bg-stone-200 dark:bg-stone-800 rounded mb-4" />
      <div className="h-64 flex items-center justify-center">
        <div className="w-44 h-44 rounded-full bg-stone-200 dark:bg-stone-800" />
      </div>
      <div className="flex justify-center gap-4 mt-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-3 w-16 bg-stone-100 dark:bg-stone-800/50 rounded" />
        ))}
      </div>
    </div>
  )
}
