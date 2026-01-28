'use client'

import { Users } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SharedIndicatorProps {
  className?: string
  size?: 'sm' | 'md'
}

export function SharedIndicator({ className, size = 'sm' }: SharedIndicatorProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 font-[family-name:var(--font-body)] font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        className
      )}
    >
      <Users className={cn(size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5')} />
      <span>Shared</span>
    </span>
  )
}
