'use client'

import { User, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ExpenseBreakdownProps {
  personalTotal: number
  sharedTotal: number
}

export function ExpenseBreakdown({ personalTotal, sharedTotal }: ExpenseBreakdownProps) {
  const total = personalTotal + sharedTotal
  const personalPercent = total > 0 ? (personalTotal / total) * 100 : 50
  const sharedPercent = total > 0 ? (sharedTotal / total) * 100 : 50

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
          Expense Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress bar */}
        <div className="h-4 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-blue-400 to-blue-500 transition-all duration-500"
            style={{ width: `${personalPercent}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-purple-400 to-purple-500 transition-all duration-500"
            style={{ width: `${sharedPercent}%` }}
          />
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">Personal</p>
              <p className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
                {formatCurrency(personalTotal)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500">Shared</p>
              <p className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
                {formatCurrency(sharedTotal)}
              </p>
            </div>
          </div>
        </div>

        {/* Total */}
        <div className="pt-3 border-t border-stone-200/60 dark:border-stone-800 flex justify-between items-center">
          <span className="font-[family-name:var(--font-body)] text-sm text-stone-500">Total</span>
          <span className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100">
            {formatCurrency(total)}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

export function ExpenseBreakdownSkeleton() {
  return (
    <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800 shadow-sm">
      <CardHeader className="pb-2">
        <div className="h-5 w-40 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-4 rounded-full bg-stone-200 dark:bg-stone-800 animate-pulse" />
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-200 dark:bg-stone-800 animate-pulse" />
            <div className="space-y-2">
              <div className="h-3 w-16 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
              <div className="h-5 w-20 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-200 dark:bg-stone-800 animate-pulse" />
            <div className="space-y-2">
              <div className="h-3 w-16 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
              <div className="h-5 w-20 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
