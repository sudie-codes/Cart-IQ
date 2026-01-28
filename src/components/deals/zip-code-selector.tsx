'use client'

import { useState, useRef } from 'react'
import { MapPin, ChevronDown, Check, Loader2 } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type { DiscoveredPostalCode } from '@/lib/deals/types'

interface ZipCodeSelectorProps {
  activePostalCode: string
  discoveredPostalCodes: DiscoveredPostalCode[]
  onPostalCodeChange: (postalCode: string) => void
}

function formatDate(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function ZipCodeSelector({
  activePostalCode,
  discoveredPostalCodes,
  onPostalCodeChange,
}: ZipCodeSelectorProps) {
  const [open, setOpen] = useState(false)
  const [customZip, setCustomZip] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Sort discovered codes: most receipts first
  const sortedCodes = [...discoveredPostalCodes].sort(
    (a, b) => b.receiptCount - a.receiptCount
  )

  const handleSelect = async (postalCode: string) => {
    if (postalCode === activePostalCode) return

    setIsUpdating(true)
    setError(null)

    try {
      const response = await fetch('/api/user/postal-code', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postalCode }),
      })

      if (!response.ok) {
        throw new Error('Failed to update')
      }

      onPostalCodeChange(postalCode)
      setOpen(false)
      setCustomZip('')
    } catch {
      setError('Failed to update zip code')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleCustomSubmit = () => {
    if (!/^\d{5}$/.test(customZip)) {
      setError('Enter a valid 5-digit zip code')
      return
    }
    handleSelect(customZip)
  }

  // Don't render if no postal code data at all
  if (!activePostalCode && discoveredPostalCodes.length === 0) return null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all',
            'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
            'border border-emerald-200/60 dark:border-emerald-800/60',
            'hover:bg-emerald-100 dark:hover:bg-emerald-950/60 hover:border-emerald-300 dark:hover:border-emerald-700',
            'font-[family-name:var(--font-body)] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40'
          )}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span className="font-medium">{activePostalCode}</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="p-3 pb-2">
          <h4 className="font-[family-name:var(--font-body)] font-medium text-sm text-stone-800 dark:text-stone-100">
            Your Shopping Areas
          </h4>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-0.5">
            Deals are shown for your selected area
          </p>
        </div>

        {/* Discovered zip codes */}
        {sortedCodes.length > 0 && (
          <div className="px-1.5 pb-1.5">
            {sortedCodes.map((code) => {
              const isActive = code.postalCode === activePostalCode
              return (
                <button
                  key={code.postalCode}
                  onClick={() => handleSelect(code.postalCode)}
                  disabled={isUpdating}
                  className={cn(
                    'w-full text-left px-3 py-2.5 rounded-lg transition-all',
                    'font-[family-name:var(--font-body)]',
                    isActive
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-emerald-200 dark:ring-emerald-800'
                      : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        'w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0',
                        isActive
                          ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-600 dark:bg-emerald-400'
                          : 'border-stone-300 dark:border-stone-600'
                      )}
                    >
                      {isActive && (
                        <Check className="w-2.5 h-2.5 text-white dark:text-stone-900" />
                      )}
                    </div>
                    <span className="font-medium text-sm text-stone-800 dark:text-stone-100">
                      {code.postalCode}
                    </span>
                    {isActive && isUpdating && (
                      <Loader2 className="w-3 h-3 animate-spin text-emerald-600 ml-auto" />
                    )}
                  </div>
                  {code.stores.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5 ml-6">
                      {code.stores.map((store) => (
                        <Badge
                          key={store}
                          variant="secondary"
                          className="text-[10px] px-1.5 py-0 h-4 font-[family-name:var(--font-body)]"
                        >
                          {store}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-stone-400 dark:text-stone-500 mt-1 ml-6">
                    {code.receiptCount} receipt{code.receiptCount !== 1 ? 's' : ''}
                    {' · '}
                    Last visit {formatDate(code.lastSeenAt)}
                  </p>
                </button>
              )
            })}
          </div>
        )}

        <Separator />

        {/* Manual zip code entry */}
        <div className="p-3">
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mb-2">
            Enter a different zip code
          </p>
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder="00000"
              value={customZip}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 5)
                setCustomZip(val)
                setError(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCustomSubmit()
              }}
              className="h-8 text-sm font-[family-name:var(--font-body)] font-mono tracking-wider"
              maxLength={5}
            />
            <Button
              size="sm"
              onClick={handleCustomSubmit}
              disabled={customZip.length !== 5 || isUpdating}
              className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {isUpdating ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                'Apply'
              )}
            </Button>
          </div>
          {error && (
            <p className="font-[family-name:var(--font-body)] text-xs text-red-500 mt-1.5">
              {error}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
