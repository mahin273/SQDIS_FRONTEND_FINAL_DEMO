import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Users,
  ArrowLeft,
  GitCommit,
  Bug,
  TrendingUp,
  TrendingDown,
  Crown,
  Plus,
  Trash2,
  FolderGit2,
  UserPlus,
  MoreVertical,
  Shield,
  Loader2,
  AlertTriangle,
  Award,
  Activity,
  GitPullRequest,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Avatar,
  Button,
  Modal,
  Input,
  Dropdown,
} from '@/components/ui'
import { ScoreGauge, TrendChart } from '@/components/charts'
import { cn, getScoreColor, getScoreLabel } from '@/lib/utils'
import { teamsService, projectsService, membersService, commitsService } from '@/services'
import { useOrganizationStore } from '@/stores/organizationStore'
import { useAuthStore } from '@/stores/authStore'
import { ProtectedButton, Protected } from '@/rbac/components'
import type { User, Project } from '@/types'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

interface TeamMember {
  id: string
  oderId: string
  user: User
  role: 'LEAD' | 'MEMBER'
  joinedAt: string
  dqs: number
  commits: number
}

interface TeamData {
  id: string
  name: string
  description?: string
  organizationId: string
  leadId?: string
  memberCount: number
  avgDqs: number
  createdAt: string
  trend?: number
  totalCommits?: number
  bugsFixes?: number
  coverage?: number
  reviewsCompleted?: number
  members?: TeamMember[]
}

interface RecentCommit {
  id: string
  message: string
  authorName: string
  classification?: string
  committedAt: string
  repository?: { name: string }
}


function AddMemberModal({
  isOpen,
  onClose,
  onAdd,
  availableUsers,
  isLoading,
}: {
  isOpen: boolean
  onClose: () => void
  onAdd: (userId: string) => void
  availableUsers: User[]
  isLoading?: boolean
}) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredUsers = availableUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Team Member" size="md">
      <div className="space-y-4">
        <Input
          type="text"
          placeholder="Search users..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500">
              {searchQuery ? 'No users found' : 'All organization members are already in this team'}
            </p>
          ) : (
            filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
              >
                <div className="flex items-center gap-3">
                  <Avatar src={user.avatarUrl} alt={user.name} size="sm" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{user.name}</p>
                    <p className="text-sm text-slate-500">{user.email}</p>
                  </div>
                </div>
                <Button size="sm" onClick={() => onAdd(user.id)}>
                  <Plus className="mr-1 h-4 w-4" />
                  Add
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  )
}

function AssignLeadModal({
  isOpen,
  onClose,
  onAssign,
  members,
  currentLeadId,
}: {
  isOpen: boolean
  onClose: () => void
  onAssign: (userId: string) => void
  members: TeamMember[]
  currentLeadId?: string
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Assign Team Lead" size="md">
      <div className="space-y-2">
        {members.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">No team members</p>
        ) : (
          members.map((member) => (
            <div
              key={member.id}
              className={cn(
                'flex items-center justify-between rounded-lg border p-3',
                member.user?.id === currentLeadId
                  ? 'border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/20'
                  : 'border-slate-200 dark:border-slate-700'
              )}
            >
              <div className="flex items-center gap-3">
                <Avatar src={member.user?.avatarUrl} alt={member.user?.name} size="sm" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {member.user?.name}
                    </p>
                    {member.user?.id === currentLeadId && (
                      <Badge variant="warning">Current Lead</Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-500">{member.user?.email}</p>
                </div>
              </div>
              {member.user?.id !== currentLeadId && (
                <Button size="sm" variant="outline" onClick={() => onAssign(member.user?.id)}>
                  <Crown className="mr-1 h-4 w-4" />
                  Assign
                </Button>
              )}
            </div>
          ))
        )}
      </div>
    </Modal>
  )
}

function CommitTypeBadge({ type }: { type: string }) {
  const variants: Record<string, 'success' | 'warning' | 'default' | 'secondary'> = {
    FEATURE: 'success',
    BUGFIX: 'warning',
    REFACTOR: 'default',
    DOCS: 'secondary',
    TEST: 'secondary',
  }
  return <Badge variant={variants[type] || 'secondary'}>{type}</Badge>
}


export function TeamDetailPage() {
  const { id: teamId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const currentOrganization = useOrganizationStore((s) => s.currentOrganization)
  const currentUser = useAuthStore((s) => s.user)
  
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false)
  const [isAssignLeadModalOpen, setIsAssignLeadModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  const [team, setTeam] = useState<TeamData | null>(null)
  const [members, setMembers] = useState<TeamMember[]>([])
  const [projects, setProjects] = useState<(Project & { sqs: number })[]>([])
  const [availableUsers, setAvailableUsers] = useState<User[]>([])
  const [recentCommits, setRecentCommits] = useState<RecentCommit[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [scoreHistory, setScoreHistory] = useState<{ date: string; value: number }[]>([])

  // Check if current user is the team lead
  const isTeamLead = currentUser && team && team.leadId === currentUser.id
  // Check if current user has admin/owner role
  const isAdminOrOwner = currentUser && (currentUser.role === 'ADMIN' || currentUser.role === 'OWNER')
  // User can manage team if they are team lead OR admin/owner
  const canManageTeam = isTeamLead || isAdminOrOwner

  useEffect(() => {
    if (teamId) {
      fetchTeamData()
    }
  }, [teamId])

  const fetchTeamData = async () => {
    try {
      setLoading(true)
      
      const teamData = await teamsService.getById(teamId!).catch(() => null)

      if (teamData) {
        // Get member IDs for fetching additional data
        const memberUserIds = (teamData.memberships || []).map((m: any) => m.user?.id || m.userId)
        
        // Fetch DQS scores and commits for each member
        const membersWithMetrics = await Promise.all(
          (teamData.memberships || []).map(async (membership: any) => {
            const userId = membership.user?.id || membership.userId
            const dqs = 0
            const commits = 0
            
            // We'll use the metrics from the team service instead of individual calls
            return {
              id: membership.id,
              oderId: membership.userId,
              user: membership.user,
              role: teamData.leadId === userId ? 'LEAD' : 'MEMBER',
              joinedAt: membership.joinedAt,
              dqs,
              commits,
            }
          })
        )

        // Fetch team metrics
        let totalCommits = 0
        let bugsFixes = 0
        let avgDqs = 0
        const coverage = 0
        const trend = 0

        try {
          const metrics = await teamsService.getMetrics(teamId!)
          totalCommits = metrics.totalCommits || 0
          bugsFixes = metrics.bugfixCommits || 0
          avgDqs = metrics.aggregatedDQS || 0
          
          // Update member metrics from the response
          if (metrics.memberMetrics) {
            metrics.memberMetrics.forEach((mm: any) => {
              const member = membersWithMetrics.find(m => m.user?.id === mm.userId)
              if (member) {
                member.dqs = mm.dqsScore || 0
                member.commits = mm.commitCount || 0
              }
            })
          }
        } catch {
          // Metrics not available
        }

        setTeam({
          ...teamData,
          memberCount: teamData._count?.memberships || membersWithMetrics.length,
          avgDqs,
          trend,
          totalCommits,
          bugsFixes,
          coverage,
          reviewsCompleted: 0,
        })
        
        setMembers(membersWithMetrics)
        
        // Fetch assigned projects
        const projectAssignments = teamData.projectAssignments || []
        const projectsWithSqs = projectAssignments.map((pa: any) => ({
          ...pa.project,
          sqs: 0,
          repositoryCount: 0,
        }))
        setProjects(projectsWithSqs)

        // Fetch recent commits from team members
        if (memberUserIds.length > 0) {
          try {
            const commitsData = await commitsService.getAll({ limit: 10 })
            const commitsArr = Array.isArray(commitsData) ? commitsData : (commitsData as any)?.items || []
            // Filter to team members only
            const teamCommits = commitsArr.filter((c: any) => 
              memberUserIds.includes(c.developerId) || memberUserIds.includes(c.authorId)
            ).slice(0, 10)
            setRecentCommits(teamCommits)
          } catch {
            // Commits not available
          }
        }

        // Generate mock score history for now
        const history: { date: string; value: number }[] = []
        const baseScore = avgDqs || 70
        for (let i = 30; i >= 0; i -= 5) {
          const date = new Date()
          date.setDate(date.getDate() - i)
          history.push({
            date: date.toISOString().split('T')[0],
            value: Math.max(0, Math.min(100, baseScore + (Math.random() - 0.5) * 10)),
          })
        }
        setScoreHistory(history)
      }
    } catch (err) {
      console.error('Failed to fetch team data:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchAvailableUsers = async () => {
    if (!currentOrganization?.id) return
    
    try {
      setLoadingUsers(true)
      const membersData = await membersService.getAll(currentOrganization.id)
      const allMembers = Array.isArray(membersData) ? membersData : (membersData as any)?.items || []
      
      // Filter out users already in the team
      const teamMemberIds = new Set(members.map(m => m.user?.id))
      const available = allMembers
        .filter((m: any) => !teamMemberIds.has(m.user?.id || m.userId))
        .map((m: any) => m.user || { id: m.userId, name: m.name, email: m.email })
      
      setAvailableUsers(available)
    } catch (err) {
      console.error('Failed to fetch available users:', err)
    } finally {
      setLoadingUsers(false)
    }
  }

  const handleOpenAddMember = () => {
    fetchAvailableUsers()
    setIsAddMemberModalOpen(true)
  }

  const handleAddMember = async (userId: string) => {
    try {
      await teamsService.addMember(teamId!, userId)
      await fetchTeamData()
      setIsAddMemberModalOpen(false)
    } catch (err) {
      console.error('Failed to add member:', err)
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    try {
      await teamsService.removeMember(teamId!, memberId)
      setMembers(members.filter((m) => m.id !== memberId))
    } catch (err) {
      console.error('Failed to remove member:', err)
    }
  }

  const handleAssignLead = async (userId: string) => {
    try {
      await teamsService.assignLead(teamId!, userId)
      setMembers(
        members.map((m) => ({
          ...m,
          role: m.user?.id === userId ? 'LEAD' : 'MEMBER',
        }))
      )
      if (team) {
        setTeam({ ...team, leadId: userId })
      }
      setIsAssignLeadModalOpen(false)
    } catch (err) {
      console.error('Failed to assign lead:', err)
    }
  }

  const handleDeleteTeam = async () => {
    try {
      setIsDeleting(true)
      await teamsService.delete(teamId!)
      navigate('/teams')
    } catch (err) {
      console.error('Failed to delete team:', err)
    } finally {
      setIsDeleting(false)
    }
  }

  const currentLead = members.find((m) => m.role === 'LEAD' || m.user?.id === team?.leadId)
  const sortedMembers = [...members].sort((a, b) => (b.dqs || 0) - (a.dqs || 0))

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    )
  }

  if (!team) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Users className="h-12 w-12 text-slate-300 dark:text-slate-600" />
        <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
          Team not found
        </h3>
        <Link to="/teams" className="mt-4 text-sm text-blue-600 hover:underline dark:text-blue-400">
          Back to Teams
        </Link>
      </div>
    )
  }


  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {/* Back button */}
      <motion.div variants={itemVariants}>
        <Link
          to="/teams"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Teams
        </Link>
      </motion.div>

      {/* Team Header */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
                <Users className="h-8 w-8" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{team.name}</h1>
                  <Badge variant="secondary">{members.length} members</Badge>
                  <Badge variant="secondary">{projects.length} projects</Badge>
                </div>
                {team.description && (
                  <p className="mt-1 text-slate-500 dark:text-slate-400">{team.description}</p>
                )}
                {currentLead && (
                  <div className="mt-3 flex items-center gap-2">
                    <Crown className="h-4 w-4 text-amber-500" />
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      Led by{' '}
                      <Link
                        to={`/developers/${currentLead.user?.id}`}
                        className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {currentLead.user?.name}
                      </Link>
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-4">
                <ScoreGauge score={team.avgDqs || 0} size="md" />
                <ProtectedButton
                  permission="team:delete"
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                  onClick={() => setIsDeleteModalOpen(true)}
                  disabled={!canManageTeam}
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  Delete
                </ProtectedButton>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card hover>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
                <GitCommit className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Total Commits</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{team.totalCommits || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900/30">
                <Bug className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Bugs Fixed</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{team.bugsFixes || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
                <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Avg Coverage</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{team.coverage || 0}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
                {(team.trend || 0) >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
                )}
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">DQS Trend</p>
                <p className={cn('text-xl font-bold', (team.trend || 0) >= 0 ? 'text-green-600' : 'text-red-600')}>
                  {(team.trend || 0) >= 0 ? '+' : ''}{team.trend || 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>


      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Team Members */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Team Members
              </CardTitle>
              <div className="flex gap-2">
                <ProtectedButton 
                  permission="team:manage"
                  size="sm" 
                  variant="outline" 
                  onClick={() => setIsAssignLeadModalOpen(true)}
                  disabled={!canManageTeam}
                >
                  <Crown className="mr-1 h-4 w-4" />
                  Assign Lead
                </ProtectedButton>
                <ProtectedButton 
                  permission="team:manage"
                  size="sm" 
                  onClick={handleOpenAddMember}
                  disabled={!canManageTeam}
                >
                  <UserPlus className="mr-1 h-4 w-4" />
                  Add Member
                </ProtectedButton>
              </div>
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Users className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No team members yet</p>
                  <ProtectedButton 
                    permission="team:manage"
                    className="mt-4" 
                    size="sm" 
                    onClick={handleOpenAddMember}
                    disabled={!canManageTeam}
                  >
                    <UserPlus className="mr-1 h-4 w-4" />
                    Add Member
                  </ProtectedButton>
                </div>
              ) : (
                <div className="space-y-3">
                  {members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar src={member.user?.avatarUrl} alt={member.user?.name} size="sm" />
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/developers/${member.user?.id}`}
                              className="font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                            >
                              {member.user?.name}
                            </Link>
                            {(member.role === 'LEAD' || member.user?.id === team?.leadId) && (
                              <Badge variant="warning">
                                <Crown className="mr-1 h-3 w-3" />
                                Lead
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-slate-500">{member.user?.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className={cn('font-bold', getScoreColor(member.dqs || 0))}>{member.dqs || 0}</p>
                          <p className="text-xs text-slate-500">DQS</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-slate-700 dark:text-slate-300">{member.commits || 0}</p>
                          <p className="text-xs text-slate-500">Commits</p>
                        </div>
                        <Dropdown
                          trigger={
                            <button className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                              <MoreVertical className="h-4 w-4 text-slate-500" />
                            </button>
                          }
                        >
                          <Link
                            to={`/developers/${member.user?.id}`}
                            className="block px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                          >
                            View Profile
                          </Link>
                          {member.user?.id !== team?.leadId && (
                            <Protected permission="team:manage">
                              <button
                                className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                                onClick={() => handleRemoveMember(member.id)}
                              >
                                <Trash2 className="mr-2 inline h-4 w-4" />
                                Remove
                              </button>
                            </Protected>
                          )}
                        </Dropdown>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Right Column */}
        <motion.div variants={itemVariants} className="space-y-6">
          {/* Team Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                Member Leaderboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sortedMembers.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">No members yet</p>
              ) : (
                <div className="space-y-3">
                  {sortedMembers.slice(0, 5).map((member, idx) => (
                    <div
                      key={member.id}
                      className={cn(
                        'flex items-center gap-3 rounded-lg p-3 transition-all',
                        idx === 0 
                          ? 'bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 dark:from-amber-900/20 dark:to-yellow-900/20 dark:border-amber-800' 
                          : idx === 1 
                          ? 'bg-gradient-to-r from-slate-50 to-gray-50 border border-slate-200 dark:from-slate-800/50 dark:to-gray-800/50 dark:border-slate-700'
                          : idx === 2
                          ? 'bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 dark:from-orange-900/20 dark:to-amber-900/20 dark:border-orange-800'
                          : 'bg-slate-50 border border-slate-100 dark:bg-slate-800/30 dark:border-slate-700'
                      )}
                    >
                      <div className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold shadow-sm',
                        idx === 0 ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-white' :
                        idx === 1 ? 'bg-gradient-to-br from-slate-300 to-gray-400 text-white' :
                        idx === 2 ? 'bg-gradient-to-br from-orange-400 to-amber-500 text-white' :
                        'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      )}>
                        {idx + 1}
                      </div>
                      <Avatar src={member.user?.avatarUrl} alt={member.user?.name} size="sm" />
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/developers/${member.user?.id}`}
                          className="font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400 truncate block"
                        >
                          {member.user?.name}
                        </Link>
                        <p className="text-xs text-slate-500">{member.commits || 0} commits</p>
                      </div>
                      <div className="text-right">
                        <p className={cn('text-lg font-bold', getScoreColor(member.dqs || 0))}>
                          {member.dqs || 0}
                        </p>
                        <p className="text-xs text-slate-500">DQS</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Assigned Projects */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderGit2 className="h-5 w-5" />
                Assigned Projects
              </CardTitle>
            </CardHeader>
            <CardContent>
              {projects.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">No projects assigned</p>
              ) : (
                <div className="space-y-2">
                  {projects.map((project) => (
                    <Link
                      key={project.id}
                      to={`/projects/${project.id}`}
                      className="block rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">{project.name}</p>
                          <p className="text-xs text-slate-500">{project.repositoryCount || 0} repos</p>
                        </div>
                        <div className="text-right">
                          <p className={cn('font-bold', getScoreColor(project.sqs))}>{project.sqs}</p>
                          <p className="text-xs text-slate-500">SQS</p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>


      {/* Bottom Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* DQS History Chart */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-500" />
                Team DQS History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {scoreHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <TrendingUp className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                    No score history available yet
                  </p>
                </div>
              ) : (
                <TrendChart data={scoreHistory} height={200} color="blue" />
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Activity */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-green-500" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentCommits.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <GitCommit className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                    No recent activity
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {recentCommits.map((commit) => (
                    <div key={commit.id} className="flex items-start gap-3">
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                        <GitCommit className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {commit.message}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-xs text-slate-500">{commit.authorName}</span>
                          {commit.repository?.name && (
                            <>
                              <span className="text-xs text-slate-400">•</span>
                              <span className="text-xs text-slate-500">{commit.repository.name}</span>
                            </>
                          )}
                          <span className="text-xs text-slate-400">•</span>
                          <span className="text-xs text-slate-500">
                            {new Date(commit.committedAt).toLocaleDateString()}
                          </span>
                          {commit.classification && <CommitTypeBadge type={commit.classification} />}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Modals */}
      <AddMemberModal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        onAdd={handleAddMember}
        availableUsers={availableUsers}
        isLoading={loadingUsers}
      />
      <AssignLeadModal
        isOpen={isAssignLeadModalOpen}
        onClose={() => setIsAssignLeadModalOpen(false)}
        onAssign={handleAssignLead}
        members={members}
        currentLeadId={team?.leadId}
      />
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete Team"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-red-100 p-2 dark:bg-red-900/30">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Are you sure you want to delete <span className="font-semibold">{team?.name}</span>? 
                This will remove all members and project assignments. This action cannot be undone.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteTeam} isLoading={isDeleting}>
              <Trash2 className="mr-1 h-4 w-4" />
              Delete Team
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
