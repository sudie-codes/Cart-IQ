'use client'

import {
  Users,
  Receipt,
  ShoppingCart,
  Store,
  DollarSign,
  Home,
  Package,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Activity,
  Tag,
  Database,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AdminMetrics } from './mission-control'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  iconBgClass?: string
  iconColorClass?: string
  trend?: { value: number; label: string }
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconBgClass = 'bg-emerald-500/20',
  iconColorClass = 'text-emerald-400',
  trend,
}: StatCardProps) {
  return (
    <div className="p-4 rounded-xl bg-stone-800/50 border border-stone-700/50 hover:bg-stone-800/70 transition-colors">
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <p className="font-[family-name:var(--font-body)] text-xs text-stone-400 truncate">
            {title}
          </p>
          <p className="font-[family-name:var(--font-display)] text-xl sm:text-2xl text-white mt-1">
            {value}
          </p>
          {subtitle && (
            <p className="font-[family-name:var(--font-body)] text-xs text-stone-500 mt-1">
              {subtitle}
            </p>
          )}
          {trend && (
            <div className="flex items-center gap-1 mt-1">
              {trend.value >= 0 ? (
                <TrendingUp className="w-3 h-3 text-emerald-400" />
              ) : (
                <TrendingDown className="w-3 h-3 text-red-400" />
              )}
              <span className={cn(
                'font-[family-name:var(--font-body)] text-xs',
                trend.value >= 0 ? 'text-emerald-400' : 'text-red-400'
              )}>
                {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
              </span>
            </div>
          )}
        </div>
        <div
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ml-2',
            iconBgClass
          )}
        >
          <div className={iconColorClass}>{icon}</div>
        </div>
      </div>
    </div>
  )
}

interface AdminStatsProps {
  metrics: AdminMetrics
}

export function AdminStats({ metrics }: AdminStatsProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toLocaleString()
  }

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`
    if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}K`
    return `$${amount.toFixed(0)}`
  }

  return (
    <div className="space-y-4">
      {/* Row 1: Primary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          title="Total Users"
          value={formatNumber(metrics.adoption.totalUsers)}
          subtitle={`+${metrics.adoption.newUsers7d} this week`}
          icon={<Users className="w-5 h-5" />}
          iconBgClass="bg-blue-500/20"
          iconColorClass="text-blue-400"
          trend={metrics.scale.userGrowthRate !== 0 ? { value: metrics.scale.userGrowthRate, label: 'WoW' } : undefined}
        />
        <StatCard
          title="Total Receipts"
          value={formatNumber(metrics.usage.totalReceipts)}
          subtitle={`+${metrics.usage.receiptsWeek} this week`}
          icon={<Receipt className="w-5 h-5" />}
          iconBgClass="bg-emerald-500/20"
          iconColorClass="text-emerald-400"
          trend={metrics.scale.receiptGrowthRate !== 0 ? { value: metrics.scale.receiptGrowthRate, label: 'WoW' } : undefined}
        />
        <StatCard
          title="Total Items"
          value={formatNumber(metrics.usage.totalItems)}
          subtitle={`${formatNumber(metrics.usage.uniqueItems)} unique`}
          icon={<Package className="w-5 h-5" />}
          iconBgClass="bg-purple-500/20"
          iconColorClass="text-purple-400"
        />
        <StatCard
          title="Unique Stores"
          value={formatNumber(metrics.usage.uniqueStores)}
          icon={<Store className="w-5 h-5" />}
          iconBgClass="bg-amber-500/20"
          iconColorClass="text-amber-400"
        />
      </div>

      {/* Row 2: Secondary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          title="Households"
          value={formatNumber(metrics.adoption.totalHouseholds)}
          subtitle={`~${metrics.adoption.avgHouseholdSize} members avg`}
          icon={<Home className="w-5 h-5" />}
          iconBgClass="bg-pink-500/20"
          iconColorClass="text-pink-400"
        />
        <StatCard
          title="Grocery Lists"
          value={formatNumber(metrics.usage.totalGroceryLists)}
          icon={<ShoppingCart className="w-5 h-5" />}
          iconBgClass="bg-cyan-500/20"
          iconColorClass="text-cyan-400"
        />
        <StatCard
          title="Total Tracked"
          value={formatCurrency(metrics.financial.totalSpendingTracked)}
          subtitle={`Avg ${formatCurrency(metrics.financial.avgReceiptTotal)}/receipt`}
          icon={<DollarSign className="w-5 h-5" />}
          iconBgClass="bg-green-500/20"
          iconColorClass="text-green-400"
        />
        <StatCard
          title="AI Success Rate"
          value={`${metrics.performance.successRate}%`}
          subtitle={`${metrics.performance.failedParses} failed`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          iconBgClass="bg-teal-500/20"
          iconColorClass="text-teal-400"
        />
      </div>

      {/* Row 3: Scale & engagement metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          title="DAU / WAU / MAU"
          value={`${metrics.scale.dau} / ${metrics.scale.wau} / ${metrics.scale.mau}`}
          subtitle={`${metrics.scale.stickiness}% stickiness`}
          icon={<Activity className="w-5 h-5" />}
          iconBgClass="bg-indigo-500/20"
          iconColorClass="text-indigo-400"
        />
        <StatCard
          title="Users with Receipts"
          value={`${metrics.adoption.usersWithReceiptsPercent}%`}
          subtitle={`${metrics.adoption.usersWithReceipts} users`}
          icon={<TrendingUp className="w-5 h-5" />}
          iconBgClass="bg-orange-500/20"
          iconColorClass="text-orange-400"
        />
        <StatCard
          title="Active Deals"
          value={formatNumber(metrics.scale.activeDeals)}
          subtitle={`${formatNumber(metrics.scale.totalDeals)} total`}
          icon={<Tag className="w-5 h-5" />}
          iconBgClass="bg-rose-500/20"
          iconColorClass="text-rose-400"
        />
        <StatCard
          title="Data Points"
          value={formatNumber(metrics.scale.totalDataPoints)}
          subtitle={`${formatNumber(metrics.usage.avgReceiptsPerUser)} receipts/user`}
          icon={<Database className="w-5 h-5" />}
          iconBgClass="bg-lime-500/20"
          iconColorClass="text-lime-400"
        />
      </div>
    </div>
  )
}

export function AdminStatsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-xl bg-stone-800/50 border border-stone-700/50 animate-pulse"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-16 bg-stone-700 rounded" />
                <div className="h-6 w-20 bg-stone-700 rounded" />
                <div className="h-2 w-12 bg-stone-700/50 rounded" />
              </div>
              <div className="w-10 h-10 bg-stone-700 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-xl bg-stone-800/50 border border-stone-700/50 animate-pulse"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-16 bg-stone-700 rounded" />
                <div className="h-6 w-20 bg-stone-700 rounded" />
              </div>
              <div className="w-10 h-10 bg-stone-700 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-xl bg-stone-800/50 border border-stone-700/50 animate-pulse"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-16 bg-stone-700 rounded" />
                <div className="h-6 w-20 bg-stone-700 rounded" />
              </div>
              <div className="w-10 h-10 bg-stone-700 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
