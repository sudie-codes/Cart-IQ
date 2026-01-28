import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractZipCode } from '@/lib/deals/deal-fetcher'
import { normalizeStoreName } from '@/lib/deals/store-normalizer'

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
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')
    const status = searchParams.get('status')
    const storeName = searchParams.get('store')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build query - using type assertion due to Supabase type inference issues
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from('receipts')
      .select('*, receipt_items(count)', { count: 'exact' })
      .eq('user_id', user.id)
      .order('receipt_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) {
      query = query.eq('status', status)
    }

    if (storeName) {
      query = query.ilike('store_name', `%${storeName}%`)
    }

    if (startDate) {
      query = query.gte('receipt_date', startDate)
    }

    if (endDate) {
      query = query.lte('receipt_date', endDate)
    }

    const { data: receipts, error, count } = await query

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      data: receipts,
      pagination: {
        total: count || 0,
        limit,
        offset,
      },
    })
  } catch (error) {
    console.error('Error fetching receipts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch receipts' },
      { status: 500 }
    )
  }
}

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
    const {
      store_name,
      store_address,
      store_phone,
      receipt_date,
      receipt_number,
      subtotal,
      tax,
      total,
      payment_method,
      status,
      raw_ocr_text,
      confidence_score,
      image_url,
      image_storage_path,
      notes,
      tags,
      items,
      household_id,
    } = body

    // Validate required fields
    if (typeof total !== 'number') {
      return NextResponse.json(
        { error: 'Total is required and must be a number' },
        { status: 400 }
      )
    }

    // Fetch categories to map slugs to UUIDs
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: categories } = await (supabase as any)
      .from('categories')
      .select('id, slug')

    const categoryMap = new Map<string, string>(
      categories?.map((c: { id: string; slug: string }) => [c.slug, c.id]) || []
    )

    // Create receipt - using type assertion due to Supabase type inference issues
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: receipt, error: receiptError } = await (supabase as any)
      .from('receipts')
      .insert({
        user_id: user.id,
        household_id: household_id || null,
        store_name,
        store_address,
        store_phone,
        receipt_date,
        receipt_number,
        subtotal,
        tax,
        total,
        payment_method,
        status: status || 'completed',
        raw_ocr_text,
        confidence_score,
        image_url,
        image_storage_path,
        notes,
        tags,
      })
      .select()
      .single()

    if (receiptError) {
      throw receiptError
    }

    // Insert receipt items if provided
    if (items && Array.isArray(items) && items.length > 0) {
      const receiptItems = items.map((item: Record<string, unknown>, index: number) => {
        // Map category slug string to UUID
        const categorySlug = (item.category as string) || 'other'
        const categoryId = categoryMap.get(categorySlug) || categoryMap.get('other') || null

        return {
          receipt_id: receipt.id,
          name: item.name,
          description: item.description || null,
          quantity: item.quantity || 1,
          unit: item.unit || null,
          unit_price: item.unitPrice || item.unit_price || null,
          total_price: item.totalPrice || item.total_price || 0,
          category_id: categoryId,
          is_taxable: item.isTaxable ?? item.is_taxable ?? null,
          is_discounted: item.isDiscounted ?? item.is_discounted ?? false,
          original_price: item.originalPrice || item.original_price || null,
          line_number: index + 1,
        }
      })

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: itemsError } = await (supabase as any)
        .from('receipt_items')
        .insert(receiptItems)

      if (itemsError) {
        console.error('Error inserting receipt items:', itemsError)
        // Don't fail the whole request if items fail - receipt is already created
      }
    }

    // Extract and persist zip code from store address for deal personalization
    if (store_address) {
      try {
        const postalCode = extractZipCode(store_address)
        if (postalCode) {
          const canonical = store_name ? normalizeStoreName(store_name) : null
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as any).rpc('upsert_discovered_postal_code', {
            p_user_id: user.id,
            p_postal_code: postalCode,
            p_store_name: canonical,
          })
        }
      } catch (e) {
        console.error('Error storing postal code:', e)
        // Non-blocking: receipt is already saved
      }
    }

    return NextResponse.json({
      success: true,
      data: receipt,
    })
  } catch (error) {
    console.error('Error creating receipt:', error)
    return NextResponse.json(
      { error: 'Failed to create receipt' },
      { status: 500 }
    )
  }
}
