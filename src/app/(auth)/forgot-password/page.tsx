'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Mail, ArrowRight, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const supabase = createClient()

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/callback?type=recovery`,
      })

      if (error) {
        setError(error.message)
        return
      }

      setSuccess(true)
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div className="space-y-6 text-center">
        <div className="w-16 h-16 mx-auto bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="space-y-2">
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-stone-800 dark:text-stone-100">
            Check your inbox
          </h1>
          <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400">
            We&apos;ve sent a password reset link to{' '}
            <strong className="text-stone-700 dark:text-stone-300">{email}</strong>
          </p>
        </div>
        <div className="space-y-3">
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-400">
            Didn&apos;t receive the email? Check your spam folder or try again.
          </p>
          <Button
            variant="outline"
            className="font-[family-name:var(--font-body)]"
            onClick={() => setSuccess(false)}
          >
            Try another email
          </Button>
        </div>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 font-[family-name:var(--font-body)] text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Back link */}
      <Link
        href="/login"
        className="inline-flex items-center gap-2 font-[family-name:var(--font-body)] text-sm text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to sign in
      </Link>

      {/* Header */}
      <div className="space-y-2">
        <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl text-stone-800 dark:text-stone-100 tracking-tight">
          Reset your password
        </h1>
        <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400">
          Enter your email and we&apos;ll send you a link to reset your password
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 rounded-xl">
          <p className="text-sm text-red-600 dark:text-red-400 font-[family-name:var(--font-body)]">
            {error}
          </p>
        </div>
      )}

      {/* Reset form */}
      <form onSubmit={handleResetPassword} className="space-y-5">
        <div className="space-y-2">
          <Label
            htmlFor="email"
            className="font-[family-name:var(--font-body)] text-stone-700 dark:text-stone-300"
          >
            Email address
          </Label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 pl-11 font-[family-name:var(--font-body)] border-stone-200 dark:border-stone-800 focus:ring-emerald-500 focus:border-emerald-500"
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] font-medium shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-200 group"
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              Send reset link
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </Button>
      </form>

      {/* Help text */}
      <p className="text-center font-[family-name:var(--font-body)] text-sm text-stone-400">
        Remember your password?{' '}
        <Link
          href="/login"
          className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 font-medium transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
