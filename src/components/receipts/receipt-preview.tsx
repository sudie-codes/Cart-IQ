'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Store,
  Calendar,
  Receipt,
  Plus,
  Trash2,
  AlertCircle,
  Check,
  Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ParsedReceipt, ParsedReceiptItem } from '@/lib/gemini/client'

const categories = [
  { value: 'produce', label: 'Produce', color: '#84cc16' },
  { value: 'dairy', label: 'Dairy', color: '#fbbf24' },
  { value: 'meat-seafood', label: 'Meat & Seafood', color: '#ef4444' },
  { value: 'bakery', label: 'Bakery', color: '#f97316' },
  { value: 'frozen', label: 'Frozen', color: '#06b6d4' },
  { value: 'beverages', label: 'Beverages', color: '#8b5cf6' },
  { value: 'snacks', label: 'Snacks', color: '#ec4899' },
  { value: 'household', label: 'Household', color: '#64748b' },
  { value: 'personal-care', label: 'Personal Care', color: '#a855f7' },
  { value: 'groceries', label: 'Groceries', color: '#22c55e' },
  { value: 'other', label: 'Other', color: '#9ca3af' },
]

interface ReceiptPreviewProps {
  data: ParsedReceipt
  onSave: (data: ParsedReceipt) => Promise<void>
  onCancel: () => void
  cancelLabel?: string
}

export function ReceiptPreview({ data, onSave, onCancel, cancelLabel }: ReceiptPreviewProps) {
  const [receipt, setReceipt] = useState<ParsedReceipt>(data)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updateStore = (field: keyof ParsedReceipt['store'], value: string) => {
    setReceipt((prev) => ({
      ...prev,
      store: { ...prev.store, [field]: value || null },
    }))
  }

  const updateItem = (index: number, updates: Partial<ParsedReceiptItem>) => {
    setReceipt((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, ...updates } : item
      ),
    }))
  }

  const removeItem = (index: number) => {
    setReceipt((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }))
  }

  const addItem = () => {
    setReceipt((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          name: '',
          quantity: 1,
          unit: null,
          unitPrice: null,
          totalPrice: 0,
          category: 'other',
          isTaxable: null,
          isDiscounted: false,
          originalPrice: null,
          discountAmount: null,
        },
      ],
    }))
  }

  const calculateTotal = () => {
    // totalPrice already represents the line total - don't multiply by quantity
    return receipt.items.reduce((sum, item) => sum + (item.totalPrice || 0), 0)
  }

  // Helper to get line item total (totalPrice IS the total, no multiplication needed)
  const getLineItemTotal = (item: ParsedReceiptItem) => {
    return item.totalPrice || 0
  }

  const handleSave = async () => {
    setIsSaving(true)
    setError(null)

    try {
      // Recalculate total from items
      const updatedReceipt = {
        ...receipt,
        total: calculateTotal(),
      }
      await onSave(updatedReceipt)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save receipt')
    } finally {
      setIsSaving(false)
    }
  }

  const confidenceColor =
    receipt.confidence >= 0.8
      ? 'text-emerald-600 dark:text-emerald-400'
      : receipt.confidence >= 0.5
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400'

  return (
    <div className="space-y-6">
      {/* Confidence indicator */}
      <div className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-900 rounded-xl">
        <div className="flex items-center gap-2">
          <AlertCircle className={cn('w-4 h-4', confidenceColor)} />
          <span className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400">
            AI Confidence
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-24 h-2 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                receipt.confidence >= 0.8
                  ? 'bg-emerald-500'
                  : receipt.confidence >= 0.5
                    ? 'bg-amber-500'
                    : 'bg-red-500'
              )}
              style={{ width: `${receipt.confidence * 100}%` }}
            />
          </div>
          <span className={cn('font-[family-name:var(--font-body)] text-sm font-medium', confidenceColor)}>
            {Math.round(receipt.confidence * 100)}%
          </span>
        </div>
      </div>

      {/* Receipt card styled like paper */}
      <div className="relative bg-white dark:bg-stone-900 rounded-t-xl shadow-xl overflow-hidden">
        {/* Paper texture */}
        <div
          className="absolute inset-0 opacity-[0.02] dark:opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Receipt header */}
        <div className="relative p-5 border-b border-dashed border-stone-200 dark:border-stone-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <Store className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <Input
              value={receipt.store.name || ''}
              onChange={(e) => updateStore('name', e.target.value)}
              placeholder="Store name"
              className="flex-1 h-10 font-[family-name:var(--font-display)] text-lg border-0 bg-transparent p-0 focus-visible:ring-0 placeholder:text-stone-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-stone-400" />
              <Input
                type="date"
                value={receipt.date || ''}
                onChange={(e) =>
                  setReceipt((prev) => ({ ...prev, date: e.target.value || null }))
                }
                className="h-8 text-sm font-[family-name:var(--font-body)] border-0 bg-stone-50 dark:bg-stone-800 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-stone-400" />
              <Input
                value={receipt.receiptNumber || ''}
                onChange={(e) =>
                  setReceipt((prev) => ({ ...prev, receiptNumber: e.target.value || null }))
                }
                placeholder="Receipt #"
                className="h-8 text-sm font-[family-name:var(--font-body)] border-0 bg-stone-50 dark:bg-stone-800 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Items list */}
        <div className="relative p-5 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-[family-name:var(--font-body)] text-xs font-medium text-stone-400 uppercase tracking-wider">
              Items ({receipt.items.length})
            </h4>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs font-[family-name:var(--font-body)] text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
              onClick={addItem}
            >
              <Plus className="w-3 h-3 mr-1" />
              Add Item
            </Button>
          </div>

          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {receipt.items.map((item, index) => (
              <div
                key={index}
                className="group flex items-start gap-2 p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors"
              >
                {/* Category indicator */}
                <div
                  className="w-1.5 h-full min-h-[40px] rounded-full flex-shrink-0"
                  style={{
                    backgroundColor:
                      categories.find((c) => c.value === item.category)?.color || '#9ca3af',
                  }}
                />

                <div className="flex-1 min-w-0 space-y-1.5">
                  {/* Item name with discount badge */}
                  <div className="flex items-center gap-2">
                    <Input
                      value={item.name}
                      onChange={(e) => updateItem(index, { name: e.target.value })}
                      placeholder="Item name"
                      className="h-8 text-sm font-[family-name:var(--font-body)] font-medium border-0 bg-transparent p-0 focus-visible:ring-0 flex-1"
                    />
                    {item.isDiscounted && (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 rounded">
                        Sale
                      </span>
                    )}
                  </div>

                  {/* Item details row */}
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, { quantity: parseFloat(e.target.value) || 1 })
                      }
                      className="w-14 h-7 text-xs font-[family-name:var(--font-body)] text-center border-0 bg-stone-100 dark:bg-stone-800 rounded"
                      min="0"
                      step="0.1"
                    />

                    <Select
                      value={item.category}
                      onValueChange={(value) => updateItem(index, { category: value })}
                    >
                      <SelectTrigger className="h-7 text-xs font-[family-name:var(--font-body)] border-0 bg-stone-100 dark:bg-stone-800 rounded w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            <span className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: cat.color }}
                              />
                              {cat.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Price - with discount breakdown for discounted items */}
                <div className="flex flex-col items-end gap-0.5">
                  {item.isDiscounted && item.originalPrice ? (
                    <>
                      {/* Original price × quantity - struck through */}
                      <div className="flex items-center gap-1 text-stone-400">
                        <span className="text-xs line-through">
                          ${(item.originalPrice * (item.quantity || 1)).toFixed(2)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-[10px]">
                            ({item.quantity} × ${item.originalPrice.toFixed(2)})
                          </span>
                        )}
                      </div>
                      {/* Discount amount × quantity - in red */}
                      {item.discountAmount && (
                        <div className="flex items-center gap-1 text-red-500 dark:text-red-400">
                          <span className="text-xs font-medium">
                            -${(item.discountAmount * (item.quantity || 1)).toFixed(2)}
                          </span>
                        </div>
                      )}
                      {/* Final price × quantity - in green */}
                      <div className="flex items-center gap-1">
                        <span className="text-emerald-600 dark:text-emerald-400 text-sm font-medium">
                          ${getLineItemTotal(item).toFixed(2)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-end gap-0.5">
                      {/* Show unit price input */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-stone-400 text-sm">$</span>
                        <Input
                          type="number"
                          value={item.totalPrice || ''}
                          onChange={(e) =>
                            updateItem(index, { totalPrice: parseFloat(e.target.value) || 0 })
                          }
                          className="w-20 h-8 text-sm font-[family-name:var(--font-body)] font-medium text-right border-0 bg-transparent p-0 focus-visible:ring-0"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                        />
                      </div>
                      {/* Show calculated total if quantity > 1 */}
                      {item.quantity > 1 && (
                        <span className="text-xs text-stone-500">
                          = ${getLineItemTotal(item).toFixed(2)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Delete button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-7 h-7 opacity-0 group-hover:opacity-100 text-stone-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
                  onClick={() => removeItem(index)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}

            {receipt.items.length === 0 && (
              <div className="text-center py-8">
                <p className="font-[family-name:var(--font-body)] text-sm text-stone-400">
                  No items found. Add items manually.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Totals section */}
        <div className="relative p-5 border-t border-dashed border-stone-200 dark:border-stone-700 space-y-2">
          <div className="flex justify-between items-center text-sm font-[family-name:var(--font-body)]">
            <span className="text-stone-500">Subtotal</span>
            <span className="text-stone-700 dark:text-stone-300">
              ${calculateTotal().toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm font-[family-name:var(--font-body)]">
            <span className="text-stone-500">Tax</span>
            <div className="flex items-center gap-1">
              <span className="text-stone-400">$</span>
              <Input
                type="number"
                value={receipt.tax ?? ''}
                onChange={(e) =>
                  setReceipt((prev) => ({
                    ...prev,
                    tax: e.target.value ? parseFloat(e.target.value) : null,
                  }))
                }
                className="w-16 h-6 text-sm text-right border-0 bg-transparent p-0 focus-visible:ring-0"
                min="0"
                step="0.01"
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-stone-200 dark:border-stone-700">
            <span className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
              Total
            </span>
            <span className="font-[family-name:var(--font-display)] text-2xl text-emerald-600 dark:text-emerald-400">
              ${(calculateTotal() + (receipt.tax || 0)).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Torn edge effect at bottom */}
        <div className="h-4 bg-white dark:bg-stone-900 relative overflow-hidden">
          <svg
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 right-0 w-full h-4"
          >
            <path
              d="M0,0 L5,10 L10,0 L15,10 L20,0 L25,10 L30,0 L35,10 L40,0 L45,10 L50,0 L55,10 L60,0 L65,10 L70,0 L75,10 L80,0 L85,10 L90,0 L95,10 L100,0"
              fill="currentColor"
              className="text-white dark:text-stone-900"
            />
          </svg>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl">
          <p className="font-[family-name:var(--font-body)] text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1 h-11 font-[family-name:var(--font-body)]"
          onClick={onCancel}
          disabled={isSaving}
        >
          {cancelLabel || 'Start Over'}
        </Button>
        <Button
          className="flex-1 h-11 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-emerald-500/25"
          onClick={handleSave}
          disabled={isSaving || receipt.items.length === 0}
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              Save Receipt
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
