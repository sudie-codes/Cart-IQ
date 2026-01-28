import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

// Helper to check if user is admin
function isAdmin(email: string | undefined): boolean {
  if (!email) return false
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase())
  return adminEmails.includes(email.toLowerCase())
}

// Create admin client that bypasses RLS
function getAdminClient() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

export async function GET() {
  const requestStart = Date.now()

  try {
    // Check authentication
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    if (!isAdmin(user.email)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    // Use admin client to bypass RLS
    const admin = getAdminClient()

    // Calculate date ranges
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const yesterday = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()

    // Run all queries in parallel for performance
    const [
      usersResult,
      newUsers7dResult,
      newUsers30dResult,
      householdsResult,
      householdMembersResult,
      receiptsResult,
      receiptsWithUserResult,
      receiptsTodayResult,
      receiptsWeekResult,
      receiptsMonthResult,
      itemsResult,
      uniqueStoresResult,
      uniqueItemsResult,
      groceryListsResult,
      financialResult,
      performanceResult,
      topStoresResult,
      // New: pipeline & processing metrics
      receiptsByStatusResult,
      recentCompletedResult,
      // New: growth metrics (previous week for comparison)
      receiptsPrevWeekResult,
      usersPrevWeekResult,
      // New: active users
      activeUsersTodayResult,
      activeUsersWeekResult,
      activeUsersMonthResult,
      // New: deals metrics
      totalDealsResult,
      activeDealsResult,
      // New: error rate (last 24h)
      failedRecent24hResult,
      totalRecent24hResult,
      // New: items per receipt stats
      receiptItemCountsResult,
      // New: receipts with processing time (created_at, updated_at)
      processingTimeResult,
    ] = await Promise.all([
      // Total users
      admin.from('users').select('id', { count: 'exact', head: true }),
      // New users in last 7 days
      admin.from('users').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo),
      // New users in last 30 days
      admin.from('users').select('id', { count: 'exact', head: true }).gte('created_at', monthAgo),
      // Total households
      admin.from('households').select('id', { count: 'exact', head: true }),
      // Household members for avg calculation
      admin.from('household_members').select('household_id'),
      // Total receipts
      admin.from('receipts').select('id', { count: 'exact', head: true }),
      // Users with receipts (distinct user_ids)
      admin.from('receipts').select('user_id'),
      // Receipts today
      admin.from('receipts').select('id', { count: 'exact', head: true }).gte('created_at', today),
      // Receipts this week
      admin.from('receipts').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo),
      // Receipts this month
      admin.from('receipts').select('id', { count: 'exact', head: true }).gte('created_at', monthAgo),
      // Total items
      admin.from('receipt_items').select('id', { count: 'exact', head: true }),
      // Unique stores (get all store names)
      admin.from('receipts').select('store_name').not('store_name', 'is', null),
      // Unique items (get all item names)
      admin.from('receipt_items').select('name'),
      // Total grocery lists
      admin.from('grocery_lists').select('id', { count: 'exact', head: true }),
      // Financial aggregates
      admin.from('receipts').select('total, confidence_score, status'),
      // Performance (for success rate)
      admin.from('receipts').select('status'),
      // Top stores
      admin.from('receipts').select('store_name, total').not('store_name', 'is', null),

      // --- NEW QUERIES ---
      // Receipts by status breakdown
      admin.from('receipts').select('status'),
      // Recently completed receipts (with timestamps for latency calc)
      admin.from('receipts').select('created_at, updated_at, confidence_score').eq('status', 'completed').order('created_at', { ascending: false }).limit(200),
      // Receipts previous week (for growth rate)
      admin.from('receipts').select('id', { count: 'exact', head: true }).gte('created_at', twoWeeksAgo).lt('created_at', weekAgo),
      // Users previous week (for growth rate)
      admin.from('users').select('id', { count: 'exact', head: true }).gte('created_at', twoWeeksAgo).lt('created_at', weekAgo),
      // DAU - active users today (users who created receipts today)
      admin.from('receipts').select('user_id').gte('created_at', today),
      // WAU - active users this week
      admin.from('receipts').select('user_id').gte('created_at', weekAgo),
      // MAU - active users this month
      admin.from('receipts').select('user_id').gte('created_at', monthAgo),
      // Total deals
      admin.from('deals').select('id', { count: 'exact', head: true }),
      // Active deals
      admin.from('deals').select('id', { count: 'exact', head: true }).eq('is_active', true),
      // Failed receipts in last 24h
      admin.from('receipts').select('id', { count: 'exact', head: true }).eq('status', 'failed').gte('created_at', twentyFourHoursAgo),
      // Total receipts in last 24h
      admin.from('receipts').select('id', { count: 'exact', head: true }).gte('created_at', twentyFourHoursAgo),
      // Items per receipt (receipt_id grouped)
      admin.from('receipt_items').select('receipt_id'),
      // Processing time data: completed receipts with both timestamps
      admin.from('receipts').select('created_at, updated_at').eq('status', 'completed').not('updated_at', 'is', null).order('created_at', { ascending: false }).limit(100),
    ])

    // Calculate adoption metrics
    const totalUsers = usersResult.count || 0
    const newUsers7d = newUsers7dResult.count || 0
    const newUsers30d = newUsers30dResult.count || 0
    const totalHouseholds = householdsResult.count || 0

    // Calculate avg household size
    const householdMemberCounts: Record<string, number> = {}
    householdMembersResult.data?.forEach((m: { household_id: string }) => {
      householdMemberCounts[m.household_id] = (householdMemberCounts[m.household_id] || 0) + 1
    })
    const householdSizes = Object.values(householdMemberCounts)
    const avgHouseholdSize = householdSizes.length > 0
      ? householdSizes.reduce((a, b) => a + b, 0) / householdSizes.length
      : 0

    // Users with receipts
    const uniqueUserIds = new Set(receiptsWithUserResult.data?.map((r: { user_id: string }) => r.user_id) || [])
    const usersWithReceipts = uniqueUserIds.size

    // Usage metrics
    const totalReceipts = receiptsResult.count || 0
    const receiptsToday = receiptsTodayResult.count || 0
    const receiptsWeek = receiptsWeekResult.count || 0
    const receiptsMonth = receiptsMonthResult.count || 0
    const avgReceiptsPerUser = totalUsers > 0 ? totalReceipts / totalUsers : 0
    const totalItems = itemsResult.count || 0

    // Unique stores
    const storeNames = new Set(uniqueStoresResult.data?.map((r: { store_name: string }) => r.store_name) || [])
    const uniqueStores = storeNames.size

    // Unique items
    const itemNames = new Set(uniqueItemsResult.data?.map((i: { name: string }) => i.name) || [])
    const uniqueItems = itemNames.size

    const totalGroceryLists = groceryListsResult.count || 0

    // Financial metrics
    const receiptsData = financialResult.data || []
    const totalSpendingTracked = receiptsData.reduce((sum: number, r: { total: number | null }) => sum + (r.total || 0), 0)
    const avgReceiptTotal = receiptsData.length > 0 ? totalSpendingTracked / receiptsData.length : 0
    const largestReceipt = receiptsData.reduce((max: number, r: { total: number | null }) => Math.max(max, r.total || 0), 0)

    // Performance metrics
    const allStatuses = performanceResult.data || []
    const completedCount = allStatuses.filter((r: { status: string }) => r.status === 'completed').length
    const failedCount = allStatuses.filter((r: { status: string }) => r.status === 'failed').length
    const successRate = allStatuses.length > 0 ? (completedCount / allStatuses.length) * 100 : 0

    // Average confidence score
    const confidenceScores = receiptsData
      .map((r: { confidence_score: number | null }) => r.confidence_score)
      .filter((c: number | null): c is number => c !== null)
    const avgConfidenceScore = confidenceScores.length > 0
      ? confidenceScores.reduce((a: number, b: number) => a + b, 0) / confidenceScores.length
      : 0

    // Top stores
    const storeStats: Record<string, { count: number; total: number }> = {}
    topStoresResult.data?.forEach((r: { store_name: string; total: number | null }) => {
      if (!storeStats[r.store_name]) {
        storeStats[r.store_name] = { count: 0, total: 0 }
      }
      storeStats[r.store_name].count++
      storeStats[r.store_name].total += r.total || 0
    })
    const topStores = Object.entries(storeStats)
      .map(([store, stats]) => ({ store, count: stats.count, total: stats.total }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    // --- NEW METRICS ---

    // Receipt pipeline breakdown
    const statusBreakdown = { pending: 0, processing: 0, completed: 0, failed: 0 }
    receiptsByStatusResult.data?.forEach((r: { status: string }) => {
      if (r.status in statusBreakdown) {
        statusBreakdown[r.status as keyof typeof statusBreakdown]++
      }
    })

    // Processing latency (avg time from created_at to updated_at for completed receipts)
    const processingTimes: number[] = []
    processingTimeResult.data?.forEach((r: { created_at: string; updated_at: string }) => {
      const created = new Date(r.created_at).getTime()
      const updated = new Date(r.updated_at).getTime()
      const diffMs = updated - created
      if (diffMs > 0 && diffMs < 600000) { // Only count reasonable times (< 10min)
        processingTimes.push(diffMs)
      }
    })
    processingTimes.sort((a, b) => a - b)
    const avgProcessingTimeMs = processingTimes.length > 0
      ? processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length
      : 0
    const p50ProcessingTimeMs = processingTimes.length > 0
      ? processingTimes[Math.floor(processingTimes.length * 0.5)]
      : 0
    const p95ProcessingTimeMs = processingTimes.length > 0
      ? processingTimes[Math.floor(processingTimes.length * 0.95)]
      : 0
    const p99ProcessingTimeMs = processingTimes.length > 0
      ? processingTimes[Math.floor(Math.min(processingTimes.length * 0.99, processingTimes.length - 1))]
      : 0

    // Confidence score distribution
    const confidenceDistribution = { high: 0, medium: 0, low: 0 }
    recentCompletedResult.data?.forEach((r: { confidence_score: number | null }) => {
      if (r.confidence_score === null) return
      if (r.confidence_score >= 0.8) confidenceDistribution.high++
      else if (r.confidence_score >= 0.5) confidenceDistribution.medium++
      else confidenceDistribution.low++
    })

    // Growth rates
    const receiptsPrevWeek = receiptsPrevWeekResult.count || 0
    const usersPrevWeek = usersPrevWeekResult.count || 0
    const receiptGrowthRate = receiptsPrevWeek > 0
      ? ((receiptsWeek - receiptsPrevWeek) / receiptsPrevWeek) * 100
      : receiptsWeek > 0 ? 100 : 0
    const userGrowthRate = usersPrevWeek > 0
      ? ((newUsers7d - usersPrevWeek) / usersPrevWeek) * 100
      : newUsers7d > 0 ? 100 : 0

    // Active users (DAU/WAU/MAU)
    const dauSet = new Set(activeUsersTodayResult.data?.map((r: { user_id: string }) => r.user_id) || [])
    const wauSet = new Set(activeUsersWeekResult.data?.map((r: { user_id: string }) => r.user_id) || [])
    const mauSet = new Set(activeUsersMonthResult.data?.map((r: { user_id: string }) => r.user_id) || [])
    const dau = dauSet.size
    const wau = wauSet.size
    const mau = mauSet.size

    // Stickiness ratio (DAU/MAU)
    const stickiness = mau > 0 ? (dau / mau) * 100 : 0

    // Deals metrics
    const totalDeals = totalDealsResult.count || 0
    const activeDeals = activeDealsResult.count || 0

    // Error rate (last 24h)
    const failedRecent24h = failedRecent24hResult.count || 0
    const totalRecent24h = totalRecent24hResult.count || 0
    const errorRate24h = totalRecent24h > 0 ? (failedRecent24h / totalRecent24h) * 100 : 0

    // Items per receipt
    const receiptItemCounts: Record<string, number> = {}
    receiptItemCountsResult.data?.forEach((item: { receipt_id: string }) => {
      receiptItemCounts[item.receipt_id] = (receiptItemCounts[item.receipt_id] || 0) + 1
    })
    const itemCounts = Object.values(receiptItemCounts)
    const avgItemsPerReceipt = itemCounts.length > 0
      ? itemCounts.reduce((a, b) => a + b, 0) / itemCounts.length
      : 0
    const maxItemsPerReceipt = itemCounts.length > 0 ? Math.max(...itemCounts) : 0

    // Queue depth (pending + processing)
    const queueDepth = statusBreakdown.pending + statusBreakdown.processing

    // API response time for this request
    const apiResponseTimeMs = Date.now() - requestStart

    return NextResponse.json({
      success: true,
      data: {
        adoption: {
          totalUsers,
          newUsers7d,
          newUsers30d,
          totalHouseholds,
          avgHouseholdSize: Math.round(avgHouseholdSize * 10) / 10,
          usersWithReceipts,
          usersWithReceiptsPercent: totalUsers > 0 ? Math.round((usersWithReceipts / totalUsers) * 100) : 0,
        },
        usage: {
          totalReceipts,
          receiptsToday,
          receiptsWeek,
          receiptsMonth,
          avgReceiptsPerUser: Math.round(avgReceiptsPerUser * 10) / 10,
          totalItems,
          uniqueStores,
          uniqueItems,
          totalGroceryLists,
        },
        financial: {
          totalSpendingTracked: Math.round(totalSpendingTracked * 100) / 100,
          avgReceiptTotal: Math.round(avgReceiptTotal * 100) / 100,
          largestReceipt: Math.round(largestReceipt * 100) / 100,
          topStores,
        },
        performance: {
          successRate: Math.round(successRate * 10) / 10,
          avgConfidenceScore: Math.round(avgConfidenceScore * 100) / 100,
          failedParses: failedCount,
        },
        pipeline: {
          statusBreakdown,
          queueDepth,
          avgProcessingTimeMs: Math.round(avgProcessingTimeMs),
          p50ProcessingTimeMs: Math.round(p50ProcessingTimeMs),
          p95ProcessingTimeMs: Math.round(p95ProcessingTimeMs),
          p99ProcessingTimeMs: Math.round(p99ProcessingTimeMs),
          confidenceDistribution,
          avgItemsPerReceipt: Math.round(avgItemsPerReceipt * 10) / 10,
          maxItemsPerReceipt,
        },
        scale: {
          dau,
          wau,
          mau,
          stickiness: Math.round(stickiness * 10) / 10,
          receiptGrowthRate: Math.round(receiptGrowthRate * 10) / 10,
          userGrowthRate: Math.round(userGrowthRate * 10) / 10,
          totalDeals,
          activeDeals,
          totalDataPoints: totalReceipts + totalItems + totalGroceryLists,
        },
        systemHealth: {
          errorRate24h: Math.round(errorRate24h * 10) / 10,
          failedRecent24h,
          totalRecent24h,
          apiResponseTimeMs,
        },
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Admin metrics error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch admin metrics' },
      { status: 500 }
    )
  }
}
