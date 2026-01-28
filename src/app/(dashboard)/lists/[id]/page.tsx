'use client'

import { useState, useEffect, use, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Plus,
  Check,
  Trash2,
  Sparkles,
  Loader2,
  Share2,
  GripVertical,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface GroceryItem {
  id: string
  name: string
  quantity: number | null
  is_checked: boolean
  is_ai_suggested: boolean
  position: number
}

interface GroceryList {
  id: string
  name: string
  is_shared: boolean
  is_archived: boolean
}

export default function ListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [list, setList] = useState<GroceryList | null>(null)
  const [items, setItems] = useState<GroceryItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [newItemName, setNewItemName] = useState('')
  const [isAddingItem, setIsAddingItem] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchList()
  }, [id])

  const fetchList = async () => {
    const supabase = createClient()

    // Fetch list
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: listData, error: listError } = await (supabase as any)
      .from('grocery_lists')
      .select('*')
      .eq('id', id)
      .single()

    if (listError) {
      console.error('Error fetching list:', listError)
      router.push('/lists')
      return
    }

    setList(listData)

    // Fetch items
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: itemsData } = await (supabase as any)
      .from('grocery_list_items')
      .select('*')
      .eq('list_id', id)
      .order('position', { ascending: true })

    setItems(itemsData || [])
    setIsLoading(false)
  }

  const addItem = async (name: string) => {
    if (!name.trim()) return
    setIsAddingItem(true)

    const supabase = createClient()
    const newPosition = items.length

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('grocery_list_items')
      .insert({
        list_id: id,
        name: name.trim(),
        quantity: 1,
        is_checked: false,
        is_ai_suggested: false,
        position: newPosition,
      })
      .select()
      .single()

    if (!error && data) {
      setItems([...items, data])
      setNewItemName('')
      // Remove from suggestions if it was there
      setSuggestions(suggestions.filter((s) => s.toLowerCase() !== name.toLowerCase()))
    }

    setIsAddingItem(false)
    inputRef.current?.focus()
  }

  const toggleItem = async (itemId: string) => {
    const item = items.find((i) => i.id === itemId)
    if (!item) return

    const supabase = createClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('grocery_list_items')
      .update({ is_checked: !item.is_checked })
      .eq('id', itemId)

    setItems(
      items.map((i) =>
        i.id === itemId ? { ...i, is_checked: !i.is_checked } : i
      )
    )
  }

  const deleteItem = async (itemId: string) => {
    const supabase = createClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('grocery_list_items')
      .delete()
      .eq('id', itemId)

    setItems(items.filter((i) => i.id !== itemId))
  }

  const fetchSuggestions = async () => {
    setIsLoadingSuggestions(true)

    try {
      const response = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentItems: items.map((i) => i.name),
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setSuggestions(data.suggestions || [])
      }
    } catch (err) {
      console.error('Error fetching suggestions:', err)
    }

    setIsLoadingSuggestions(false)
  }

  const addSuggestion = (name: string) => {
    addItem(name)
  }

  const uncheckedItems = items.filter((i) => !i.is_checked)
  const checkedItems = items.filter((i) => i.is_checked)

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-9 h-9 bg-stone-200 dark:bg-stone-800 rounded-lg animate-pulse" />
          <div className="h-6 w-40 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-14 bg-stone-100 dark:bg-stone-900 rounded-xl animate-pulse"
            />
          ))}
        </div>
      </div>
    )
  }

  if (!list) return null

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/lists">
          <Button
            variant="ghost"
            size="icon"
            className="w-9 h-9 text-stone-500 hover:text-stone-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl text-stone-800 dark:text-stone-100 truncate">
              {list.name}
            </h1>
            {list.is_shared && (
              <Share2 className="w-4 h-4 text-purple-500 flex-shrink-0" />
            )}
          </div>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
            {checkedItems.length}/{items.length} items checked
          </p>
        </div>
      </div>

      {/* Add item input */}
      <div className="mb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addItem(newItemName)
          }}
          className="flex gap-2"
        >
          <Input
            ref={inputRef}
            type="text"
            placeholder="Add an item..."
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="flex-1 h-12 font-[family-name:var(--font-body)]"
          />
          <Button
            type="submit"
            disabled={!newItemName.trim() || isAddingItem}
            className="h-12 px-4 bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isAddingItem ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Plus className="w-5 h-5" />
            )}
          </Button>
        </form>
      </div>

      {/* AI Suggestions */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-600 dark:text-stone-400">
              AI Suggestions
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchSuggestions}
            disabled={isLoadingSuggestions}
            className="text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30"
          >
            {isLoadingSuggestions ? (
              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            ) : (
              <Sparkles className="w-3 h-3 mr-1" />
            )}
            Get Suggestions
          </Button>
        </div>

        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => addSuggestion(suggestion)}
                className="px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-[family-name:var(--font-body)] text-sm hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors"
              >
                <Plus className="w-3 h-3 inline mr-1" />
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Items list */}
      <div className="space-y-2">
        {/* Unchecked items */}
        {uncheckedItems.map((item) => (
          <div
            key={item.id}
            className="group flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
          >
            <button
              onClick={() => toggleItem(item.id)}
              className="w-6 h-6 rounded-full border-2 border-stone-300 dark:border-stone-600 hover:border-blue-500 dark:hover:border-blue-400 transition-colors flex-shrink-0"
            />
            <span className="flex-1 font-[family-name:var(--font-body)] text-stone-800 dark:text-stone-100">
              {item.name}
            </span>
            {item.is_ai_suggested && (
              <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0" />
            )}
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 opacity-0 group-hover:opacity-100 text-stone-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
              onClick={() => deleteItem(item.id)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}

        {/* Checked items */}
        {checkedItems.length > 0 && (
          <div className="pt-4">
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 uppercase tracking-wider mb-2">
              Completed ({checkedItems.length})
            </p>
            <div className="space-y-2 opacity-60">
              {checkedItems.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-center gap-3 p-3 rounded-xl bg-stone-50 dark:bg-stone-900/50 border border-stone-100 dark:border-stone-800/30"
                >
                  <button
                    onClick={() => toggleItem(item.id)}
                    className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0"
                  >
                    <Check className="w-4 h-4 text-white" />
                  </button>
                  <span className="flex-1 font-[family-name:var(--font-body)] text-stone-500 line-through">
                    {item.name}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 opacity-0 group-hover:opacity-100 text-stone-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
                    onClick={() => deleteItem(item.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {items.length === 0 && (
          <div className="text-center py-12">
            <p className="font-[family-name:var(--font-body)] text-stone-400 mb-4">
              Your list is empty. Add some items to get started!
            </p>
            <Button
              variant="outline"
              onClick={fetchSuggestions}
              disabled={isLoadingSuggestions}
              className="text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-800 dark:hover:bg-amber-950/30"
            >
              {isLoadingSuggestions ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              Get AI Suggestions
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
