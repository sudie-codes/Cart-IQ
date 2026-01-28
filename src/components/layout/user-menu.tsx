'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { LogOut, Settings, User, CreditCard, HelpCircle, Gauge } from 'lucide-react'
import { cn } from '@/lib/utils'

interface UserMenuProps {
  user: {
    id: string
    email: string
    full_name?: string | null
    avatar_url?: string | null
  } | null
  isCollapsed?: boolean
  isMobile?: boolean
  isAdmin?: boolean
}

export function UserMenu({ user, isCollapsed = false, isMobile = false, isAdmin = false }: UserMenuProps) {
  const router = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const getInitials = (name?: string | null, email?: string) => {
    if (name) {
      return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    }
    return email?.charAt(0).toUpperCase() || 'U'
  }

  const displayName = user?.full_name || user?.email?.split('@')[0] || 'User'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            'flex items-center gap-3 w-full rounded-xl transition-all duration-200 group',
            isCollapsed
              ? 'justify-center p-2 hover:bg-stone-200/50 dark:hover:bg-stone-800/50'
              : 'px-3 py-2.5 hover:bg-stone-200/50 dark:hover:bg-stone-800/50',
            isMobile && 'p-0 hover:bg-transparent'
          )}
        >
          <Avatar
            className={cn(
              'border-2 border-stone-200/60 dark:border-stone-700 transition-all duration-200',
              isCollapsed || isMobile ? 'w-9 h-9' : 'w-10 h-10',
              'group-hover:border-emerald-300 dark:group-hover:border-emerald-600'
            )}
          >
            <AvatarImage src={user?.avatar_url || undefined} alt={displayName} />
            <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-sm font-[family-name:var(--font-body)] font-medium">
              {getInitials(user?.full_name, user?.email)}
            </AvatarFallback>
          </Avatar>

          {!isCollapsed && !isMobile && (
            <div className="flex-1 text-left min-w-0">
              <p className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-800 dark:text-stone-200 truncate">
                {displayName}
              </p>
              <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 dark:text-stone-400 truncate">
                {user?.email}
              </p>
            </div>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={isMobile ? 'end' : 'start'}
        side={isMobile ? 'top' : 'right'}
        sideOffset={8}
        className="w-56 bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 shadow-xl rounded-xl p-1.5"
      >
        {/* User info header */}
        <div className="px-3 py-2.5 mb-1">
          <p className="font-[family-name:var(--font-body)] text-sm font-medium text-stone-800 dark:text-stone-200">
            {displayName}
          </p>
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 dark:text-stone-400 truncate">
            {user?.email}
          </p>
        </div>

        <DropdownMenuSeparator className="bg-stone-200/60 dark:bg-stone-800" />

        {/* Admin-only Mission Control link */}
        {isAdmin && (
          <>
            <DropdownMenuItem
              onClick={() => router.push('/')}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer font-[family-name:var(--font-body)] text-sm text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 focus:bg-amber-50 dark:focus:bg-amber-950/30"
            >
              <Gauge className="w-4 h-4" />
              Mission Control
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-stone-200/60 dark:bg-stone-800" />
          </>
        )}

        <DropdownMenuItem
          onClick={() => router.push('/settings')}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer font-[family-name:var(--font-body)] text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 focus:bg-stone-100 dark:focus:bg-stone-800"
        >
          <User className="w-4 h-4" />
          Profile
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => router.push('/settings?tab=billing')}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer font-[family-name:var(--font-body)] text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 focus:bg-stone-100 dark:focus:bg-stone-800"
        >
          <CreditCard className="w-4 h-4" />
          Billing
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => router.push('/settings')}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer font-[family-name:var(--font-body)] text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 focus:bg-stone-100 dark:focus:bg-stone-800"
        >
          <Settings className="w-4 h-4" />
          Settings
        </DropdownMenuItem>

        <DropdownMenuItem
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer font-[family-name:var(--font-body)] text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 focus:bg-stone-100 dark:focus:bg-stone-800"
        >
          <HelpCircle className="w-4 h-4" />
          Help & Support
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-stone-200/60 dark:bg-stone-800" />

        <DropdownMenuItem
          onClick={handleSignOut}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer font-[family-name:var(--font-body)] text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 focus:bg-red-50 dark:focus:bg-red-950/30"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
