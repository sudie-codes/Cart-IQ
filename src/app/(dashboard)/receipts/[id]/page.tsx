'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Store,
  Calendar,
  Receipt,
  CreditCard,
  Edit2,
  Trash2,
  Save,
  X,
  Plus,
  ChevronDown,
  AlertCircle,
  Loader2,
  MoreVertical,
  Image as ImageIcon,
  ZoomIn,
  ExternalLink,
} from 'lucide-react'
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { getReceiptImageUrl } from '@/lib/supabase/storage'
import type { Database } from '@/types/database'

type ReceiptRow = Database['public']['Tables']['receipts']['Row']
type ReceiptUpdate = Database['public']['Tables']['receipts']['Update']
type ReceiptItemRow = Database['public']['Tables']['receipt_items']['Row']

interface ReceiptWithItems extends ReceiptRow {
  receipt_items: ReceiptItemRow[]
}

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

export default function ReceiptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [receipt, setReceipt] = useState<ReceiptWithItems | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Edit state
  const [editedReceipt, setEditedReceipt] = useState<ReceiptWithItems | null>(null)

  // Image modal state
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isImageLoading, setIsImageLoading] = useState(false)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)

  useEffect(() => {
    const fetchReceipt = async () => {
      const supabase = createClient()

      const { data, error } = await supabase
        .from('receipts')
        .select(`
          *,
          receipt_items (*)
        `)
        .eq('id', id)
        .single()

      if (error) {
        console.error('Error fetching receipt:', error)
        setError('Receipt not found')
      } else {
        setReceipt(data as ReceiptWithItems)
        setEditedReceipt(data as ReceiptWithItems)
      }
      setIsLoading(false)
    }

    fetchReceipt()
  }, [id])

  // Fetch signed image URL when receipt has a storage path
  useEffect(() => {
    const fetchImageUrl = async () => {
      if (receipt?.image_storage_path) {
        setIsImageLoading(true)
        try {
          const url = await getReceiptImageUrl(receipt.image_storage_path)
          setImageUrl(url)
        } catch (err) {
          console.error('Error fetching image URL:', err)
        } finally {
          setIsImageLoading(false)
        }
      }
    }

    fetchImageUrl()
  }, [receipt?.image_storage_path])

  const handleSave = async () => {
    if (!editedReceipt) return
    setIsSaving(true)
    setError(null)

    try {
      const supabase = createClient()

      // Update receipt
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: receiptError } = await (supabase as any)
        .from('receipts')
        .update({
          store_name: editedReceipt.store_name,
          store_address: editedReceipt.store_address,
          store_phone: editedReceipt.store_phone,
          receipt_date: editedReceipt.receipt_date,
          receipt_number: editedReceipt.receipt_number,
          subtotal: editedReceipt.subtotal,
          tax: editedReceipt.tax,
          total: editedReceipt.total,
          payment_method: editedReceipt.payment_method,
        })
        .eq('id', id)

      if (receiptError) throw receiptError

      // Update items - delete all and re-insert
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: deleteError } = await (supabase as any)
        .from('receipt_items')
        .delete()
        .eq('receipt_id', id)

      if (deleteError) throw deleteError

      if (editedReceipt.receipt_items.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error: insertError } = await (supabase as any)
          .from('receipt_items')
          .insert(
            editedReceipt.receipt_items.map((item) => ({
              receipt_id: id,
              name: item.name,
              quantity: item.quantity,
              unit: item.unit,
              unit_price: item.unit_price,
              total_price: item.total_price,
              category_id: item.category_id,
              is_taxable: item.is_taxable,
              is_discounted: item.is_discounted,
              original_price: item.original_price,
            }))
          )

        if (insertError) throw insertError
      }

      setReceipt(editedReceipt)
      setIsEditing(false)
    } catch (err) {
      console.error('Error saving receipt:', err)
      setError('Failed to save changes')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)

    try {
      const supabase = createClient()

      // Delete items first (due to foreign key)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('receipt_items').delete().eq('receipt_id', id)

      // Delete receipt
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any).from('receipts').delete().eq('id', id)

      if (error) throw error

      router.push('/receipts')
    } catch (err) {
      console.error('Error deleting receipt:', err)
      setError('Failed to delete receipt')
      setIsDeleting(false)
    }
  }

  const handleCancel = () => {
    setEditedReceipt(receipt)
    setIsEditing(false)
    setError(null)
  }

  const updateItem = (index: number, updates: Partial<ReceiptItemRow>) => {
    if (!editedReceipt) return
    setEditedReceipt({
      ...editedReceipt,
      receipt_items: editedReceipt.receipt_items.map((item, i) =>
        i === index ? { ...item, ...updates } : item
      ),
    })
  }

  const removeItem = (index: number) => {
    if (!editedReceipt) return
    setEditedReceipt({
      ...editedReceipt,
      receipt_items: editedReceipt.receipt_items.filter((_, i) => i !== index),
    })
  }

  const addItem = () => {
    if (!editedReceipt) return
    setEditedReceipt({
      ...editedReceipt,
      receipt_items: [
        ...editedReceipt.receipt_items,
        {
          id: crypto.randomUUID(),
          receipt_id: id,
          name: '',
          description: null,
          quantity: 1,
          unit: null,
          unit_price: null,
          total_price: 0,
          category_id: 'other',
          is_taxable: null,
          is_discounted: false,
          original_price: null,
          line_number: null,
          created_at: new Date().toISOString(),
        },
      ],
    })
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Unknown date'
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '$0.00'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  const calculateSubtotal = () => {
    if (!editedReceipt) return 0
    return editedReceipt.receipt_items.reduce(
      (sum, item) => sum + (item.total_price || 0),
      0
    )
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto">
        {/* Header skeleton */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-9 h-9 rounded-lg bg-stone-200 dark:bg-stone-800 animate-pulse" />
          <div className="space-y-2 flex-1">
            <div className="h-6 w-40 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
            <div className="h-4 w-24 bg-stone-100 dark:bg-stone-800/50 rounded animate-pulse" />
          </div>
        </div>

        {/* Content skeleton */}
        <div className="space-y-4">
          <div className="h-32 bg-stone-100 dark:bg-stone-900 rounded-2xl animate-pulse" />
          <div className="h-64 bg-stone-100 dark:bg-stone-900 rounded-2xl animate-pulse" />
        </div>
      </div>
    )
  }

  if (error && !receipt) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div className="w-20 h-20 mx-auto rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
          <AlertCircle className="w-10 h-10 text-red-500" />
        </div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-stone-800 dark:text-stone-100 mb-2">
          Receipt Not Found
        </h2>
        <p className="font-[family-name:var(--font-body)] text-stone-500 mb-6">
          This receipt may have been deleted or doesn't exist.
        </p>
        <Link href="/receipts">
          <Button className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)]">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Receipts
          </Button>
        </Link>
      </div>
    )
  }

  const displayReceipt = isEditing ? editedReceipt : receipt
  if (!displayReceipt) return null

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Link href="/receipts">
            <Button
              variant="ghost"
              size="icon"
              className="w-9 h-9 text-stone-500 hover:text-stone-700"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            {isEditing ? (
              <Input
                value={displayReceipt.store_name || ''}
                onChange={(e) =>
                  setEditedReceipt({
                    ...displayReceipt,
                    store_name: e.target.value,
                  })
                }
                className="h-9 font-[family-name:var(--font-display)] text-xl border-0 bg-transparent p-0 focus-visible:ring-0"
                placeholder="Store name"
              />
            ) : (
              <h1 className="font-[family-name:var(--font-display)] text-2xl text-stone-800 dark:text-stone-100">
                {displayReceipt.store_name || 'Unknown Store'}
              </h1>
            )}
            <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
              {formatDate(displayReceipt.receipt_date)}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancel}
                disabled={isSaving}
                className="font-[family-name:var(--font-body)]"
              >
                <X className="w-4 h-4 mr-1" />
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-[family-name:var(--font-body)]"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-1" />
                )}
                Save
              </Button>
            </>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="w-9 h-9">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsEditing(true)}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit Receipt
                </DropdownMenuItem>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <DropdownMenuItem
                      onSelect={(e) => e.preventDefault()}
                      className="text-red-600 focus:text-red-600"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Receipt
                    </DropdownMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-[family-name:var(--font-display)]">
                        Delete Receipt?
                      </AlertDialogTitle>
                      <AlertDialogDescription className="font-[family-name:var(--font-body)]">
                        This will permanently delete this receipt and all its items.
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="font-[family-name:var(--font-body)]">
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="bg-red-600 hover:bg-red-700 font-[family-name:var(--font-body)]"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4 mr-2" />
                        )}
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
          <p className="font-[family-name:var(--font-body)] text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      {/* Receipt card */}
      <div className="relative bg-white dark:bg-stone-900 rounded-t-2xl shadow-xl overflow-hidden">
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-950/20 flex items-center justify-center">
              <Store className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex-1">
              <h2 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
                {displayReceipt.store_name || 'Unknown Store'}
              </h2>
              {displayReceipt.store_address && (
                <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 truncate">
                  {displayReceipt.store_address}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-stone-400" />
              {isEditing ? (
                <Input
                  type="date"
                  value={displayReceipt.receipt_date || ''}
                  onChange={(e) =>
                    setEditedReceipt({
                      ...displayReceipt,
                      receipt_date: e.target.value || null,
                    })
                  }
                  className="h-8 text-sm font-[family-name:var(--font-body)] border-0 bg-stone-50 dark:bg-stone-800 rounded-lg"
                />
              ) : (
                <span className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400">
                  {displayReceipt.receipt_date
                    ? new Date(displayReceipt.receipt_date).toLocaleDateString()
                    : 'No date'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-stone-400" />
              {isEditing ? (
                <Input
                  value={displayReceipt.receipt_number || ''}
                  onChange={(e) =>
                    setEditedReceipt({
                      ...displayReceipt,
                      receipt_number: e.target.value || null,
                    })
                  }
                  placeholder="Receipt #"
                  className="h-8 text-sm font-[family-name:var(--font-body)] border-0 bg-stone-50 dark:bg-stone-800 rounded-lg"
                />
              ) : (
                <span className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400">
                  {displayReceipt.receipt_number
                    ? `#${displayReceipt.receipt_number}`
                    : 'No receipt #'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Items list */}
        <div className="relative p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-[family-name:var(--font-body)] text-xs font-medium text-stone-400 uppercase tracking-wider">
              Items ({displayReceipt.receipt_items.length})
            </h3>
            {isEditing && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs font-[family-name:var(--font-body)] text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                onClick={addItem}
              >
                <Plus className="w-3 h-3 mr-1" />
                Add Item
              </Button>
            )}
          </div>

          <div className="space-y-2">
            {displayReceipt.receipt_items.length === 0 ? (
              <p className="font-[family-name:var(--font-body)] text-sm text-stone-400 text-center py-8">
                No items
              </p>
            ) : (
              displayReceipt.receipt_items.map((item, index) => (
                <div
                  key={item.id}
                  className={cn(
                    'group flex items-start gap-2 p-2 rounded-lg transition-colors',
                    isEditing && 'hover:bg-stone-50 dark:hover:bg-stone-800/50'
                  )}
                >
                  {/* Category indicator */}
                  <div
                    className="w-1.5 h-full min-h-[40px] rounded-full flex-shrink-0"
                    style={{
                      backgroundColor:
                        categories.find((c) => c.value === item.category_id)
                          ?.color || '#9ca3af',
                    }}
                  />

                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="space-y-1.5">
                        <Input
                          value={item.name || ''}
                          onChange={(e) =>
                            updateItem(index, { name: e.target.value })
                          }
                          placeholder="Item name"
                          className="h-8 text-sm font-[family-name:var(--font-body)] font-medium border-0 bg-transparent p-0 focus-visible:ring-0"
                        />
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            value={item.quantity || 1}
                            onChange={(e) =>
                              updateItem(index, {
                                quantity: parseFloat(e.target.value) || 1,
                              })
                            }
                            className="w-14 h-7 text-xs font-[family-name:var(--font-body)] text-center border-0 bg-stone-100 dark:bg-stone-800 rounded"
                            min="0"
                            step="0.1"
                          />
                          <Select
                            value={item.category_id || 'other'}
                            onValueChange={(value) =>
                              updateItem(index, { category_id: value })
                            }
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
                    ) : (
                      <>
                        <p className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-800 dark:text-stone-100">
                          {item.name || 'Unnamed item'}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                            Qty: {item.quantity || 1}
                          </span>
                          <span className="text-stone-300">•</span>
                          <span
                            className="font-[family-name:var(--font-body)] text-xs px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: `${
                                categories.find(
                                  (c) => c.value === item.category_id
                                )?.color || '#9ca3af'
                              }20`,
                              color:
                                categories.find(
                                  (c) => c.value === item.category_id
                                )?.color || '#9ca3af',
                            }}
                          >
                            {categories.find(
                              (c) => c.value === item.category_id
                            )?.label || 'Other'}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Price */}
                  <div className="flex items-center gap-1.5">
                    {isEditing ? (
                      <>
                        <span className="text-stone-400 text-sm">$</span>
                        <Input
                          type="number"
                          value={item.total_price || ''}
                          onChange={(e) =>
                            updateItem(index, {
                              total_price: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-20 h-8 text-sm font-[family-name:var(--font-body)] font-medium text-right border-0 bg-transparent p-0 focus-visible:ring-0"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                        />
                      </>
                    ) : (
                      <span className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-800 dark:text-stone-100">
                        {formatCurrency(item.total_price)}
                      </span>
                    )}
                  </div>

                  {/* Delete button */}
                  {isEditing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-7 h-7 opacity-0 group-hover:opacity-100 text-stone-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
                      onClick={() => removeItem(index)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Totals section */}
        <div className="relative p-5 border-t border-dashed border-stone-200 dark:border-stone-700 space-y-2">
          <div className="flex justify-between items-center text-sm font-[family-name:var(--font-body)]">
            <span className="text-stone-500">Subtotal</span>
            <span className="text-stone-700 dark:text-stone-300">
              {formatCurrency(
                isEditing ? calculateSubtotal() : displayReceipt.subtotal
              )}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm font-[family-name:var(--font-body)]">
            <span className="text-stone-500">Tax</span>
            {isEditing ? (
              <div className="flex items-center gap-1">
                <span className="text-stone-400">$</span>
                <Input
                  type="number"
                  value={displayReceipt.tax ?? ''}
                  onChange={(e) =>
                    setEditedReceipt({
                      ...displayReceipt,
                      tax: e.target.value ? parseFloat(e.target.value) : null,
                    })
                  }
                  className="w-16 h-6 text-sm text-right border-0 bg-transparent p-0 focus-visible:ring-0"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </div>
            ) : (
              <span className="text-stone-700 dark:text-stone-300">
                {formatCurrency(displayReceipt.tax)}
              </span>
            )}
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-stone-200 dark:border-stone-700">
            <span className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
              Total
            </span>
            <span className="font-[family-name:var(--font-display)] text-2xl text-emerald-600 dark:text-emerald-400">
              {formatCurrency(
                isEditing
                  ? calculateSubtotal() + (displayReceipt.tax || 0)
                  : displayReceipt.total
              )}
            </span>
          </div>

          {/* Payment method */}
          {displayReceipt.payment_method && (
            <div className="flex items-center justify-center gap-2 pt-3 mt-3 border-t border-stone-200 dark:border-stone-700">
              <CreditCard className="w-4 h-4 text-stone-400" />
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                Paid with {displayReceipt.payment_method}
              </span>
            </div>
          )}
        </div>

        {/* Torn edge effect */}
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

      {/* Confidence score if available */}
      {displayReceipt.confidence_score !== null && (
        <div className="mt-4 p-3 bg-stone-50 dark:bg-stone-900 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle
              className={cn(
                'w-4 h-4',
                displayReceipt.confidence_score >= 0.8
                  ? 'text-emerald-500'
                  : displayReceipt.confidence_score >= 0.5
                  ? 'text-amber-500'
                  : 'text-red-500'
              )}
            />
            <span className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400">
              AI Confidence
            </span>
          </div>
          <span
            className={cn(
              'font-[family-name:var(--font-body)] text-sm font-medium',
              displayReceipt.confidence_score >= 0.8
                ? 'text-emerald-600'
                : displayReceipt.confidence_score >= 0.5
                ? 'text-amber-600'
                : 'text-red-600'
            )}
          >
            {Math.round((displayReceipt.confidence_score || 0) * 100)}%
          </span>
        </div>
      )}

      {/* Original receipt image */}
      {(displayReceipt.image_storage_path || displayReceipt.image_url) && (
        <div className="mt-4 p-4 bg-stone-50 dark:bg-stone-900 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-stone-500" />
              <span className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-600 dark:text-stone-400">
                Original Receipt
              </span>
            </div>
            {imageUrl && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs font-[family-name:var(--font-body)] text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                onClick={() => setIsImageModalOpen(true)}
              >
                <ZoomIn className="w-3.5 h-3.5 mr-1" />
                View Full Size
              </Button>
            )}
          </div>

          {isImageLoading ? (
            <div className="aspect-[3/4] max-h-[200px] rounded-lg bg-stone-200 dark:bg-stone-800 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-stone-400 animate-spin" />
            </div>
          ) : imageUrl ? (
            <button
              onClick={() => setIsImageModalOpen(true)}
              className="relative w-full aspect-[3/4] max-h-[200px] rounded-lg overflow-hidden bg-stone-200 dark:bg-stone-800 group cursor-pointer"
            >
              <img
                src={imageUrl}
                alt="Original receipt"
                className="w-full h-full object-contain"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 dark:bg-stone-900/90 px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg">
                  <ZoomIn className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                  <span className="font-[family-name:var(--font-body)] text-sm text-stone-700 dark:text-stone-300">
                    View
                  </span>
                </div>
              </div>
            </button>
          ) : (
            <div className="aspect-[3/4] max-h-[200px] rounded-lg bg-stone-200 dark:bg-stone-800 flex flex-col items-center justify-center gap-2">
              <ImageIcon className="w-8 h-8 text-stone-400" />
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                Image unavailable
              </span>
            </div>
          )}
        </div>
      )}

      {/* Image modal */}
      {isImageModalOpen && imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsImageModalOpen(false)}
        >
          <div className="relative max-w-4xl w-full max-h-[90vh] flex flex-col">
            {/* Close button */}
            <div className="flex justify-end mb-2">
              <Button
                variant="ghost"
                size="icon"
                className="w-10 h-10 bg-white/10 hover:bg-white/20 text-white"
                onClick={() => setIsImageModalOpen(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Image */}
            <div
              className="flex-1 overflow-auto rounded-xl bg-white dark:bg-stone-900"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={imageUrl}
                alt="Original receipt - full size"
                className="w-full h-auto"
              />
            </div>

            {/* Open in new tab */}
            <div className="flex justify-center mt-3">
              <a
                href={imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-[family-name:var(--font-body)] text-white/80 hover:text-white transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <ExternalLink className="w-4 h-4" />
                Open in new tab
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
