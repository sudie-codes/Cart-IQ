'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ShoppingCart, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { createClient } from '@/lib/supabase/client'

export default function NewListPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [isShared, setIsShared] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setIsCreating(true)
    setError(null)

    try {
      const supabase = createClient()

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('Not authenticated')
      }

      // Get user's household if sharing
      let householdId = null
      if (isShared) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: membership } = await (supabase as any)
          .from('household_members')
          .select('household_id')
          .eq('user_id', user.id)
          .single()

        if (!membership?.household_id) {
          throw new Error('You need to be in a household to create shared lists')
        }
        householdId = membership.household_id
      }

      // Create list
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: list, error: createError } = await (supabase as any)
        .from('grocery_lists')
        .insert({
          name: name.trim(),
          user_id: user.id,
          household_id: householdId,
          is_shared: isShared,
          is_archived: false,
        })
        .select()
        .single()

      if (createError) throw createError

      // Redirect to the new list
      router.push(`/lists/${list.id}`)
    } catch (err) {
      console.error('Error creating list:', err)
      setError(err instanceof Error ? err.message : 'Failed to create list')
      setIsCreating(false)
    }
  }

  return (
    <div className="max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/lists">
          <Button
            variant="ghost"
            size="icon"
            className="w-9 h-9 text-stone-500 hover:text-stone-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl text-stone-800 dark:text-stone-100">
            New List
          </h1>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
            Create a grocery list
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800 shadow-sm space-y-6">
          {/* Icon */}
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-blue-100 to-blue-50 dark:from-blue-900/40 dark:to-blue-950/20 rounded-2xl flex items-center justify-center">
            <ShoppingCart className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>

          {/* Name input */}
          <div className="space-y-2">
            <Label
              htmlFor="name"
              className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400"
            >
              List Name
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="e.g., Weekly Groceries"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-12 font-[family-name:var(--font-body)]"
              autoFocus
            />
          </div>

          {/* Share toggle */}
          <div className="flex items-center justify-between p-4 bg-stone-50 dark:bg-stone-800/50 rounded-xl">
            <div>
              <p className="font-[family-name:var(--font-body)] font-medium text-stone-800 dark:text-stone-100">
                Share with household
              </p>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-0.5">
                Everyone in your household can view and edit
              </p>
            </div>
            <Switch
              checked={isShared}
              onCheckedChange={setIsShared}
              className="data-[state=checked]:bg-purple-500"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl">
            <p className="font-[family-name:var(--font-body)] text-sm text-red-600 dark:text-red-400 text-center">
              {error}
            </p>
          </div>
        )}

        {/* Submit */}
        <Button
          type="submit"
          disabled={!name.trim() || isCreating}
          className="w-full h-12 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-blue-500/25"
        >
          {isCreating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            'Create List'
          )}
        </Button>
      </form>
    </div>
  )
}
