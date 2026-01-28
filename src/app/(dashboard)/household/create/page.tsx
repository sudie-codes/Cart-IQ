'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Home, Loader2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'

export default function CreateHouseholdPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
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

      // Use the create_household database function which handles:
      // - Creating the household
      // - Adding creator as owner
      // - Setting as default household
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: householdId, error: createError } = await (supabase as any)
        .rpc('create_household', {
          p_name: name.trim(),
          p_user_id: user.id,
        })

      if (createError) throw createError

      // Generate and set invite code
      const inviteCode = generateCode()
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from('households')
        .update({
          invite_code: inviteCode,
          invite_expires_at: expiresAt.toISOString(),
        })
        .eq('id', householdId)

      setIsSuccess(true)

      // Redirect after showing success
      setTimeout(() => {
        router.push('/household')
      }, 1500)
    } catch (err) {
      console.error('Error creating household:', err)
      setError(err instanceof Error ? err.message : 'Failed to create household')
      setIsCreating(false)
    }
  }

  if (isSuccess) {
    return (
      <div className="max-w-md mx-auto">
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-4 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center animate-bounce-once">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-stone-800 dark:text-stone-100 mb-2">
            Household Created!
          </h2>
          <p className="font-[family-name:var(--font-body)] text-stone-500">
            Redirecting to your household...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/household">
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
            Create Household
          </h1>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
            Start sharing with your family
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800 shadow-sm">
          {/* Icon */}
          <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-900/40 dark:to-purple-950/20 rounded-2xl flex items-center justify-center">
            <Home className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>

          {/* Name input */}
          <div className="space-y-2">
            <Label
              htmlFor="name"
              className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400"
            >
              Household Name
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="e.g., Smith Family"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-12 font-[family-name:var(--font-body)] text-center text-lg"
              autoFocus
            />
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 text-center">
              Choose a name that your family will recognize
            </p>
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
          className="w-full h-12 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-purple-500/25"
        >
          {isCreating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            'Create Household'
          )}
        </Button>
      </form>
    </div>
  )
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}
