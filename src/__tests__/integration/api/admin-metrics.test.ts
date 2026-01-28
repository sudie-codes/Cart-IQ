import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Create hoisted mocks
const { mockGetUser, mockFrom, mockSelect, mockAdminFrom } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
  mockSelect: vi.fn(),
  mockAdminFrom: vi.fn(),
}))

// Mock the Supabase server client
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  })),
}))

// Mock the admin Supabase client
vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: mockAdminFrom,
  })),
}))

// Import after mocks
import { GET } from '@/app/api/admin/metrics/route'

describe('Admin Metrics API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Set admin emails
    process.env.ADMIN_EMAILS = 'admin@test.com,sudiedev@gmail.com'
  })

  // Helper to create chainable mock
  function createChainableMock(data: unknown = null, count: number | null = null) {
    const chainable: Record<string, unknown> = {}
    chainable.select = vi.fn().mockReturnValue(chainable)
    chainable.gte = vi.fn().mockReturnValue(chainable)
    chainable.lte = vi.fn().mockReturnValue(chainable)
    chainable.eq = vi.fn().mockReturnValue(chainable)
    chainable.not = vi.fn().mockReturnValue(chainable)
    chainable.data = data
    chainable.count = count
    chainable.error = null
    chainable.then = (resolve: (value: unknown) => unknown) => Promise.resolve(resolve({ data, count, error: null }))
    return chainable
  }

  describe('Authentication', () => {
    it('should return 401 when user is not authenticated', async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: null },
        error: { message: 'Not authenticated' },
      })

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return 403 for non-admin users', async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'user-123', email: 'regular@user.com' } },
        error: null,
      })

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data.error).toBe('Forbidden - Admin access required')
    })

    it('should allow access for admin users', async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'admin-123', email: 'admin@test.com' } },
        error: null,
      })

      // Setup admin client mock to return empty data
      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
    })

    it('should allow access for admin email (case insensitive)', async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'admin-123', email: 'ADMIN@TEST.COM' } },
        error: null,
      })

      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
    })
  })

  describe('Metrics Aggregation', () => {
    beforeEach(() => {
      // Setup admin auth
      mockGetUser.mockResolvedValue({
        data: { user: { id: 'admin-123', email: 'admin@test.com' } },
        error: null,
      })
    })

    it('should return all metric categories', async () => {
      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(data.data).toHaveProperty('adoption')
      expect(data.data).toHaveProperty('usage')
      expect(data.data).toHaveProperty('financial')
      expect(data.data).toHaveProperty('performance')
    })

    it('should return adoption metrics', async () => {
      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(data.data.adoption).toHaveProperty('totalUsers')
      expect(data.data.adoption).toHaveProperty('newUsers7d')
      expect(data.data.adoption).toHaveProperty('newUsers30d')
      expect(data.data.adoption).toHaveProperty('totalHouseholds')
      expect(data.data.adoption).toHaveProperty('avgHouseholdSize')
      expect(data.data.adoption).toHaveProperty('usersWithReceipts')
      expect(data.data.adoption).toHaveProperty('usersWithReceiptsPercent')
    })

    it('should return usage metrics', async () => {
      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(data.data.usage).toHaveProperty('totalReceipts')
      expect(data.data.usage).toHaveProperty('receiptsToday')
      expect(data.data.usage).toHaveProperty('receiptsWeek')
      expect(data.data.usage).toHaveProperty('receiptsMonth')
      expect(data.data.usage).toHaveProperty('avgReceiptsPerUser')
      expect(data.data.usage).toHaveProperty('totalItems')
      expect(data.data.usage).toHaveProperty('uniqueStores')
      expect(data.data.usage).toHaveProperty('uniqueItems')
      expect(data.data.usage).toHaveProperty('totalGroceryLists')
    })

    it('should return financial metrics', async () => {
      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(data.data.financial).toHaveProperty('totalSpendingTracked')
      expect(data.data.financial).toHaveProperty('avgReceiptTotal')
      expect(data.data.financial).toHaveProperty('largestReceipt')
      expect(data.data.financial).toHaveProperty('topStores')
    })

    it('should return performance metrics', async () => {
      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(data.data.performance).toHaveProperty('successRate')
      expect(data.data.performance).toHaveProperty('avgConfidenceScore')
      expect(data.data.performance).toHaveProperty('failedParses')
    })

    it('should include timestamp in response', async () => {
      mockAdminFrom.mockReturnValue(createChainableMock([], 0))

      const response = await GET()
      const data = await response.json()

      expect(data.timestamp).toBeDefined()
      expect(new Date(data.timestamp).getTime()).not.toBeNaN()
    })
  })

  describe('Error Handling', () => {
    it('should return 500 on database error', async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: 'admin-123', email: 'admin@test.com' } },
        error: null,
      })

      mockAdminFrom.mockImplementation(() => {
        throw new Error('Database connection failed')
      })

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch admin metrics')
    })
  })
})
