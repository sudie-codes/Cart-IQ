'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Search,
  Bell,
  Camera,
  Menu,
  X,
  ShoppingCart,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { UserMenu } from './user-menu'
import { HouseholdSwitcher } from './household-switcher'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import {
  LayoutDashboard,
  Receipt,
  ListChecks,
  Tag,
  Users,
  Settings,
} from 'lucide-react'

interface HeaderProps {
  user: {
    id: string
    email: string
    full_name?: string | null
    avatar_url?: string | null
  } | null
  isAdmin?: boolean
}

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Receipts', href: '/receipts', icon: Receipt },
  { label: 'Grocery Lists', href: '/lists', icon: ListChecks },
  { label: 'Deals', href: '/deals', icon: Tag },
  { label: 'Household', href: '/household', icon: Users },
  { label: 'Settings', href: '/settings', icon: Settings },
]

const pageNames: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/receipts': 'Receipts',
  '/receipts/new': 'Scan Receipt',
  '/lists': 'Grocery Lists',
  '/lists/new': 'New List',
  '/deals': 'Deals',
  '/household': 'Household',
  '/household/invite': 'Invite Members',
  '/settings': 'Settings',
}

export function Header({ user, isAdmin = false }: HeaderProps) {
  const pathname = usePathname()
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Get the current page title
  const getPageTitle = () => {
    // Check for exact match first
    if (pageNames[pathname]) {
      return pageNames[pathname]
    }
    // Check for partial matches (for dynamic routes)
    for (const [path, name] of Object.entries(pageNames)) {
      if (pathname.startsWith(path) && path !== '/') {
        return name
      }
    }
    return 'Cart-IQ'
  }

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-stone-950/80 backdrop-blur-xl border-b border-stone-200/60 dark:border-stone-800">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        {/* Left section */}
        <div className="flex items-center gap-4">
          {/* Mobile menu trigger */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden w-9 h-9 text-stone-600 dark:text-stone-400"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-72 p-0 bg-gradient-to-b from-stone-50 to-stone-100/80 dark:from-stone-900 dark:to-stone-950 border-stone-200/60 dark:border-stone-800"
            >
              {/* Mobile menu content */}
              <div className="flex flex-col h-full">
                {/* Logo */}
                <div className="flex items-center gap-2.5 h-16 px-5 border-b border-stone-200/60 dark:border-stone-800">
                  <div className="p-1.5 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg">
                    <ShoppingCart className="w-5 h-5 text-white" />
                  </div>
                  <span className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100">
                    Cart-IQ
                  </span>
                </div>

                {/* Household switcher - mobile */}
                <div className="px-3 py-3 border-b border-stone-200/60 dark:border-stone-800">
                  <HouseholdSwitcher />
                </div>

                {/* Nav items */}
                <nav className="flex-1 px-3 py-4 space-y-1">
                  {navItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
                    const Icon = item.icon

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200',
                          isActive
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/50 dark:hover:bg-stone-800/50'
                        )}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-[family-name:var(--font-body)] text-sm font-medium">
                          {item.label}
                        </span>
                      </Link>
                    )
                  })}
                </nav>

                {/* User section */}
                <div className="border-t border-stone-200/60 dark:border-stone-800 p-3">
                  <UserMenu user={user} isAdmin={isAdmin} />
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Page title */}
          <h1 className="font-[family-name:var(--font-display)] text-xl lg:text-2xl text-stone-800 dark:text-stone-100">
            {getPageTitle()}
          </h1>

          {/* Household switcher - desktop */}
          <div className="hidden lg:block">
            <HouseholdSwitcher />
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-2 lg:gap-3">
          {/* Search */}
          <div
            className={cn(
              'transition-all duration-300 overflow-hidden',
              searchOpen ? 'w-48 lg:w-64' : 'w-0 lg:w-64'
            )}
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <Input
                type="search"
                placeholder="Search receipts, items..."
                className="h-9 pl-9 pr-3 bg-stone-100 dark:bg-stone-800/50 border-0 font-[family-name:var(--font-body)] text-sm placeholder:text-stone-400 focus-visible:ring-emerald-500"
              />
            </div>
          </div>

          {/* Mobile search toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden w-9 h-9 text-stone-600 dark:text-stone-400"
            onClick={() => setSearchOpen(!searchOpen)}
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </Button>

          {/* Notifications */}
          <Button
            variant="ghost"
            size="icon"
            className="relative w-9 h-9 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200"
          >
            <Bell className="w-5 h-5" />
            {/* Notification dot */}
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-stone-950" />
          </Button>

          {/* Scan receipt button */}
          <Link href="/receipts/new">
            <Button
              className="hidden sm:flex items-center gap-2 h-9 px-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-[family-name:var(--font-body)] text-sm font-medium shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all duration-200"
            >
              <Camera className="w-4 h-4" />
              <span>Scan Receipt</span>
            </Button>
          </Link>

          {/* Mobile scan button */}
          <Link href="/receipts/new" className="sm:hidden">
            <Button
              size="icon"
              className="w-9 h-9 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-md shadow-emerald-500/20"
            >
              <Camera className="w-4 h-4" />
            </Button>
          </Link>

          {/* Desktop user menu */}
          <div className="hidden lg:block">
            <UserMenu user={user} isMobile isAdmin={isAdmin} />
          </div>
        </div>
      </div>
    </header>
  )
}
