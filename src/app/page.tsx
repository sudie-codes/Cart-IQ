import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Instrument_Serif, DM_Sans } from 'next/font/google'
import { Button } from '@/components/ui/button'
import {
  ShoppingCart,
  Receipt,
  BarChart3,
  ListChecks,
  Users,
  Tag,
  ArrowRight,
  Check,
} from 'lucide-react'
import { MissionControl } from '@/components/admin/mission-control'

const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
})

// Helper to check if user is admin
function isAdmin(email: string | undefined): boolean {
  if (!email) return false
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase())
  return adminEmails.includes(email.toLowerCase())
}

export default async function HomePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Check if user is admin
  const userIsAdmin = isAdmin(user?.email)

  // If user is logged in but NOT admin, redirect to dashboard
  if (user && !userIsAdmin) {
    redirect('/dashboard')
  }

  const features = [
    {
      icon: Receipt,
      title: 'Smart Receipt Scanning',
      description: 'Snap a photo or upload a receipt. Our AI extracts every item automatically.',
    },
    {
      icon: BarChart3,
      title: 'Spending Analytics',
      description: 'Visualize your grocery spending by category, store, and time period.',
    },
    {
      icon: ListChecks,
      title: 'AI Grocery Lists',
      description: 'Get personalized suggestions based on your purchase history.',
    },
    {
      icon: Tag,
      title: 'Deal Discovery',
      description: 'Find savings at stores you already shop at.',
    },
    {
      icon: Users,
      title: 'Household Sharing',
      description: 'Track expenses together with family members.',
    },
  ]

  return (
    <div className={`${instrumentSerif.variable} ${dmSans.variable} min-h-screen bg-gradient-to-b from-stone-50 to-white dark:from-stone-950 dark:to-stone-900`}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-stone-950/80 backdrop-blur-xl border-b border-stone-200/60 dark:border-stone-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2">
              <div className="p-1.5 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg">
                <ShoppingCart className="w-5 h-5 text-white" />
              </div>
              <span className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100">
                Cart-IQ
              </span>
            </Link>

            <div className="flex items-center gap-3">
              {userIsAdmin ? (
                <Link href="/dashboard">
                  <Button className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-md shadow-emerald-500/20">
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login">
                    <Button
                      variant="ghost"
                      className="font-[family-name:var(--font-body)] text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
                    >
                      Sign in
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] shadow-md shadow-emerald-500/20">
                      Get Started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Admin Mission Control */}
      {userIsAdmin && (
        <div className="pt-24">
          <MissionControl />
        </div>
      )}

      {/* Hero */}
      <section className={`${userIsAdmin ? 'pt-8' : 'pt-32'} pb-20 px-4 sm:px-6 lg:px-8`}>
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-sm font-[family-name:var(--font-body)] mb-6">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            AI-Powered Grocery Tracking
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl lg:text-6xl text-stone-800 dark:text-stone-100 leading-tight mb-6">
            Track your groceries,
            <br />
            <span className="text-emerald-600 dark:text-emerald-400">save money</span> effortlessly
          </h1>

          <p className="font-[family-name:var(--font-body)] text-lg sm:text-xl text-stone-600 dark:text-stone-400 max-w-2xl mx-auto mb-10">
            Scan receipts, get insights on your spending, and discover deals at your favorite stores. All powered by AI.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup">
              <Button
                size="lg"
                className="w-full sm:w-auto h-12 px-8 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] text-base shadow-lg shadow-emerald-500/25 group"
              >
                Start Free
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/login">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-12 px-8 font-[family-name:var(--font-body)] text-base border-stone-300 dark:border-stone-700"
              >
                Sign In
              </Button>
            </Link>
          </div>

          <div className="flex items-center justify-center gap-6 mt-8 text-sm font-[family-name:var(--font-body)] text-stone-500">
            <div className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-emerald-500" />
              Free to start
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-emerald-500" />
              No credit card required
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-stone-900/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl text-stone-800 dark:text-stone-100 mb-4">
              Everything you need to track groceries
            </h2>
            <p className="font-[family-name:var(--font-body)] text-lg text-stone-600 dark:text-stone-400 max-w-2xl mx-auto">
              From scanning receipts to discovering deals, Cart-IQ has you covered.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="p-6 bg-stone-50 dark:bg-stone-800/50 rounded-2xl border border-stone-200/60 dark:border-stone-700/60 hover:border-emerald-200 dark:hover:border-emerald-800 transition-colors"
                >
                  <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100 mb-2">
                    {feature.title}
                  </h3>
                  <p className="font-[family-name:var(--font-body)] text-stone-600 dark:text-stone-400">
                    {feature.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl text-stone-800 dark:text-stone-100 mb-4">
            Ready to start saving?
          </h2>
          <p className="font-[family-name:var(--font-body)] text-lg text-stone-600 dark:text-stone-400 mb-8">
            Join thousands of households already tracking their grocery spending with Cart-IQ.
          </p>
          <Link href="/signup">
            <Button
              size="lg"
              className="h-12 px-8 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] text-base shadow-lg shadow-emerald-500/25 group"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-stone-200/60 dark:border-stone-800">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="p-1 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded">
              <ShoppingCart className="w-4 h-4 text-white" />
            </div>
            <span className="font-[family-name:var(--font-body)] text-sm text-stone-500">
              Cart-IQ &copy; {new Date().getFullYear()}
            </span>
          </div>
          <div className="flex items-center gap-6 font-[family-name:var(--font-body)] text-sm text-stone-500">
            <Link href="/privacy" className="hover:text-stone-700 dark:hover:text-stone-300 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-stone-700 dark:hover:text-stone-300 transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
