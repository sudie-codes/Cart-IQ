import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { postalCode } = await request.json()

    // Validate 5-digit US zip code
    if (!postalCode || !/^\d{5}$/.test(postalCode)) {
      return NextResponse.json(
        { error: 'Invalid postal code. Must be a 5-digit US zip code.' },
        { status: 400 }
      )
    }

    // Upsert the active postal code
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('user_deal_preferences')
      .upsert(
        {
          user_id: user.id,
          active_postal_code: postalCode,
        },
        { onConflict: 'user_id' }
      )

    if (error) {
      console.error('Error updating postal code:', error)
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating postal code:', error)
    return NextResponse.json(
      { error: 'Failed to update postal code' },
      { status: 500 }
    )
  }
}
