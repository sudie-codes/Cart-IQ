import { GoogleGenerativeAI, GoogleGenerativeAIError } from '@google/generative-ai'
import OpenAI from 'openai'
import { RECEIPT_PARSING_PROMPT, GROCERY_SUGGESTIONS_PROMPT, RECEIPT_VISION_PROMPT, RECEIPT_CORRECTION_PROMPT } from './prompts'

// Model fallback chain - ordered by capability (best first)
// Note: Avoid "lite" models as they produce hallucinated/low-quality results
const GEMINI_MODELS_PRIMARY = [
  'gemini-2.5-flash',      // Best accuracy for receipts
  'gemini-2.0-flash',      // Good fallback
] as const

// Secondary models - only used if OpenAI also fails
const GEMINI_MODELS_SECONDARY = [
  'gemini-1.5-flash',      // Older but reliable
  'gemini-1.5-pro',        // More capable
] as const

// Initialize clients
function getGeminiClient() {
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('Missing GOOGLE_GEMINI_API_KEY environment variable')
  }
  return new GoogleGenerativeAI(apiKey)
}

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null
  return new OpenAI({ apiKey })
}

// Check if error is a rate limit error
function isRateLimitError(error: unknown): boolean {
  if (error instanceof GoogleGenerativeAIError) {
    const message = error.message.toLowerCase()
    return message.includes('429') ||
           message.includes('rate limit') ||
           message.includes('quota') ||
           message.includes('resource exhausted')
  }
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    return message.includes('429') || message.includes('rate limit') || message.includes('quota')
  }
  return false
}

// Check if error is a model not found error
function isModelNotFoundError(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    return message.includes('404') || message.includes('not found') || message.includes('not supported')
  }
  return false
}

export interface ParsedReceipt {
  store: {
    name: string | null
    address: string | null
    phone: string | null
  }
  date: string | null
  receiptNumber: string | null
  items: ParsedReceiptItem[]
  subtotal: number | null
  tax: number | null
  total: number
  paymentMethod: string | null
  confidence: number
}

export interface ParsedReceiptItem {
  name: string
  quantity: number
  unit: string | null
  unitPrice: number | null
  totalPrice: number
  originalPrice: number | null
  discountAmount: number | null
  category: string
  isTaxable: boolean | null
  isDiscounted: boolean
}

export interface GrocerySuggestion {
  name: string
  category: string
  reason: string
  priority: 'high' | 'medium' | 'low'
  estimatedPrice: number | null
}

/**
 * Parse receipt text using Gemini with smart fallback
 * Strategy: Primary Gemini models -> OpenAI -> Secondary Gemini models
 */
export async function parseReceiptWithAI(ocrText: string): Promise<ParsedReceipt> {
  const genAI = getGeminiClient()
  const prompt = RECEIPT_PARSING_PROMPT.replace('{ocrText}', ocrText)
  const errors: string[] = []

  // Step 1: Try primary Gemini models (best quality)
  for (const modelName of GEMINI_MODELS_PRIMARY) {
    try {
      console.log(`[AI] Trying ${modelName} for text parsing...`)
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent(prompt)
      const text = result.response.text()
      const parsed = parseJsonResponse<ParsedReceipt>(text)
      console.log(`[AI] Success with ${modelName}`)
      return validateParsedReceipt(parsed)
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn(`[AI] ${modelName} failed:`, msg)
      errors.push(`${modelName}: ${msg.slice(0, 100)}`)
      if (isRateLimitError(error) || isModelNotFoundError(error)) {
        continue
      }
      throw error
    }
  }

  // Step 2: Try OpenAI (high quality fallback)
  const openai = getOpenAIClient()
  if (openai) {
    console.log('[AI] Trying OpenAI gpt-4o-mini for text parsing...')
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      })
      const text = response.choices[0]?.message?.content || '{}'
      const parsed = JSON.parse(text) as ParsedReceipt
      console.log('[AI] Success with OpenAI gpt-4o-mini')
      return validateParsedReceipt(parsed)
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn('[AI] OpenAI gpt-4o-mini failed:', msg)
      errors.push(`gpt-4o-mini: ${msg.slice(0, 100)}`)
    }
  }

  // Step 3: Try secondary Gemini models (last resort)
  for (const modelName of GEMINI_MODELS_SECONDARY) {
    try {
      console.log(`[AI] Trying ${modelName} for text parsing (secondary)...`)
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent(prompt)
      const text = result.response.text()
      const parsed = parseJsonResponse<ParsedReceipt>(text)
      console.log(`[AI] Success with ${modelName}`)
      return validateParsedReceipt(parsed)
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn(`[AI] ${modelName} failed:`, msg)
      errors.push(`${modelName}: ${msg.slice(0, 100)}`)
      if (isRateLimitError(error) || isModelNotFoundError(error)) {
        continue
      }
      throw error
    }
  }

  console.error('[AI] All models failed:', errors)
  throw new Error('All AI models exhausted. Please try again later or enter items manually.')
}

/**
 * Generate grocery suggestions with model fallback
 */
export async function generateGrocerySuggestions(
  purchaseHistory: string,
  currentItems: string,
  favoriteStores: string
): Promise<GrocerySuggestion[]> {
  const genAI = getGeminiClient()
  const prompt = GROCERY_SUGGESTIONS_PROMPT
    .replace('{purchaseHistory}', purchaseHistory)
    .replace('{currentItems}', currentItems)
    .replace('{favoriteStores}', favoriteStores)

  for (const modelName of [...GEMINI_MODELS_PRIMARY, ...GEMINI_MODELS_SECONDARY]) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent(prompt)
      const text = result.response.text()
      const parsed = parseJsonResponse<{ suggestions: GrocerySuggestion[] }>(text)
      return parsed.suggestions || []
    } catch (error) {
      if (isRateLimitError(error) || isModelNotFoundError(error)) continue
      console.error(`[AI] Suggestions error with ${modelName}:`, error)
      return [] // Return empty on non-rate-limit errors
    }
  }

  // OpenAI fallback for suggestions
  const openai = getOpenAIClient()
  if (openai) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      })
      const text = response.choices[0]?.message?.content || '{}'
      const parsed = JSON.parse(text) as { suggestions: GrocerySuggestion[] }
      return parsed.suggestions || []
    } catch {
      return []
    }
  }

  return []
}

/**
 * Check if correction is needed and apply correction loop if necessary
 */
async function checkAndCorrectIfNeeded(
  validated: ParsedReceipt,
  imageBase64: string,
  mimeType: string
): Promise<ParsedReceipt> {
  // Calculate items total and check for discrepancy
  const itemsTotal = validated.items.reduce((sum, item) => sum + item.totalPrice, 0)
  const receiptTotal = validated.total
  const discrepancy = Math.abs(itemsTotal - receiptTotal)

  // Threshold: $2 or 5% of total, whichever is greater
  const threshold = Math.max(2, receiptTotal * 0.05)

  console.log(`[AI] Totals check: items=$${itemsTotal.toFixed(2)}, receipt=$${receiptTotal.toFixed(2)}, diff=$${discrepancy.toFixed(2)}, threshold=$${threshold.toFixed(2)}`)

  // If significant discrepancy and we have a valid receipt total, run correction
  if (discrepancy > threshold && receiptTotal > 0 && validated.items.length > 0) {
    console.log(`[AI] Discrepancy exceeds threshold, initiating correction loop...`)
    return await correctReceiptItems(validated, imageBase64, mimeType)
  }

  return validated
}

/**
 * Parse receipt from image using Gemini Vision with smart fallback
 * Strategy: Primary Gemini models -> OpenAI -> Secondary Gemini models
 * Includes self-correction loop when items sum doesn't match receipt total
 */
export async function parseReceiptImageWithAI(
  imageBase64: string,
  mimeType: string = 'image/jpeg'
): Promise<ParsedReceipt> {
  const genAI = getGeminiClient()
  const errors: string[] = []

  // Step 1: Try primary Gemini models (best quality)
  for (const modelName of GEMINI_MODELS_PRIMARY) {
    try {
      console.log(`[AI] Trying ${modelName} for vision parsing...`)
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent([
        RECEIPT_VISION_PROMPT,
        { inlineData: { mimeType, data: imageBase64 } },
      ])
      const text = result.response.text()
      const parsed = parseJsonResponse<ParsedReceipt>(text)
      console.log(`[AI] Success with ${modelName}`)
      const validated = validateParsedReceiptPreservingTotal(parsed)
      return await checkAndCorrectIfNeeded(validated, imageBase64, mimeType)
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn(`[AI] ${modelName} vision failed:`, msg)
      errors.push(`${modelName}: ${msg.slice(0, 100)}`)
      if (isRateLimitError(error) || isModelNotFoundError(error)) {
        continue
      }
      throw error
    }
  }

  // Step 2: Try OpenAI (cost-efficient: gpt-4o-mini first, it supports vision and is 60x cheaper than gpt-4o)
  const openai = getOpenAIClient()
  if (openai) {
    // gpt-4o-mini is cheaper but still accurate for receipt parsing
    console.log('[AI] Trying OpenAI gpt-4o-mini for vision...')
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: RECEIPT_VISION_PROMPT },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${imageBase64}` },
              },
            ],
          },
        ],
        response_format: { type: 'json_object' },
      })
      const text = response.choices[0]?.message?.content || '{}'
      const parsed = JSON.parse(text) as ParsedReceipt
      console.log('[AI] Success with OpenAI gpt-4o-mini')
      const validated = validateParsedReceiptPreservingTotal(parsed)
      return await checkAndCorrectIfNeeded(validated, imageBase64, mimeType)
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn('[AI] OpenAI gpt-4o-mini failed:', msg)
      errors.push(`gpt-4o-mini: ${msg.slice(0, 100)}`)
    }
  }

  // Step 3: Try secondary Gemini models (last resort)
  for (const modelName of GEMINI_MODELS_SECONDARY) {
    try {
      console.log(`[AI] Trying ${modelName} for vision parsing (secondary)...`)
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent([
        RECEIPT_VISION_PROMPT,
        { inlineData: { mimeType, data: imageBase64 } },
      ])
      const text = result.response.text()
      const parsed = parseJsonResponse<ParsedReceipt>(text)
      console.log(`[AI] Success with ${modelName}`)
      const validated = validateParsedReceiptPreservingTotal(parsed)
      return await checkAndCorrectIfNeeded(validated, imageBase64, mimeType)
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn(`[AI] ${modelName} vision failed:`, msg)
      errors.push(`${modelName}: ${msg.slice(0, 100)}`)
      if (isRateLimitError(error) || isModelNotFoundError(error)) {
        continue
      }
      throw error
    }
  }

  console.error('[AI] All models failed:', errors)
  throw new Error('All AI models exhausted. Please try again later or upgrade your API plan.')
}

/**
 * Parse JSON from AI response, handling markdown code blocks
 */
function parseJsonResponse<T>(text: string): T {
  let jsonText = text.trim()
  if (jsonText.startsWith('```json')) {
    jsonText = jsonText.slice(7)
  } else if (jsonText.startsWith('```')) {
    jsonText = jsonText.slice(3)
  }
  if (jsonText.endsWith('```')) {
    jsonText = jsonText.slice(0, -3)
  }
  return JSON.parse(jsonText.trim()) as T
}

/**
 * Correct parsed receipt items when totals don't match
 * Uses the receipt total as source of truth and asks LLM to identify errors
 */
async function correctReceiptItems(
  parsedResult: ParsedReceipt,
  imageBase64: string,
  mimeType: string,
  attempt: number = 1
): Promise<ParsedReceipt> {
  const MAX_ATTEMPTS = 2
  if (attempt > MAX_ATTEMPTS) {
    console.warn(`[AI] Max correction attempts (${MAX_ATTEMPTS}) reached, returning best result`)
    return parsedResult
  }

  const itemsTotal = parsedResult.items.reduce((sum, item) => sum + item.totalPrice, 0)
  const receiptTotal = parsedResult.total
  const discrepancy = Math.abs(itemsTotal - receiptTotal)

  console.log(`[AI] Correction attempt ${attempt}: items=$${itemsTotal.toFixed(2)}, receipt=$${receiptTotal.toFixed(2)}, diff=$${discrepancy.toFixed(2)}`)

  const correctionPrompt = RECEIPT_CORRECTION_PROMPT
    .replace('{parsedItems}', JSON.stringify(parsedResult.items, null, 2))
    .replace(/{itemsTotal}/g, `$${itemsTotal.toFixed(2)}`)
    .replace(/{receiptTotal}/g, `$${receiptTotal.toFixed(2)}`)
    .replace(/{receiptTotalNum}/g, receiptTotal.toFixed(2))
    .replace(/{discrepancy}/g, `$${discrepancy.toFixed(2)}`)

  const genAI = getGeminiClient()

  // Try correction with primary models
  for (const modelName of GEMINI_MODELS_PRIMARY) {
    try {
      console.log(`[AI] Correction attempt ${attempt} with ${modelName}...`)
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent([
        correctionPrompt,
        { inlineData: { mimeType, data: imageBase64 } },
      ])
      const text = result.response.text()
      const corrected = parseJsonResponse<ParsedReceipt>(text)

      // Validate and clean the corrected result
      const validatedCorrected = validateParsedReceiptPreservingTotal(corrected)

      // Calculate new items total
      const newItemsTotal = validatedCorrected.items.reduce((sum, item) => sum + item.totalPrice, 0)
      const newDiscrepancy = Math.abs(newItemsTotal - receiptTotal)

      console.log(`[AI] Correction result: items=$${newItemsTotal.toFixed(2)}, diff=$${newDiscrepancy.toFixed(2)}`)

      // Check if correction improved the match
      if (newDiscrepancy < discrepancy) {
        console.log(`[AI] Correction improved: $${discrepancy.toFixed(2)} → $${newDiscrepancy.toFixed(2)}`)
        validatedCorrected.total = receiptTotal // Always trust receipt total

        // If still not close enough, try another correction pass
        const threshold = Math.max(2, receiptTotal * 0.05)
        if (newDiscrepancy > threshold && attempt < MAX_ATTEMPTS) {
          return correctReceiptItems(validatedCorrected, imageBase64, mimeType, attempt + 1)
        }

        return validatedCorrected
      } else {
        console.log(`[AI] Correction did not improve, keeping original`)
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn(`[AI] Correction with ${modelName} failed:`, msg)
      continue
    }
  }

  // Try OpenAI as fallback for correction
  const openai = getOpenAIClient()
  if (openai) {
    try {
      console.log(`[AI] Correction attempt ${attempt} with OpenAI...`)
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: correctionPrompt },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${imageBase64}` },
              },
            ],
          },
        ],
        response_format: { type: 'json_object' },
      })
      const text = response.choices[0]?.message?.content || '{}'
      const corrected = JSON.parse(text) as ParsedReceipt
      const validatedCorrected = validateParsedReceiptPreservingTotal(corrected)

      const newItemsTotal = validatedCorrected.items.reduce((sum, item) => sum + item.totalPrice, 0)
      const newDiscrepancy = Math.abs(newItemsTotal - receiptTotal)

      if (newDiscrepancy < discrepancy) {
        console.log(`[AI] OpenAI correction improved: $${discrepancy.toFixed(2)} → $${newDiscrepancy.toFixed(2)}`)
        validatedCorrected.total = receiptTotal
        return validatedCorrected
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.warn(`[AI] OpenAI correction failed:`, msg)
    }
  }

  // Correction didn't help, return original with lower confidence
  console.warn(`[AI] Correction did not improve results, flagging for manual review`)
  parsedResult.confidence = Math.min(parsedResult.confidence, 0.4)
  return parsedResult
}

/**
 * Check if an item name looks like a discount/savings line (not a real product)
 */
function isDiscountLine(name: string): boolean {
  const lowerName = name.toLowerCase()
  const discountPatterns = [
    'instant savings',
    'savings',
    'discount',
    'coupon',
    'off $',
    '$ off',
    'mfr coupon',
    'manufacturer coupon',
    'store coupon',
    'member savings',
    'promotion',
    'promo',
  ]
  return discountPatterns.some(pattern => lowerName.includes(pattern))
}

/**
 * Check if an item looks like hallucinated data
 */
function isLikelyHallucination(item: ParsedReceiptItem): boolean {
  // Item price way too high for a single grocery item (over $500)
  if (item.totalPrice > 500) return true
  // Quantity seems unrealistic (over 100 of single item)
  if (item.quantity > 100) return true
  // Name is too short or generic
  if (item.name.length < 2) return true
  // Name is just numbers
  if (/^\d+$/.test(item.name)) return true
  return false
}

/**
 * Validate and clean parsed receipt data
 */
function validateParsedReceipt(parsed: ParsedReceipt): ParsedReceipt {
  const validated: ParsedReceipt = {
    store: {
      name: parsed.store?.name || null,
      address: parsed.store?.address || null,
      phone: parsed.store?.phone || null,
    },
    date: parsed.date || null,
    receiptNumber: parsed.receiptNumber || null,
    items: [],
    subtotal: typeof parsed.subtotal === 'number' ? parsed.subtotal : null,
    tax: typeof parsed.tax === 'number' ? parsed.tax : null,
    total: typeof parsed.total === 'number' ? parsed.total : 0,
    paymentMethod: parsed.paymentMethod || null,
    confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
  }

  if (Array.isArray(parsed.items)) {
    validated.items = parsed.items
      // Filter out empty items and standalone discount lines
      .filter((item) => {
        if (!item || typeof item.name !== 'string' || !item.name.trim()) return false
        // Filter out discount lines that weren't merged with parent items
        if (isDiscountLine(item.name)) return false
        return true
      })
      .map((item) => ({
        name: item.name.trim(),
        quantity: typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
        unit: item.unit || null,
        unitPrice: typeof item.unitPrice === 'number' ? item.unitPrice : null,
        // Ensure totalPrice is positive (in case discounts were incorrectly added as positive)
        totalPrice: typeof item.totalPrice === 'number' ? Math.abs(item.totalPrice) : 0,
        originalPrice: typeof item.originalPrice === 'number' ? item.originalPrice : null,
        discountAmount: typeof item.discountAmount === 'number' ? item.discountAmount : null,
        category: validateCategory(item.category),
        isTaxable: typeof item.isTaxable === 'boolean' ? item.isTaxable : null,
        isDiscounted: item.isDiscounted === true,
      }))
      // Filter out likely hallucinations
      .filter((item) => !isLikelyHallucination(item))
  }

  // Calculate items total
  const itemsTotal = validated.items.reduce((sum, item) => sum + item.totalPrice, 0)

  // Check for discrepancy but DON'T override the receipt total
  // The correction loop will fix the items to match the receipt total
  const totalDiff = Math.abs(validated.total - itemsTotal)
  const tolerancePercent = itemsTotal * 0.2
  const toleranceFixed = 10

  if (validated.total === 0 && validated.items.length > 0) {
    // No total parsed from receipt, fall back to items sum
    validated.total = itemsTotal
  } else if (totalDiff > Math.max(tolerancePercent, toleranceFixed) && validated.items.length > 0) {
    // Total mismatch detected - DON'T override, just log and lower confidence
    // The correction loop in parseReceiptImageWithAI will handle fixing items
    console.warn(`[AI] Total mismatch detected: receipt=$${validated.total.toFixed(2)}, items=$${itemsTotal.toFixed(2)} - keeping receipt total`)
    validated.confidence = Math.min(validated.confidence, 0.6)
  }

  // If total is unrealistically high for a grocery receipt (over $2000), flag low confidence
  if (validated.total > 2000) {
    console.warn(`[AI] Unusually high total: $${validated.total}, flagging low confidence`)
    validated.confidence = Math.min(validated.confidence, 0.4)
  }

  return validated
}

/**
 * Validate parsed receipt without overriding the total
 * Used during correction loop to preserve the receipt's printed total
 */
function validateParsedReceiptPreservingTotal(parsed: ParsedReceipt): ParsedReceipt {
  const validated: ParsedReceipt = {
    store: {
      name: parsed.store?.name || null,
      address: parsed.store?.address || null,
      phone: parsed.store?.phone || null,
    },
    date: parsed.date || null,
    receiptNumber: parsed.receiptNumber || null,
    items: [],
    subtotal: typeof parsed.subtotal === 'number' ? parsed.subtotal : null,
    tax: typeof parsed.tax === 'number' ? parsed.tax : null,
    total: typeof parsed.total === 'number' ? parsed.total : 0,
    paymentMethod: parsed.paymentMethod || null,
    confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
  }

  if (Array.isArray(parsed.items)) {
    validated.items = parsed.items
      .filter((item) => {
        if (!item || typeof item.name !== 'string' || !item.name.trim()) return false
        if (isDiscountLine(item.name)) return false
        return true
      })
      .map((item) => ({
        name: item.name.trim(),
        quantity: typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
        unit: item.unit || null,
        unitPrice: typeof item.unitPrice === 'number' ? item.unitPrice : null,
        totalPrice: typeof item.totalPrice === 'number' ? Math.abs(item.totalPrice) : 0,
        originalPrice: typeof item.originalPrice === 'number' ? item.originalPrice : null,
        discountAmount: typeof item.discountAmount === 'number' ? item.discountAmount : null,
        category: validateCategory(item.category),
        isTaxable: typeof item.isTaxable === 'boolean' ? item.isTaxable : null,
        isDiscounted: item.isDiscounted === true,
      }))
      .filter((item) => !isLikelyHallucination(item))
  }

  // Do NOT override total - trust the receipt's printed total
  // The correction loop will fix the items to match

  return validated
}

const validCategories = [
  'produce', 'dairy', 'meat-seafood', 'bakery', 'frozen',
  'beverages', 'snacks', 'household', 'personal-care', 'groceries', 'other',
]

function validateCategory(category: string | undefined): string {
  if (category && validCategories.includes(category)) return category
  return 'other'
}
