'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Users,
  Plus,
  Copy,
  Check,
  Crown,
  Shield,
  User,
  MoreVertical,
  LogOut,
  Trash2,
  RefreshCw,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface HouseholdMember {
  id: string
  user_id: string
  role: 'owner' | 'admin' | 'member'
  joined_at: string
  user?: {
    full_name: string | null
    email: string
    avatar_url: string | null
  }
}

interface Household {
  id: string
  name: string
  created_by: string
  invite_code: string | null
  invite_expires_at: string | null
  members: HouseholdMember[]
}

export default function HouseholdPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [showLeaveDialog, setShowLeaveDialog] = useState(false)
  const [showRemoveDialog, setShowRemoveDialog] = useState<string | null>(null)
  const [isGeneratingCode, setIsGeneratingCode] = useState(false)

  useEffect(() => {
    fetchHousehold()
  }, [])

  const fetchHousehold = async () => {
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setCurrentUserId(user.id)

    // Get user's household membership
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: membership } = await (supabase as any)
      .from('household_members')
      .select('household_id')
      .eq('user_id', user.id)
      .single()

    if (membership?.household_id) {
      // Fetch household with members
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: householdData } = await (supabase as any)
        .from('households')
        .select(`
          *,
          members:household_members(
            id,
            user_id,
            role,
            joined_at
          )
        `)
        .eq('id', membership.household_id)
        .single()

      if (householdData) {
        // Fetch user details for each member
        const memberIds = householdData.members.map((m: HouseholdMember) => m.user_id)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: users } = await (supabase as any)
          .from('users')
          .select('id, full_name, email, avatar_url')
          .in('id', memberIds)

        const membersWithUsers = householdData.members.map((member: HouseholdMember) => ({
          ...member,
          user: users?.find((u: { id: string }) => u.id === member.user_id),
        }))

        setHousehold({
          ...householdData,
          members: membersWithUsers,
        })
      }
    }

    setIsLoading(false)
  }

  const copyInviteCode = async () => {
    if (household?.invite_code) {
      await navigator.clipboard.writeText(household.invite_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const generateNewInviteCode = async () => {
    if (!household) return
    setIsGeneratingCode(true)

    const supabase = createClient()
    const newCode = generateCode()
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7) // 7 days expiration

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('households')
      .update({
        invite_code: newCode,
        invite_expires_at: expiresAt.toISOString(),
      })
      .eq('id', household.id)

    if (!error) {
      setHousehold({
        ...household,
        invite_code: newCode,
        invite_expires_at: expiresAt.toISOString(),
      })
    }

    setIsGeneratingCode(false)
  }

  const leaveHousehold = async () => {
    if (!household || !currentUserId) return

    const supabase = createClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('household_members')
      .delete()
      .eq('household_id', household.id)
      .eq('user_id', currentUserId)

    setHousehold(null)
    setShowLeaveDialog(false)
  }

  const removeMember = async (memberId: string) => {
    if (!household) return

    const supabase = createClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('household_members')
      .delete()
      .eq('id', memberId)

    setHousehold({
      ...household,
      members: household.members.filter((m) => m.id !== memberId),
    })
    setShowRemoveDialog(null)
  }

  const currentUserRole = household?.members.find(
    (m) => m.user_id === currentUserId
  )?.role

  const canManageMembers = currentUserRole === 'owner' || currentUserRole === 'admin'
  const isOwner = currentUserRole === 'owner'

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-4 h-4 text-amber-500" />
      case 'admin':
        return <Shield className="w-4 h-4 text-blue-500" />
      default:
        return <User className="w-4 h-4 text-stone-400" />
    }
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'owner':
        return 'Owner'
      case 'admin':
        return 'Admin'
      default:
        return 'Member'
    }
  }

  const isInviteExpired = household?.invite_expires_at
    ? new Date(household.invite_expires_at) < new Date()
    : false

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="h-8 w-48 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
        <div className="h-64 bg-stone-100 dark:bg-stone-900 rounded-2xl animate-pulse" />
      </div>
    )
  }

  // No household - show create/join options
  if (!household) {
    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl text-stone-800 dark:text-stone-100 mb-6">
          Household
        </h1>

        <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800">
          <CardContent className="p-8">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <Users className="w-10 h-10 text-purple-600 dark:text-purple-400" />
              </div>

              <h2 className="font-[family-name:var(--font-display)] text-xl text-stone-800 dark:text-stone-100 mb-2">
                No Household Yet
              </h2>
              <p className="font-[family-name:var(--font-body)] text-stone-500 dark:text-stone-400 max-w-sm mx-auto mb-8">
                Create a household to share receipts and grocery lists with your family members.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/household/create">
                  <Button className="w-full sm:w-auto bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-[family-name:var(--font-body)] shadow-lg shadow-purple-500/25">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Household
                  </Button>
                </Link>
                <Link href="/household/join">
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto font-[family-name:var(--font-body)]"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Join Household
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl text-stone-800 dark:text-stone-100">
            {household.name}
          </h1>
          <p className="font-[family-name:var(--font-body)] text-sm text-stone-500 mt-1">
            {household.members.length} member{household.members.length !== 1 ? 's' : ''}
          </p>
        </div>

        {!isOwner && (
          <Button
            variant="outline"
            className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"
            onClick={() => setShowLeaveDialog(true)}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Leave
          </Button>
        )}
      </div>

      {/* Invite Code Card */}
      {canManageMembers && (
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-950/40 dark:to-purple-900/20 border-purple-200/50 dark:border-purple-800/30">
          <CardHeader className="pb-2">
            <CardTitle className="font-[family-name:var(--font-body)] text-sm font-medium text-purple-700 dark:text-purple-300">
              Invite Code
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                {household.invite_code && !isInviteExpired ? (
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-2xl font-bold text-purple-600 dark:text-purple-400 tracking-wider">
                      {household.invite_code}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-200/50"
                      onClick={copyInviteCode}
                    >
                      {copied ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                ) : (
                  <p className="font-[family-name:var(--font-body)] text-sm text-purple-600/70 dark:text-purple-400/70">
                    {isInviteExpired ? 'Invite code expired' : 'No active invite code'}
                  </p>
                )}
                {household.invite_expires_at && !isInviteExpired && (
                  <div className="flex items-center gap-1 mt-1 text-xs text-purple-500">
                    <Clock className="w-3 h-3" />
                    <span>
                      Expires{' '}
                      {new Date(household.invite_expires_at).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="border-purple-300 dark:border-purple-700 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/30"
                onClick={generateNewInviteCode}
                disabled={isGeneratingCode}
              >
                <RefreshCw
                  className={cn('w-4 h-4 mr-2', isGeneratingCode && 'animate-spin')}
                />
                {household.invite_code ? 'Regenerate' : 'Generate'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Members List */}
      <Card className="bg-white dark:bg-stone-900 border-stone-200/60 dark:border-stone-800">
        <CardHeader>
          <CardTitle className="font-[family-name:var(--font-display)] text-lg text-stone-800 dark:text-stone-100">
            Members
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {household.members
              .sort((a, b) => {
                const roleOrder = { owner: 0, admin: 1, member: 2 }
                return roleOrder[a.role] - roleOrder[b.role]
              })
              .map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-4 p-4 hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors"
                >
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center text-white font-medium">
                    {member.user?.full_name?.[0]?.toUpperCase() ||
                      member.user?.email?.[0]?.toUpperCase() ||
                      '?'}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-[family-name:var(--font-body)] font-medium text-stone-800 dark:text-stone-100 truncate">
                        {member.user?.full_name || member.user?.email || 'Unknown'}
                      </p>
                      {member.user_id === currentUserId && (
                        <span className="text-xs text-stone-400">(you)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {getRoleIcon(member.role)}
                      <span className="font-[family-name:var(--font-body)] text-xs text-stone-500">
                        {getRoleLabel(member.role)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  {canManageMembers &&
                    member.user_id !== currentUserId &&
                    member.role !== 'owner' && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="w-8 h-8">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="text-red-600 focus:text-red-600"
                            onClick={() => setShowRemoveDialog(member.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Remove Member
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Leave Dialog */}
      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-[family-name:var(--font-display)]">
              Leave Household?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-[family-name:var(--font-body)]">
              You will no longer have access to shared receipts and grocery lists.
              You can rejoin later with an invite code.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-[family-name:var(--font-body)]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={leaveHousehold}
              className="bg-red-600 hover:bg-red-700 font-[family-name:var(--font-body)]"
            >
              Leave Household
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove Member Dialog */}
      <AlertDialog
        open={!!showRemoveDialog}
        onOpenChange={() => setShowRemoveDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-[family-name:var(--font-display)]">
              Remove Member?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-[family-name:var(--font-body)]">
              This member will be removed from the household and lose access to
              shared data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-[family-name:var(--font-body)]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => showRemoveDialog && removeMember(showRemoveDialog)}
              className="bg-red-600 hover:bg-red-700 font-[family-name:var(--font-body)]"
            >
              Remove Member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}
