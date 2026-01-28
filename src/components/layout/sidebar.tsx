'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ShoppingCart,
  LayoutDashboard,
  Receipt,
  ListChecks,
  Tag,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { UserMenu } from './user-menu'

interface SidebarProps {
  user: {
    id: string
    email: string
    full_name?: string | null
    avatar_url?: string | null
  } | null
}

const navItems = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Receipts',
    href: '/receipts',
    icon: Receipt,
  },
  {
    label: 'Grocery Lists',
    href: '/lists',
    icon: ListChecks,
  },
  {
    label: 'Deals',
    href: '/deals',
    icon: Tag,
  },
  {
    label: 'Household',
    href: '/household',
    icon: Users,
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
  },
]

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    // Check localStorage for saved preference
    const saved = localStorage.getItem('sidebar-collapsed')
    if (saved !== null) {
      setIsCollapsed(JSON.parse(saved))
    }
  }, [])

  const toggleCollapse = () => {
    const newState = !isCollapsed
    setIsCollapsed(newState)
    localStorage.setItem('sidebar-collapsed', JSON.stringify(newState))
  }

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col h-screen bg-gradient-to-b from-stone-50 to-stone-100/80 dark:from-stone-900 dark:to-stone-950 border-r border-stone-200/60 dark:border-stone-800 transition-all duration-300 ease-out relative',
        isCollapsed ? 'w-[72px]' : 'w-64'
      )}
    >
      {/* Subtle texture overlay */}
      <div
        className="absolute inset-0 opacity-[0.02] dark:opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Logo */}
      <div
        className={cn(
          'relative flex items-center h-16 border-b border-stone-200/60 dark:border-stone-800 transition-all duration-300',
          isCollapsed ? 'px-4 justify-center' : 'px-5'
        )}
      >
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="relative flex-shrink-0">
            <div className="absolute inset-0 bg-emerald-500 rounded-lg blur-md opacity-20 group-hover:opacity-30 transition-opacity" />
            <div className="relative p-1.5 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg shadow-sm">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
          </div>
          <span
            className={cn(
              'font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100 tracking-tight transition-all duration-300 whitespace-nowrap',
              isCollapsed ? 'opacity-0 w-0' : 'opacity-100'
            )}
          >
            Cart-IQ
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="relative flex-1 px-3 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
        {navItems.map((item, index) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/50 dark:hover:bg-stone-800/50 hover:text-stone-900 dark:hover:text-stone-200'
              )}
              style={{
                animationDelay: mounted ? `${index * 50}ms` : '0ms',
              }}
            >
              {/* Active indicator bar */}
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full" />
              )}

              <Icon
                className={cn(
                  'w-5 h-5 flex-shrink-0 transition-transform duration-200',
                  isActive ? '' : 'group-hover:scale-110'
                )}
              />

              <span
                className={cn(
                  'font-[family-name:var(--font-body)] text-sm font-medium whitespace-nowrap transition-all duration-300',
                  isCollapsed ? 'opacity-0 w-0' : 'opacity-100'
                )}
              >
                {item.label}
              </span>

              {/* Tooltip when collapsed */}
              {isCollapsed && (
                <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-[family-name:var(--font-body)] rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-50 shadow-lg">
                  {item.label}
                  <div className="absolute left-0 top-1/2 -translate-x-1 -translate-y-1/2 w-2 h-2 bg-stone-900 dark:bg-stone-100 rotate-45" />
                </div>
              )}
            </Link>
          )
        })}
      </nav>

      {/* User section */}
      <div
        className={cn(
          'relative border-t border-stone-200/60 dark:border-stone-800 p-3 transition-all duration-300',
          isCollapsed ? 'px-2' : ''
        )}
      >
        <UserMenu user={user} isCollapsed={isCollapsed} />
      </div>

      {/* Collapse toggle */}
      <button
        onClick={toggleCollapse}
        className="absolute -right-3 top-20 w-6 h-6 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-full shadow-sm flex items-center justify-center text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700 transition-all duration-200 z-10"
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {isCollapsed ? (
          <ChevronRight className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" />
        )}
      </button>
    </aside>
  )
}
