import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Mail,
  Search,
  UserPlus,
  Clock,
  RefreshCw,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Button,
  Badge,
} from '@/components/ui'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'
import { membersService } from '@/services'
import type { UserRole } from '@/types'
import { ProtectedButton } from '@/rbac'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

interface Invitation {
  id: string
  email: string
  role: UserRole
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED'
  createdAt: string
  expiresAt: string
}

function StatusBadge({ status }: { status: Invitation['status'] }) {
  const config = {
    PENDING: { variant: 'warning' as const, icon: Clock, label: 'Pending' },
    ACCEPTED: { variant: 'success' as const, icon: CheckCircle, label: 'Accepted' },
    EXPIRED: { variant: 'secondary' as const, icon: XCircle, label: 'Expired' },
  }

  const { variant, icon: Icon, label } = config[status]

  return (
    <Badge variant={variant} className="flex items-center gap-1">
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  )
}

function RoleBadge({ role }: { role: UserRole }) {
  const variants: Record<UserRole, 'default' | 'secondary' | 'success' | 'warning'> = {
    ADMIN: 'default',
    TEAM_LEAD: 'warning',
    DEVELOPER: 'secondary',
    VIEWER: 'secondary',
  }

  return (
    <Badge variant={variants[role]}>
      {role.replace('_', ' ')}
    </Badge>
  )
}

export function InvitationsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | Invitation['status']>('all')
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuthStore()

  const isAdmin = user?.role === 'ADMIN'

  useEffect(() => {
    const fetchInvitations = async () => {
      try {
        setLoading(true)
        const data = await membersService.getInvitations()
        const invList = Array.isArray(data) ? data : (data.data || data.invitations || [])
        setInvitations(invList)
      } catch (err) {
        console.error('Failed to fetch invitations:', err)
        setInvitations([])
      } finally {
        setLoading(false)
      }
    }
    fetchInvitations()
  }, [])

  const filteredInvitations = useMemo(() => {
    return invitations.filter((invitation) => {
      const matchesSearch = invitation.email.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || invitation.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [searchQuery, statusFilter, invitations])

  const pendingCount = invitations.filter((i) => i.status === 'PENDING').length
  const acceptedCount = invitations.filter((i) => i.status === 'ACCEPTED').length
  const expiredCount = invitations.filter((i) => i.status === 'EXPIRED').length

  const handleResendInvitation = async (invitationId: string) => {
    console.log('Resending invitation:', invitationId)
    // API call would go here
  }

  const handleCancelInvitation = async (invitationId: string) => {
    console.log('Canceling invitation:', invitationId)
    // API call would go here
  }

  const getDaysRemaining = (expiresAt: string) => {
    const now = new Date()
    const expiry = new Date(expiresAt)
    const diff = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return diff
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
            <Mail className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Invitations</h1>
            <p className="text-slate-500 dark:text-slate-400">
              Manage pending organization invitations
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{pendingCount}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{acceptedCount}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Accepted</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
              <XCircle className="h-5 w-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{expiredCount}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Expired</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <Input
          type="text"
          placeholder="Search by email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={<Search className="h-4 w-4" />}
          className="max-w-sm"
        />
        <div className="flex gap-2">
          {(['all', 'PENDING', 'ACCEPTED', 'EXPIRED'] as const).map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(status)}
            >
              {status === 'all' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()}
            </Button>
          ))}
        </div>
      </motion.div>

      {/* Invitations List */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Invitations ({filteredInvitations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredInvitations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Mail className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                  No invitations found
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {searchQuery || statusFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'No invitations have been sent yet'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredInvitations.map((invitation) => {
                  const daysRemaining = getDaysRemaining(invitation.expiresAt)
                  const isExpiringSoon = invitation.status === 'PENDING' && daysRemaining <= 2

                  return (
                    <div
                      key={invitation.id}
                      className={cn(
                        'flex items-center justify-between rounded-lg border p-4 transition-colors',
                        invitation.status === 'EXPIRED'
                          ? 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50'
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-purple-600 text-sm font-medium text-white">
                          {invitation.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {invitation.email}
                            </span>
                            <StatusBadge status={invitation.status} />
                            <RoleBadge role={invitation.role} />
                          </div>
                          <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                            <span>Sent {new Date(invitation.createdAt).toLocaleDateString()}</span>
                            {invitation.status === 'PENDING' && (
                              <span className={cn('flex items-center gap-1', isExpiringSoon && 'text-amber-600 dark:text-amber-400')}>
                                {isExpiringSoon && <AlertCircle className="h-3 w-3" />}
                                {daysRemaining > 0 ? `Expires in ${daysRemaining} days` : 'Expires today'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {isAdmin && invitation.status === 'PENDING' && (
                        <div className="flex items-center gap-2">
                          <ProtectedButton
                            variant="outline"
                            size="sm"
                            onClick={() => handleResendInvitation(invitation.id)}
                            permission="member:invite"
                          >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Resend
                          </ProtectedButton>
                          <ProtectedButton
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                            onClick={() => handleCancelInvitation(invitation.id)}
                            permission="member:invite"
                          >
                            <Trash2 className="h-4 w-4" />
                          </ProtectedButton>
                        </div>
                      )}
                      {isAdmin && invitation.status === 'EXPIRED' && (
                        <ProtectedButton
                          variant="outline"
                          size="sm"
                          onClick={() => handleResendInvitation(invitation.id)}
                          permission="member:invite"
                        >
                          <RefreshCw className="mr-2 h-4 w-4" />
                          Resend
                        </ProtectedButton>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
