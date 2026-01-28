import { describe, it, expect, vi, beforeEach } from 'vitest'

// Use vi.hoisted to create mock functions that will be available during module mocking
const { mockGenerateContent, mockChatCreate } = vi.hoisted(() => ({
  mockGenerateContent: vi.fn(),
  mockChatCreate: vi.fn(),
}))

// Mock the modules before importing the client
vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: function MockGoogleGenerativeAI() {
    return {
      getGenerativeModel: () => ({
        generateContent: mockGenerateContent,
      }),
    }
  },
  GoogleGenerativeAIError: class MockError extends Error {
    constructor(message: string) {
      super(message)
      this.name = 'GoogleGenerativeAIError'
    }
  },
}))

vi.mock('openai', () => ({
  default: function MockOpenAI() {
    return {
      chat: {
        completions: {
          create: mockChatCreate,
        },
      },
    }
  },
}))

// Now import the module under test
import {
  parseReceiptWithAI,
  parseReceiptImageWithAI,
  generateGrocerySuggestions,
} from '@/lib/gemini/client'

describe('Gemini AI Client', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('parseReceiptWithAI', () => {
    const validReceiptResponse = JSON.stringify({
      store: { name: 'Test Store', address: '123 Main St', phone: '555-1234' },
      date: '2024-01-15',
      receiptNumber: 'RCP-001',
      items: [
        {
          name: 'Organic Bananas',
          quantity: 1,
          unit: 'lb',
          unitPrice: 1.29,
          totalPrice: 1.29,
          category: 'produce',
          isTaxable: false,
          isDiscounted: false,
        },
        {
          name: 'Milk 2%',
          quantity: 1,
          unit: 'ea',
          unitPrice: 3.99,
          totalPrice: 3.99,
          category: 'dairy',
          isTaxable: false,
          isDiscounted: false,
        },
      ],
      subtotal: 5.28,
      tax: 0,
      total: 5.28,
      paymentMethod: 'Credit Card',
      confidence: 0.9,
    })

    it('should successfully parse receipt with primary model', async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: {
          text: () => validReceiptResponse,
        },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.store.name).toBe('Test Store')
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(5.28)
      expect(result.confidence).toBe(0.9)
    })

    it('should fall back to secondary model on rate limit error', async () => {
      // First two primary models fail with rate limit
      mockGenerateContent
        .mockRejectedValueOnce(new Error('429 Rate limit exceeded'))
        .mockRejectedValueOnce(new Error('Resource exhausted'))

      // OpenAI also fails
      mockChatCreate.mockRejectedValueOnce(new Error('OpenAI error'))

      // Secondary Gemini succeeds
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => validReceiptResponse },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.store.name).toBe('Test Store')
      expect(mockGenerateContent).toHaveBeenCalledTimes(3)
    })

    it('should fall back to OpenAI when Gemini models fail', async () => {
      // All primary Gemini models fail
      mockGenerateContent
        .mockRejectedValueOnce(new Error('429 Rate limit'))
        .mockRejectedValueOnce(new Error('429 Quota exceeded'))

      // OpenAI succeeds
      mockChatCreate.mockResolvedValueOnce({
        choices: [{ message: { content: validReceiptResponse } }],
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.store.name).toBe('Test Store')
      expect(mockChatCreate).toHaveBeenCalled()
    })

    it('should throw error when all models fail', async () => {
      // All models fail with rate limits
      mockGenerateContent.mockRejectedValue(new Error('429 Rate limit'))
      mockChatCreate.mockRejectedValue(new Error('OpenAI rate limit'))

      await expect(parseReceiptWithAI('Sample OCR text')).rejects.toThrow(
        'All AI models exhausted'
      )
    })

    it('should handle malformed JSON response', async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => 'This is not JSON' },
      })

      await expect(parseReceiptWithAI('Sample OCR text')).rejects.toThrow()
    })

    it('should handle JSON wrapped in markdown code blocks', async () => {
      const wrappedResponse = '```json\n' + validReceiptResponse + '\n```'
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => wrappedResponse },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.store.name).toBe('Test Store')
    })

    it('should filter discount/coupon lines from items', async () => {
      const responseWithDiscounts = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: '2024-01-15',
        receiptNumber: null,
        items: [
          { name: 'Chicken Breast', quantity: 1, totalPrice: 8.99, category: 'meat-seafood' },
          { name: 'Instant Savings', quantity: 1, totalPrice: 2.00, category: 'other' },
          { name: 'Store Coupon', quantity: 1, totalPrice: 1.00, category: 'other' },
          { name: 'Milk', quantity: 1, totalPrice: 3.99, category: 'dairy' },
        ],
        subtotal: 9.98,
        tax: 0,
        total: 9.98,
        paymentMethod: null,
        confidence: 0.8,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithDiscounts },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      // Should filter out discount lines
      expect(result.items).toHaveLength(2)
      expect(result.items.map((i) => i.name)).not.toContain('Instant Savings')
      expect(result.items.map((i) => i.name)).not.toContain('Store Coupon')
    })

    it('should detect and filter hallucinated items with price > $500', async () => {
      const responseWithHallucination = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: '2024-01-15',
        receiptNumber: null,
        items: [
          { name: 'Normal Item', quantity: 1, totalPrice: 5.99, category: 'groceries' },
          { name: 'Hallucinated Item', quantity: 1, totalPrice: 999.99, category: 'other' },
        ],
        subtotal: 1005.98,
        tax: 0,
        total: 1005.98,
        paymentMethod: null,
        confidence: 0.8,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithHallucination },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.items).toHaveLength(1)
      expect(result.items[0].name).toBe('Normal Item')
    })

    it('should detect and filter hallucinated items with quantity > 100', async () => {
      const responseWithHallucination = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: '2024-01-15',
        receiptNumber: null,
        items: [
          { name: 'Normal Item', quantity: 2, totalPrice: 5.99, category: 'groceries' },
          { name: 'Bulk Hallucination', quantity: 500, totalPrice: 50.00, category: 'other' },
        ],
        subtotal: 55.99,
        tax: 0,
        total: 55.99,
        paymentMethod: null,
        confidence: 0.8,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithHallucination },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.items).toHaveLength(1)
      expect(result.items[0].name).toBe('Normal Item')
    })

    it('should reconcile total with item sum when total is way off', async () => {
      const responseWithBadTotal = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: '2024-01-15',
        receiptNumber: null,
        items: [
          { name: 'Item 1', quantity: 1, totalPrice: 10.00, category: 'groceries' },
          { name: 'Item 2', quantity: 1, totalPrice: 15.00, category: 'groceries' },
        ],
        subtotal: 25.00,
        tax: 0,
        total: 500.00, // Way off from items sum
        paymentMethod: null,
        confidence: 0.9,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithBadTotal },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.total).toBe(25.00) // Should use items sum
      expect(result.confidence).toBeLessThanOrEqual(0.6) // Confidence lowered
    })

    it('should adjust confidence when corrections are made', async () => {
      const responseWithIssues = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: '2024-01-15',
        receiptNumber: null,
        items: [
          { name: 'Item', quantity: 1, totalPrice: 10.00, category: 'groceries' },
        ],
        subtotal: 10.00,
        tax: 0,
        total: 100.00, // Way off
        paymentMethod: null,
        confidence: 0.95,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithIssues },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.confidence).toBeLessThan(0.95)
    })

    it('should validate category to known values', async () => {
      const responseWithInvalidCategory = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: null,
        receiptNumber: null,
        items: [
          { name: 'Unknown Item', quantity: 1, totalPrice: 5.00, category: 'invalid-category' },
        ],
        subtotal: 5.00,
        tax: 0,
        total: 5.00,
        paymentMethod: null,
        confidence: 0.8,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithInvalidCategory },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.items[0].category).toBe('other')
    })

    it('should handle empty items array', async () => {
      const responseWithEmptyItems = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: null,
        receiptNumber: null,
        items: [],
        subtotal: 0,
        tax: 0,
        total: 0,
        paymentMethod: null,
        confidence: 0.5,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithEmptyItems },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.items).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('should ensure prices are positive (handle negative discounts)', async () => {
      const responseWithNegative = JSON.stringify({
        store: { name: 'Test Store', address: null, phone: null },
        date: null,
        receiptNumber: null,
        items: [
          { name: 'Item With Discount', quantity: 1, totalPrice: -5.99, category: 'groceries' },
        ],
        subtotal: 5.99,
        tax: 0,
        total: 5.99,
        paymentMethod: null,
        confidence: 0.8,
      })

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => responseWithNegative },
      })

      const result = await parseReceiptWithAI('Sample OCR text')

      expect(result.items[0].totalPrice).toBe(5.99) // Should be positive
    })
  })

  describe('parseReceiptImageWithAI', () => {
    const validResponse = JSON.stringify({
      store: { name: 'Costco', address: '123 Warehouse Blvd', phone: null },
      date: '2024-01-20',
      receiptNumber: null,
      items: [
        { name: 'Kirkland Water', quantity: 1, totalPrice: 4.99, category: 'beverages' },
      ],
      subtotal: 4.99,
      tax: 0.45,
      total: 5.44,
      paymentMethod: 'Visa',
      confidence: 0.85,
    })

    it('should parse receipt from base64 image', async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => validResponse },
      })

      const result = await parseReceiptImageWithAI('base64data', 'image/jpeg')

      expect(result.store.name).toBe('Costco')
      expect(result.items).toHaveLength(1)
    })

    it('should fall back through model chain for vision', async () => {
      mockGenerateContent
        .mockRejectedValueOnce(new Error('429 Rate limit'))
        .mockRejectedValueOnce(new Error('Model not found'))

      mockChatCreate.mockResolvedValueOnce({
        choices: [{ message: { content: validResponse } }],
      })

      const result = await parseReceiptImageWithAI('base64data', 'image/png')

      expect(result.store.name).toBe('Costco')
      expect(mockChatCreate).toHaveBeenCalled()
    })

    it('should throw error when all vision models fail', async () => {
      mockGenerateContent.mockRejectedValue(new Error('429 Rate limit'))
      mockChatCreate.mockRejectedValue(new Error('Vision error'))

      await expect(
        parseReceiptImageWithAI('base64data', 'image/jpeg')
      ).rejects.toThrow('All AI models exhausted')
    })
  })

  describe('generateGrocerySuggestions', () => {
    const validSuggestions = JSON.stringify({
      suggestions: [
        {
          name: 'Milk',
          category: 'dairy',
          reason: 'You usually buy milk every 2 weeks',
          priority: 'high',
          estimatedPrice: 4.99,
        },
        {
          name: 'Eggs',
          category: 'dairy',
          reason: 'Running low based on purchase pattern',
          priority: 'medium',
          estimatedPrice: 5.49,
        },
      ],
    })

    it('should return suggestions based on history', async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => validSuggestions },
      })

      const result = await generateGrocerySuggestions(
        'milk, bread, eggs',
        'butter',
        'Safeway'
      )

      expect(result).toHaveLength(2)
      expect(result[0].name).toBe('Milk')
      expect(result[0].priority).toBe('high')
    })

    it('should return empty array on error', async () => {
      mockGenerateContent.mockRejectedValue(new Error('Unexpected error'))

      const result = await generateGrocerySuggestions(
        'milk, bread',
        'cheese',
        'Costco'
      )

      expect(result).toEqual([])
    })

    it('should try OpenAI fallback for suggestions', async () => {
      // All Gemini models fail with rate limits
      mockGenerateContent.mockRejectedValue(new Error('429 Rate limit'))

      mockChatCreate.mockResolvedValueOnce({
        choices: [{ message: { content: validSuggestions } }],
      })

      const result = await generateGrocerySuggestions(
        'milk, bread',
        'cheese',
        'Trader Joes'
      )

      expect(result).toHaveLength(2)
    })

    it('should return empty array when OpenAI also fails', async () => {
      mockGenerateContent.mockRejectedValue(new Error('429 Rate limit'))
      mockChatCreate.mockRejectedValue(new Error('OpenAI error'))

      const result = await generateGrocerySuggestions(
        'eggs',
        'bacon',
        'Walmart'
      )

      expect(result).toEqual([])
    })

    it('should handle missing suggestions array in response', async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '{}' },
      })

      const result = await generateGrocerySuggestions(
        'apples',
        'oranges',
        'Whole Foods'
      )

      expect(result).toEqual([])
    })
  })
})
