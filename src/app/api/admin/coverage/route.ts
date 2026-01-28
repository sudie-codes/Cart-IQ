import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { readFile } from 'fs/promises'
import { join } from 'path'

// Helper to check if user is admin
function isAdmin(email: string | undefined): boolean {
  if (!email) return false
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase())
  return adminEmails.includes(email.toLowerCase())
}

interface CoverageSummary {
  total: {
    lines: { total: number; covered: number; pct: number }
    statements: { total: number; covered: number; pct: number }
    functions: { total: number; covered: number; pct: number }
    branches: { total: number; covered: number; pct: number }
  }
  [key: string]: {
    lines: { total: number; covered: number; pct: number }
    statements: { total: number; covered: number; pct: number }
    functions: { total: number; covered: number; pct: number }
    branches: { total: number; covered: number; pct: number }
  }
}

export async function GET() {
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

    // Try to read coverage summary
    try {
      const coveragePath = join(process.cwd(), 'coverage', 'coverage-summary.json')
      const coverageData = await readFile(coveragePath, 'utf-8')
      const coverage: CoverageSummary = JSON.parse(coverageData)

      const total = coverage.total

      // Count files by category
      const fileCategories: Record<string, number> = {
        components: 0,
        lib: 0,
        api: 0,
        other: 0,
      }

      Object.keys(coverage).forEach(key => {
        if (key === 'total') return
        if (key.includes('/components/')) fileCategories.components++
        else if (key.includes('/lib/')) fileCategories.lib++
        else if (key.includes('/api/')) fileCategories.api++
        else fileCategories.other++
      })

      return NextResponse.json({
        success: true,
        data: {
          coverage: {
            lines: total.lines.pct,
            statements: total.statements.pct,
            functions: total.functions.pct,
            branches: total.branches.pct,
          },
          counts: {
            totalFiles: Object.keys(coverage).length - 1, // Exclude 'total'
            coveredLines: total.lines.covered,
            totalLines: total.lines.total,
            coveredFunctions: total.functions.covered,
            totalFunctions: total.functions.total,
          },
          categories: fileCategories,
          lastUpdated: new Date().toISOString(),
        },
      })
    } catch {
      // Coverage file not found - return placeholder data
      return NextResponse.json({
        success: true,
        data: {
          coverage: {
            lines: 0,
            statements: 0,
            functions: 0,
            branches: 0,
          },
          counts: {
            totalFiles: 0,
            coveredLines: 0,
            totalLines: 0,
            coveredFunctions: 0,
            totalFunctions: 0,
          },
          categories: {
            components: 0,
            lib: 0,
            api: 0,
            other: 0,
          },
          lastUpdated: null,
          message: 'Run npm run test:coverage to generate coverage data',
        },
      })
    }
  } catch (error) {
    console.error('Coverage API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch coverage data' },
      { status: 500 }
    )
  }
}
