'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Plus,
  ShoppingCart,
  MoreVertical,
  Check,
  Archive,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useHousehold } from '@/context/household-context'
import { SharedIndicator } from '@/components/ui/shared-indicator'

interface GroceryList {
  id: string
  name: string
  is_shared: boolean
  is_archived: boolean
  created_at: string
  item_count?: number
  checked_count?: number
}

export default function ListsPage() {
  const { activeHouseholdId, currentMode } = useHousehold()
  const [lists, setLists] = useState<GroceryList[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showArchived, setShowArchived] = useState(false)
  const [deleteListId, setDeleteListId] = useState<string | null>(null)

  useEffect(() => {
    fetchLists()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHouseholdId, currentMode])

  const fetchLists = async () => {
    setIsLoading(true)
    const supabase = createClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from('grocery_lists')
      .select(`
        *,
        grocery_list_items(id, is_checked)
      `)

    // Filter based on household mode
    if (currentMode === 'household' && activeHouseholdId) {
      // Household mode: show shared lists from the household
      query = query
        .eq('household_id', activeHouseholdId)
        .eq('is_shared', true)
    } else {
      // Personal mode: show user's individual lists (not shared or no household)
      query = query.or('is_shared.eq.false,household_id.is.null')
    }

    const { data, error } = await query.order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching lists:', error)
    } else {
      const listsWithCounts = data?.map((list: GroceryList & { grocery_list_items?: { id: string; is_checked: boolean }[] }) => ({
        ...list,
        item_count: list.grocery_list_items?.length || 0,
        checked_count: list.grocery_list_items?.filter((item) => item.is_checked).length || 0,
      })) || []
      setLists(listsWithCounts)
    }
    setIsLoading(false)
  }

  const archiveList = async (listId: string) => {
    const supabase = createClient()
    const list = lists.find((l) => l.id === listId)
    if (!list) return

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('grocery_lists')
      .update({ is_archived: !list.is_archived })
      .eq('id', listId)

    setLists(
      lists.map((l) =>
        l.id === listId ? { ...l, is_archived: !l.is_archived } : l
      )
    )
  }

  const deleteList = async (listId: string) => {
    const supabase = createClient()

    // Delete items first
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('grocery_list_items')
      .delete()
      .eq('list_id', listId)

    // Delete list
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('grocery_lists')
      .delete()
      .eq('id', listId)

    setLists(lists.filter((l) => l.id !== listId))
    setDeleteListId(null)
  }

  const activeLists = lists.filter((l) => !l.is_archived)
  const archivedLists = lists.filter((l) => l.is_archived)

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl text-stone-800 dark:text-stone-100">
            Grocery Lists
          </h1>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 mt-1">
            {activeLists.length} active list{activeLists.length !== 1 ? 's' : ''}
          </p>
        </div>

        <Link href="/lists/new">
          <Button className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-blue-500/25">
            <Plus className="w-4 h-4 mr-2" />
            New List
          </Button>
        </Link>
      </div>

      {/* Active Lists */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 animate-pulse"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-stone-200 dark:bg-stone-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 bg-stone-200 dark:bg-stone-800 rounded" />
                  <div className="h-3 w-24 bg-stone-100 dark:bg-stone-800/50 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : activeLists.length === 0 && archivedLists.length === 0 ? (
        // Empty state
        <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800">
          <CardContent className="p-8">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <ShoppingCart className="w-10 h-10 text-blue-600 dark:text-blue-400" />
              </div>

              <h2 className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100 mb-2">
                No Lists Yet
              </h2>
              <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400 max-w-sm mx-auto mb-6">
                Create your first grocery list and get AI-powered suggestions based on your shopping history.
              </p>

              <Link href="/lists/new">
                <Button className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-blue-500/25">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First List
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Active lists */}
          <div className="space-y-3">
            {activeLists.map((list) => (
              <ListCard
                key={list.id}
                list={list}
                onArchive={() => archiveList(list.id)}
                onDelete={() => setDeleteListId(list.id)}
                formatDate={formatDate}
              />
            ))}
          </div>

          {/* Archived section */}
          {archivedLists.length > 0 && (
            <div className="pt-4">
              <button
                onClick={() => setShowArchived(!showArchived)}
                className="flex items-center gap-2 text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 transition-colors"
              >
                <Archive className="w-4 h-4" />
                <span className="font-[family-name:var(--font-body)] text-sm">
                  {showArchived ? 'Hide' : 'Show'} archived ({archivedLists.length})
                </span>
              </button>

              {showArchived && (
                <div className="mt-3 space-y-3 opacity-60">
                  {archivedLists.map((list) => (
                    <ListCard
                      key={list.id}
                      list={list}
                      onArchive={() => archiveList(list.id)}
                      onDelete={() => setDeleteListId(list.id)}
                      formatDate={formatDate}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteListId} onOpenChange={() => setDeleteListId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-[family-name:var(--font-display)]">
              Delete List?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-[family-name:var(--font-body)]">
              This will permanently delete this list and all its items. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-[family-name:var(--font-body)]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteListId && deleteList(deleteListId)}
              className="bg-red-600 hover:bg-red-700 font-[family-name:var(--font-body)]"
            >
              Delete List
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function ListCard({
  list,
  onArchive,
  onDelete,
  formatDate,
}: {
  list: GroceryList
  onArchive: () => void
  onDelete: () => void
  formatDate: (date: string) => string
}) {
  const progress = list.item_count ? (list.checked_count || 0) / list.item_count : 0
  const isComplete = list.item_count ? list.checked_count === list.item_count : false

  return (
    <Link href={`/lists/${list.id}`}>
      <div className="group p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-lg hover:shadow-blue-500/5 transition-all cursor-pointer">
        <div className="flex items-center gap-4">
          {/* Icon with progress */}
          <div className="relative">
            <div
              className={cn(
                'w-12 h-12 rounded-xl flex items-center justify-center',
                isComplete
                  ? 'bg-emerald-100 dark:bg-emerald-900/30'
                  : 'bg-blue-100 dark:bg-blue-900/30'
              )}
            >
              {isComplete ? (
                <Check className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShoppingCart className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              )}
            </div>
            {/* Progress ring */}
            {!isComplete && list.item_count && list.item_count > 0 && (
              <svg
                className="absolute inset-0 w-12 h-12 -rotate-90"
                viewBox="0 0 48 48"
              >
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-blue-200 dark:text-blue-900/50"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray={`${progress * 125.6} 125.6`}
                  className="text-blue-500"
                />
              </svg>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-[family-name:var(--font-display)] text-base text-stone-800 dark:text-stone-100 truncate">
                {list.name}
              </h3>
              {list.is_shared && <SharedIndicator />}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                {list.checked_count || 0}/{list.item_count || 0} items
              </span>
              <span className="text-stone-300">•</span>
              <span className="font-[family-name:var(--font-body)] text-xs text-stone-400">
                {formatDate(list.created_at)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.preventDefault()}>
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.preventDefault(); onArchive(); }}>
                <Archive className="w-4 h-4 mr-2" />
                {list.is_archived ? 'Unarchive' : 'Archive'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                onClick={(e) => { e.preventDefault(); onDelete(); }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Link>
  )
}
