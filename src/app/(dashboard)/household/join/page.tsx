'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Users, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

export default function JoinHouseholdPage() {
  const router = useRouter()
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [isJoining, setIsJoining] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [householdName, setHouseholdName] = useState<string | null>(null)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const handleCodeChange = (index: number, value: string) => {
    // Only allow alphanumeric
    const sanitized = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (sanitized.length > 1) {
      // Handle paste
      const chars = sanitized.split('').slice(0, 6)
      const newCode = [...code]
      chars.forEach((char, i) => {
        if (index + i < 6) {
          newCode[index + i] = char
        }
      })
      setCode(newCode)
      // Focus last filled or next empty
      const nextIndex = Math.min(index + chars.length, 5)
      inputRefs.current[nextIndex]?.focus()
    } else {
      const newCode = [...code]
      newCode[index] = sanitized
      setCode(newCode)
      // Auto-focus next input
      if (sanitized && index < 5) {
        inputRefs.current[index + 1]?.focus()
      }
    }
    setError(null)
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const fullCode = code.join('')
  const isValidCode = fullCode.length === 6

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValidCode) return

    setIsJoining(true)
    setError(null)

    try {
      const supabase = createClient()

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('Not authenticated')
      }

      // Check if user is already in a household
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: existingMembership } = await (supabase as any)
        .from('household_members')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (existingMembership) {
        throw new Error('You are already in a household. Leave your current household first.')
      }

      // Find household by invite code
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: household, error: findError } = await (supabase as any)
        .from('households')
        .select('id, name, invite_code, invite_expires_at')
        .eq('invite_code', fullCode)
        .single()

      if (findError || !household) {
        throw new Error('Invalid invite code. Please check and try again.')
      }

      // Check if invite is expired
      if (household.invite_expires_at && new Date(household.invite_expires_at) < new Date()) {
        throw new Error('This invite code has expired. Ask the household owner for a new code.')
      }

      // Add user to household
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: joinError } = await (supabase as any)
        .from('household_members')
        .insert({
          household_id: household.id,
          user_id: user.id,
          role: 'member',
          invited_by: null,
        })

      if (joinError) throw joinError

      // Update user's default household
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from('users')
        .update({ default_household_id: household.id })
        .eq('id', user.id)

      setHouseholdName(household.name)
      setIsSuccess(true)

      // Redirect after showing success
      setTimeout(() => {
        router.push('/household')
      }, 2000)
    } catch (err) {
      console.error('Error joining household:', err)
      setError(err instanceof Error ? err.message : 'Failed to join household')
      setIsJoining(false)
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
            Welcome to {householdName}!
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
            Join Household
          </h1>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500">
            Enter the invite code you received
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800 shadow-sm">
          {/* Icon */}
          <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-900/40 dark:to-purple-950/20 rounded-2xl flex items-center justify-center">
            <Users className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>

          {/* Code input */}
          <div className="space-y-3">
            <Label className="font-[family-name:var(--font-body)] text-sm text-stone-600 dark:text-stone-400 block text-center">
              Invite Code
            </Label>
            <div className="flex justify-center gap-2">
              {code.map((char, index) => (
                <Input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el
                  }}
                  type="text"
                  maxLength={6}
                  value={char}
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className={cn(
                    'w-12 h-14 text-center text-xl font-mono font-bold uppercase',
                    'border-2 focus:border-purple-500 focus:ring-purple-500',
                    error && 'border-red-300 dark:border-red-700'
                  )}
                  autoFocus={index === 0}
                />
              ))}
            </div>
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 text-center">
              Ask your household owner for the 6-character code
            </p>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="font-[family-name:var(--font-body)] text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          </div>
        )}

        {/* Submit */}
        <Button
          type="submit"
          disabled={!isValidCode || isJoining}
          className="w-full h-12 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-purple-500/25"
        >
          {isJoining ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Joining...
            </>
          ) : (
            'Join Household'
          )}
        </Button>
      </form>
    </div>
  )
}
