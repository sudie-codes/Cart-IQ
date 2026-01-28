import { redirect } from 'next/navigation'
import { Instrument_Serif, DM_Sans } from 'next/font/google'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { MobileNav } from '@/components/layout/mobile-nav'
import { Toaster } from '@/components/ui/sonner'
import { HouseholdProvider, HouseholdWithMembership } from '@/context/household-context'

const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
})

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // Get the current user
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser()

  if (!authUser) {
    redirect('/login')
  }

  // Build user object from auth data
  // The users table profile will be created by database trigger on signup
  const user = {
    id: authUser.id,
    email: authUser.email || '',
    full_name: (authUser.user_metadata?.full_name || authUser.user_metadata?.name || null) as string | null,
    avatar_url: (authUser.user_metadata?.avatar_url || null) as string | null,
  }

  // Check if user is admin
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase())
  const isAdmin = adminEmails.includes(user.email.toLowerCase())

  // Fetch user's household memberships
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: memberships } = await (supabase as any)
    .from('household_members')
    .select(`
      role,
      household:households (
        id,
        name,
        created_by,
        invite_code,
        invite_expires_at,
        settings,
        created_at,
        updated_at
      )
    `)
    .eq('user_id', authUser.id)

  // Transform to HouseholdWithMembership format
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const initialHouseholds: HouseholdWithMembership[] = (memberships || [] as any[])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((m: any) => m.household)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((m: any) => ({
      ...m.household,
      role: m.role,
    }))

  return (
    <HouseholdProvider userId={authUser.id} initialHouseholds={initialHouseholds}>
      <div
        className={`${instrumentSerif.variable} ${dmSans.variable} min-h-screen bg-stone-50 dark:bg-stone-950`}
      >
        <div className="flex h-screen overflow-hidden">
          {/* Desktop Sidebar */}
          <Sidebar user={user} />

          {/* Main content area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <Header user={user} isAdmin={isAdmin} />

            {/* Page content */}
            <main className="flex-1 overflow-y-auto pb-20 lg:pb-0">
              <div className="p-4 lg:p-6 max-w-7xl mx-auto">
                {children}
              </div>
            </main>

            {/* Mobile bottom navigation */}
            <MobileNav />
          </div>
        </div>

        {/* Toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            className:
              'font-[family-name:var(--font-body)] bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800',
          }}
        />
      </div>
    </HouseholdProvider>
  )
}
