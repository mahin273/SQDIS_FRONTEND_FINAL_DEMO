import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  Search,
  UserPlus,
  Shield,
  Trash2,
  MoreVertical,
  Mail,
  Calendar,
  Crown,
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
  Modal,
  Dropdown,
} from '@/components/ui'
import { useOrganizationStore } from '@/stores/organizationStore'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'
import { membersService } from '@/services'
import type { OrganizationMember, UserRole } from '@/types'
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

const roleOptions: { value: UserRole; label: string }[] = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'TEAM_LEAD', label: 'Team Lead' },
  { value: 'DEVELOPER', label: 'Developer' },
  { value: 'VIEWER', label: 'Viewer' },
]

// Get available role options based on current user's role
function getAvailableRoleOptions(currentUserRole: UserRole | undefined): { value: UserRole; label: string }[] {
  // OWNER can assign any role including OWNER
  if (currentUserRole === 'OWNER') {
    return [
      { value: 'OWNER', label: 'Owner' },
      ...roleOptions,
    ]
  }
  
  // ADMIN cannot assign OWNER role
  return roleOptions
}

function RoleBadge({ role }: { role: UserRole }) {
  const variants: Record<UserRole, 'default' | 'secondary' | 'success' | 'warning'> = {
    OWNER: 'success',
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


function InviteMemberModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (email: string, role: UserRole) => void
}) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<UserRole>('DEVELOPER')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { user } = useAuthStore()
  
  // Get available roles based on current user's role
  const availableRoles = getAvailableRoleOptions(user?.role)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email.trim()) {
      setError('Email is required')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address')
      return
    }

    // Validate ADMIN cannot assign OWNER role
    if (user?.role === 'ADMIN' && role === 'OWNER') {
      setError('Only organization owners can assign the OWNER role')
      return
    }

    setIsLoading(true)
    try {
      await onSubmit(email, role)
      setEmail('')
      setRole('DEVELOPER')
      onClose()
    } catch {
      setError('Failed to send invitation')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setEmail('')
    setRole('DEVELOPER')
    setError('')
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Invite Member"
      description="Send an invitation to join your organization"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Email Address *
          </label>
          <Input
            type="email"
            placeholder="colleague@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail className="h-4 w-4" />}
            error={error}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className={cn(
              'flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
              'border-slate-200 placeholder:text-slate-400',
              'focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20',
              'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            )}
          >
            {availableRoles.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            The invitation will expire in 7 days
          </p>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading}>
            <UserPlus className="mr-2 h-4 w-4" />
            Send Invitation
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function ChangeRoleModal({
  isOpen,
  onClose,
  member,
  onSubmit,
}: {
  isOpen: boolean
  onClose: () => void
  member: OrganizationMember | null
  onSubmit: (memberId: string, role: UserRole) => void
}) {
  const [role, setRole] = useState<UserRole>(member?.role || 'DEVELOPER')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const { user } = useAuthStore()
  
  // Get available roles based on current user's role
  const availableRoles = getAvailableRoleOptions(user?.role)
  
  // Check if current user can change to/from OWNER role
  const canChangeOwnerRole = user?.role === 'OWNER'
  const isChangingOwnerRole = member?.role === 'OWNER' || role === 'OWNER'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!member) return
    
    // Validate ADMIN cannot change to/from OWNER role
    if (!canChangeOwnerRole && isChangingOwnerRole) {
      setError('Only organization owners can assign or change the OWNER role')
      return
    }

    setIsLoading(true)
    setError('')
    try {
      await onSubmit(member.id, role)
      onClose()
    } catch (err) {
      setError('Failed to update role')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Change Role"
      description={`Update role for ${member?.user.name}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className={cn(
              'flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
              'border-slate-200',
              'focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20',
              'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            )}
          >
            {availableRoles.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {error && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading}>
            <Shield className="mr-2 h-4 w-4" />
            Update Role
          </Button>
        </div>
      </form>
    </Modal>
  )
}


export function MembersPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<OrganizationMember | null>(null)
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [loading, setLoading] = useState(true)
  const { currentOrganization } = useOrganizationStore()
  const { user } = useAuthStore()

  const isAdmin = user?.role === 'ADMIN'

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        setLoading(true)
        const data = await membersService.getAll()
        const membersList = Array.isArray(data) ? data : (data.data || data.members || [])
        setMembers(membersList)
      } catch (err) {
        console.error('Failed to fetch members:', err)
        setMembers([])
      } finally {
        setLoading(false)
      }
    }
    fetchMembers()
  }, [])

  const filteredMembers = useMemo(() => {
    return members.filter(
      (member) =>
        member.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [searchQuery, members])

  const handleInviteMember = async (email: string, role: UserRole) => {
    console.log('Inviting member:', email, role)
    // API call would go here
  }

  const handleChangeRole = async (memberId: string, role: UserRole) => {
    console.log('Changing role:', memberId, role)
    // API call would go here
  }

  const handleRemoveMember = async (memberId: string) => {
    console.log('Removing member:', memberId)
    // API call would go here
  }

  const openRoleModal = (member: OrganizationMember) => {
    setSelectedMember(member)
    setIsRoleModalOpen(true)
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
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Members</h1>
            <p className="text-slate-500 dark:text-slate-400">
              Manage organization members and roles
            </p>
          </div>
        </div>
        <ProtectedButton 
          onClick={() => setIsInviteModalOpen(true)}
          permission="member:invite"
        >
          <UserPlus className="mr-2 h-4 w-4" />
          Invite Member
        </ProtectedButton>
      </motion.div>

      {/* Search */}
      <motion.div variants={itemVariants}>
        <Input
          type="text"
          placeholder="Search members by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={<Search className="h-4 w-4" />}
          className="max-w-md"
        />
      </motion.div>

      {/* Members List */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Organization Members ({filteredMembers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredMembers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Users className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                  No members found
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {searchQuery ? 'Try adjusting your search' : 'Invite members to get started'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-4 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-sm font-medium text-white">
                        {member.user.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {member.user.name}
                          </span>
                          <RoleBadge role={member.role} />
                          {member.userId === user?.id && (
                            <Badge variant="secondary">You</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {member.user.email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Joined {new Date(member.joinedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    {isAdmin && member.userId !== user?.id && (
                      <Dropdown
                        trigger={
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        }
                      >
                        <ProtectedButton
                          variant="ghost"
                          className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 justify-start rounded-none"
                          onClick={() => openRoleModal(member)}
                          permission="member:edit"
                        >
                          <Shield className="h-4 w-4" />
                          Change Role
                        </ProtectedButton>
                        <ProtectedButton
                          variant="ghost"
                          className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 justify-start rounded-none"
                          onClick={() => handleRemoveMember(member.id)}
                          permission="member:delete"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove Member
                        </ProtectedButton>
                      </Dropdown>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Modals */}
      <InviteMemberModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        onSubmit={handleInviteMember}
      />
      <ChangeRoleModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        member={selectedMember}
        onSubmit={handleChangeRole}
      />
    </motion.div>
  )
}
