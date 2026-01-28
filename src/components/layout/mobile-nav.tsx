'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Receipt,
  ListChecks,
  Tag,
  Camera,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  {
    label: 'Home',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Receipts',
    href: '/receipts',
    icon: Receipt,
  },
  {
    label: 'Scan',
    href: '/receipts/new',
    icon: Camera,
    isAction: true,
  },
  {
    label: 'Lists',
    href: '/lists',
    icon: ListChecks,
  },
  {
    label: 'Deals',
    href: '/deals',
    icon: Tag,
  },
]

export function MobileNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-white/90 dark:bg-stone-950/90 backdrop-blur-xl border-t border-stone-200/60 dark:border-stone-800 pb-safe">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href ||
            (pathname.startsWith(`${item.href}/`) && item.href !== '/receipts/new')
          const Icon = item.icon

          if (item.isAction) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative -mt-6 flex flex-col items-center justify-center"
              >
                <div className="relative">
                  {/* Glow effect */}
                  <div className="absolute inset-0 bg-emerald-500 rounded-full blur-lg opacity-30" />

                  {/* Button */}
                  <div className="relative w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 active:scale-95 transition-transform">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                <span className="mt-1 font-[family-name:var(--font-body)] text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  {item.label}
                </span>
              </Link>
            )
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl transition-all duration-200 active:scale-95',
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-stone-400 dark:text-stone-500'
              )}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-500 rounded-full" />
                )}
              </div>
              <span className="font-[family-name:var(--font-body)] text-[10px] font-medium">
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
