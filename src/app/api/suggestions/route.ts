import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateGrocerySuggestions } from '@/lib/gemini/client'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { currentItems = [] } = body

    // Get user's recent purchase history
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: recentReceipts } = await (supabase as any)
      .from('receipts')
      .select('receipt_items(name)')
      .eq('user_id', user.id)
      .order('receipt_date', { ascending: false })
      .limit(10)

    // Extract item names from receipts
    const purchaseHistory: string[] = []
    recentReceipts?.forEach((receipt: { receipt_items?: { name: string }[] }) => {
      receipt.receipt_items?.forEach((item) => {
        if (item.name && !purchaseHistory.includes(item.name)) {
          purchaseHistory.push(item.name)
        }
      })
    })

    // Generate suggestions using Gemini
    const suggestionsResult = await generateGrocerySuggestions(
      purchaseHistory.slice(0, 50).join(', '), // Purchase history as comma-separated string
      currentItems.join(', '), // Current items as comma-separated string
      '' // No favorite stores filter
    )

    // Extract just the item names from the suggestions
    const suggestions = suggestionsResult
      .map((s) => s.name)
      .filter((name) => !currentItems.includes(name))
      .slice(0, 8)

    return NextResponse.json({
      success: true,
      suggestions,
    })
  } catch (error) {
    console.error('Error generating suggestions:', error)

    // Return fallback suggestions if AI fails
    const fallbackSuggestions = [
      'Milk',
      'Eggs',
      'Bread',
      'Butter',
      'Cheese',
      'Chicken',
      'Rice',
      'Pasta',
      'Tomatoes',
      'Onions',
    ]

    return NextResponse.json({
      success: true,
      suggestions: fallbackSuggestions.slice(0, 5),
    })
  }
}
