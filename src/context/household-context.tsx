'use client'

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables } from '@/types/database'

type Household = Tables<'households'>
type HouseholdMember = Tables<'household_members'>

export interface HouseholdWithMembership extends Household {
  role: HouseholdMember['role']
}

interface HouseholdContextType {
  activeHouseholdId: string | null
  households: HouseholdWithMembership[]
  currentMode: 'personal' | 'household'
  currentHousehold: HouseholdWithMembership | null
  setActiveHouseholdId: (id: string | null) => void
  isLoading: boolean
  refreshHouseholds: () => Promise<void>
}

const HouseholdContext = createContext<HouseholdContextType | undefined>(undefined)

const STORAGE_KEY = 'cart-iq-active-household'

interface HouseholdProviderProps {
  children: ReactNode
  userId: string
  initialHouseholds?: HouseholdWithMembership[]
}

export function HouseholdProvider({
  children,
  userId,
  initialHouseholds = []
}: HouseholdProviderProps) {
  const [households, setHouseholds] = useState<HouseholdWithMembership[]>(initialHouseholds)
  const [activeHouseholdId, setActiveHouseholdIdState] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isInitialized, setIsInitialized] = useState(false)

  // Fetch households from the database
  const fetchHouseholds = useCallback(async () => {
    const supabase = createClient()

    // Get user's household memberships with household details
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: memberships, error } = await (supabase as any)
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
      .eq('user_id', userId)

    if (error) {
      console.error('Error fetching households:', error)
      return []
    }

    // Transform the data to include role with household
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const householdsWithRole: HouseholdWithMembership[] = (memberships || [] as any[])
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .filter((m: any) => m.household)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((m: any) => ({
        ...m.household,
        role: m.role,
      }))

    return householdsWithRole
  }, [userId])

  // Refresh households
  const refreshHouseholds = useCallback(async () => {
    const newHouseholds = await fetchHouseholds()
    setHouseholds(newHouseholds)

    // If current household no longer exists, switch to personal
    if (activeHouseholdId && !newHouseholds.some(h => h.id === activeHouseholdId)) {
      setActiveHouseholdIdState(null)
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }, [fetchHouseholds, activeHouseholdId])

  // Initialize from localStorage and fetch households
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true)

      // Fetch households
      const fetchedHouseholds = await fetchHouseholds()
      setHouseholds(fetchedHouseholds)

      // Read from localStorage
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY)
        if (stored) {
          // Validate that the stored household still exists
          const householdExists = fetchedHouseholds.some(h => h.id === stored)
          if (householdExists) {
            setActiveHouseholdIdState(stored)
          } else {
            localStorage.removeItem(STORAGE_KEY)
          }
        }
      }

      setIsLoading(false)
      setIsInitialized(true)
    }

    initialize()
  }, [fetchHouseholds])

  // Update localStorage when activeHouseholdId changes
  const setActiveHouseholdId = useCallback((id: string | null) => {
    setActiveHouseholdIdState(id)

    if (typeof window !== 'undefined') {
      if (id) {
        localStorage.setItem(STORAGE_KEY, id)
      } else {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }, [])

  // Compute derived state
  const currentMode: 'personal' | 'household' = activeHouseholdId ? 'household' : 'personal'
  const currentHousehold = activeHouseholdId
    ? households.find(h => h.id === activeHouseholdId) || null
    : null

  // Prevent hydration mismatch by not rendering until initialized on client
  if (!isInitialized && typeof window !== 'undefined') {
    // Return children with loading state true
  }

  return (
    <HouseholdContext.Provider
      value={{
        activeHouseholdId,
        households,
        currentMode,
        currentHousehold,
        setActiveHouseholdId,
        isLoading,
        refreshHouseholds,
      }}
    >
      {children}
    </HouseholdContext.Provider>
  )
}

export function useHousehold() {
  const context = useContext(HouseholdContext)
  if (context === undefined) {
    throw new Error('useHousehold must be used within a HouseholdProvider')
  }
  return context
}
