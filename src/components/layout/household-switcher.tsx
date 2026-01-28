'use client'

import { useHousehold } from '@/context/household-context'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { User, Users, ChevronDown, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export function HouseholdSwitcher() {
  const {
    activeHouseholdId,
    households,
    currentMode,
    setActiveHouseholdId,
    isLoading
  } = useHousehold()

  // Don't render if user has no households
  if (households.length === 0) {
    return null
  }

  const currentHousehold = households.find(h => h.id === activeHouseholdId)
  const displayName = currentMode === 'personal'
    ? 'Personal'
    : currentHousehold?.name || 'Household'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          disabled={isLoading}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all duration-200',
            'bg-stone-100 dark:bg-stone-800/50 hover:bg-stone-200/80 dark:hover:bg-stone-800',
            'border border-stone-200/60 dark:border-stone-700',
            'font-[family-name:var(--font-body)] text-sm font-medium',
            currentMode === 'personal'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-purple-600 dark:text-purple-400',
            isLoading && 'opacity-50 cursor-not-allowed'
          )}
        >
          {currentMode === 'personal' ? (
            <User className="w-4 h-4" />
          ) : (
            <Users className="w-4 h-4" />
          )}
          <span className="max-w-[120px] truncate">{displayName}</span>
          <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="w-56 bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 shadow-xl rounded-xl p-1.5"
      >
        {/* Personal mode option */}
        <DropdownMenuItem
          onClick={() => setActiveHouseholdId(null)}
          className={cn(
            'flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer',
            'font-[family-name:var(--font-body)] text-sm',
            currentMode === 'personal'
              ? 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400'
              : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
          )}
        >
          <User className="w-4 h-4" />
          <span className="flex-1">Personal</span>
          {currentMode === 'personal' && (
            <Check className="w-4 h-4" />
          )}
        </DropdownMenuItem>

        {households.length > 0 && (
          <>
            <DropdownMenuSeparator className="bg-stone-200/60 dark:bg-stone-800 my-1" />

            {/* Household options */}
            {households.map((household) => {
              const isActive = activeHouseholdId === household.id

              return (
                <DropdownMenuItem
                  key={household.id}
                  onClick={() => setActiveHouseholdId(household.id)}
                  className={cn(
                    'flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer',
                    'font-[family-name:var(--font-body)] text-sm',
                    isActive
                      ? 'bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400'
                      : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                  )}
                >
                  <Users className="w-4 h-4" />
                  <span className="flex-1 truncate">{household.name}</span>
                  {isActive && (
                    <Check className="w-4 h-4" />
                  )}
                </DropdownMenuItem>
              )
            })}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
