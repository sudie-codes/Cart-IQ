'use client'

import { useState } from 'react'
import { Calendar, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export type DateRange = 'week' | 'month' | '3months' | '6months' | 'year' | 'all'

interface DateRangePickerProps {
  value: DateRange
  onChange: (value: DateRange) => void
  className?: string
}

const DATE_RANGES: { value: DateRange; label: string }[] = [
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'Last 30 days' },
  { value: '3months', label: 'Last 3 months' },
  { value: '6months', label: 'Last 6 months' },
  { value: 'year', label: 'Last year' },
  { value: 'all', label: 'All time' },
]

export function DateRangePicker({
  value,
  onChange,
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false)
  const selectedRange = DATE_RANGES.find((r) => r.value === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'h-10 px-4 font-[family-name:var(--font-body)] text-sm border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800',
            className
          )}
        >
          <Calendar className="w-4 h-4 mr-2 text-stone-500" />
          {selectedRange?.label || 'Select range'}
          <ChevronDown className="w-4 h-4 ml-2 text-stone-400" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-1" align="end">
        <div className="space-y-0.5">
          {DATE_RANGES.map((range) => (
            <button
              key={range.value}
              onClick={() => {
                onChange(range.value)
                setOpen(false)
              }}
              className={cn(
                'w-full px-3 py-2 text-left text-sm rounded-lg transition-colors font-[family-name:var(--font-body)]',
                value === range.value
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function getDateRangeFilter(range: DateRange): { startDate?: string; endDate?: string } {
  const now = new Date()
  const endDate = now.toISOString().split('T')[0]

  let startDate: string | undefined

  switch (range) {
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
      break
    case 'month':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
      break
    case '3months':
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
      break
    case '6months':
      startDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
      break
    case 'year':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
      break
    case 'all':
    default:
      return {}
  }

  return { startDate, endDate }
}
