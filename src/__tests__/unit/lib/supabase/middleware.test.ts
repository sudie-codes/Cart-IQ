import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Create hoisted mocks
const { mockGetUser, mockCreateServerClient } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockCreateServerClient: vi.fn(),
}))

// Mock Supabase SSR
vi.mock('@supabase/ssr', () => ({
  createServerClient: mockCreateServerClient,
}))

// Import after mocks
import { updateSession } from '@/lib/supabase/middleware'

describe('Supabase Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // Default mock setup - returns Supabase client with auth.getUser
    mockCreateServerClient.mockReturnValue({
      auth: {
        getUser: mockGetUser,
      },
    })
  })

  function createMockRequest(pathname: string) {
    const url = new URL(`http://localhost:3000${pathname}`)
    return new NextRequest(url)
  }

  describe('Protected Routes', () => {
    const protectedPaths = ['/dashboard', '/receipts', '/lists', '/deals', '/household', '/settings']

    protectedPaths.forEach((path) => {
      it(`should redirect to login when accessing ${path} without user`, async () => {
        mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null })

        const request = createMockRequest(path)
        const response = await updateSession(request)

        expect(response.status).toBe(307) // Redirect status
        expect(response.headers.get('location')).toContain('/login')
        expect(response.headers.get('location')).toContain(`redirect=${encodeURIComponent(path)}`)
      })

      it(`should allow access to ${path} when user is authenticated`, async () => {
        mockGetUser.mockResolvedValueOnce({
          data: { user: { id: 'user-123', email: 'test@example.com' } },
          error: null,
        })

        const request = createMockRequest(path)
        const response = await updateSession(request)

        expect(response.status).toBe(200)
        expect(response.headers.get('location')).toBeNull()
      })
    })

    it('should redirect nested protected paths to login', async () => {
      mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null })

      const request = createMockRequest('/dashboard/analytics')
      const response = await updateSession(request)

      expect(response.status).toBe(307)
      expect(response.headers.get('location')).toContain('/login')
    })

    it('should include original path in redirect query parameter', async () => {
      mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null })

      const request = createMockRequest('/receipts/new')
      const response = await updateSession(request)

      const redirectUrl = new URL(response.headers.get('location')!, 'http://localhost')
      expect(redirectUrl.searchParams.get('redirect')).toBe('/receipts/new')
    })
  })

  describe('Auth Routes', () => {
    const authPaths = ['/login', '/signup', '/forgot-password']

    authPaths.forEach((path) => {
      it(`should redirect from ${path} to dashboard when user is authenticated`, async () => {
        mockGetUser.mockResolvedValueOnce({
          data: { user: { id: 'user-123', email: 'test@example.com' } },
          error: null,
        })

        const request = createMockRequest(path)
        const response = await updateSession(request)

        expect(response.status).toBe(307)
        expect(response.headers.get('location')).toContain('/dashboard')
      })

      it(`should allow access to ${path} when no user`, async () => {
        mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null })

        const request = createMockRequest(path)
        const response = await updateSession(request)

        expect(response.status).toBe(200)
        expect(response.headers.get('location')).toBeNull()
      })
    })
  })

  describe('Public Routes', () => {
    const publicPaths = ['/', '/about', '/pricing', '/api/test']

    publicPaths.forEach((path) => {
      it(`should allow access to ${path} without authentication`, async () => {
        mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null })

        const request = createMockRequest(path)
        const response = await updateSession(request)

        expect(response.status).toBe(200)
      })

      it(`should allow access to ${path} with authentication`, async () => {
        mockGetUser.mockResolvedValueOnce({
          data: { user: { id: 'user-123' } },
          error: null,
        })

        const request = createMockRequest(path)
        const response = await updateSession(request)

        expect(response.status).toBe(200)
      })
    })
  })

  describe('Cookie Handling', () => {
    it('should call createServerClient with cookie methods', async () => {
      mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null })

      const request = createMockRequest('/')
      await updateSession(request)

      expect(mockCreateServerClient).toHaveBeenCalledWith(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        expect.objectContaining({
          cookies: expect.objectContaining({
            getAll: expect.any(Function),
            setAll: expect.any(Function),
          }),
        })
      )
    })
  })
})
