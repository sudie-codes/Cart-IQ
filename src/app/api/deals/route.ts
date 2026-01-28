import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  getPersonalizedDeals,
  getSupportedStores,
} from '@/lib/deals/deal-fetcher'
import { normalizeStoreName } from '@/lib/deals/store-normalizer'
import type { DealsApiResponse } from '@/lib/deals/types'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get('householdId')
    const limit = parseInt(searchParams.get('limit') || '50')
    const store = searchParams.get('store')
    const category = searchParams.get('category')

    // Fetch personalized deals based on user's receipt history
    // This checks which stores the user has visited and fetches current
    // deals from those stores using the user's active postal code
    const { deals: allDeals, userStores, activePostalCode, discoveredPostalCodes } = await getPersonalizedDeals(
      user.id,
      householdId,
      limit
    )

    let deals = allDeals

    // Apply additional client-side filters if provided
    if (store && store !== 'all') {
      const normalizedStore = normalizeStoreName(store)
      deals = deals.filter((d) => d.store_name === normalizedStore)
    }

    if (category && category !== 'all') {
      deals = deals.filter(
        (d) => d.category_name?.toLowerCase() === category.toLowerCase()
      )
    }

    // Extract user's top store names from receipt data
    const userTopStores = userStores.map((s) => s.canonicalName)

    // Get supported stores list for the UI
    const supportedStores = await getSupportedStores()

    const response: DealsApiResponse = {
      success: true,
      data: {
        deals,
        userTopStores,
        supportedStores,
        totalCount: deals.length,
        activePostalCode,
        discoveredPostalCodes,
      },
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error fetching deals:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch deals',
        data: {
          deals: [],
          userTopStores: [],
          supportedStores: [],
          totalCount: 0,
          activePostalCode: '',
          discoveredPostalCodes: [],
        },
      } as DealsApiResponse,
      { status: 500 }
    )
  }
}
