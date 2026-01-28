import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parseReceiptWithAI, parseReceiptImageWithAI } from '@/lib/gemini/client'

export const maxDuration = 60 // Allow up to 60 seconds for AI processing

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { ocrText, imageBase64, mimeType, useVision } = body

    // Validate input
    if (!ocrText && !imageBase64) {
      return NextResponse.json(
        { error: 'Either ocrText or imageBase64 is required' },
        { status: 400 }
      )
    }

    let parsedReceipt

    if (useVision && imageBase64) {
      // Use Gemini Vision to parse directly from image
      parsedReceipt = await parseReceiptImageWithAI(
        imageBase64,
        mimeType || 'image/jpeg'
      )
    } else if (ocrText) {
      // Use Gemini to parse OCR text
      parsedReceipt = await parseReceiptWithAI(ocrText)
    } else {
      return NextResponse.json(
        { error: 'Invalid request: provide ocrText or imageBase64 with useVision' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: parsedReceipt,
    })
  } catch (error) {
    console.error('Receipt parsing error:', error)

    const message =
      error instanceof Error ? error.message : 'Failed to parse receipt'

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
