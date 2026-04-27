import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Users,
  Plus,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Crown,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, Input, Textarea, Button, Dropdown, Modal } from '@/components/ui'
import { cn, getScoreColor, getScoreLabel } from '@/lib/utils'
import type { Team } from '@/types'
import { teamsService } from '@/services'
import { useOrganizationStore } from '@/stores/organizationStore'
import { ProtectedButton } from '@/rbac/components/ProtectedButton'

// Animation variants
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

// Extended team type
type ExtendedTeam = Team & { trend?: number; projectCount?: number; commits?: number }

type SortField = 'name' | 'memberCount' | 'avgDqs' | 'commits'
type SortDirection = 'asc' | 'desc'

interface CreateTeamFormData {
  name: string
  description: string
}

function TeamCard({ team }: { team: ExtendedTeam }) {
  return (
    <Link to={`/teams/${team.id}`}>
      <Card hover className="h-full">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {team.name}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {team.memberCount} members
                </p>
              </div>
            </div>
            {team.leadId && (
              <div className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                <Crown className="h-3 w-3" />
                Lead
              </div>
            )}
          </div>

          {team.description && (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
              {team.description}
            </p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className={cn('text-2xl font-bold', getScoreColor(team.avgDqs))}>
                {team.avgDqs}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Avg DQS</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                {team.projectCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Projects</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                {team.commits}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Commits</div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className={cn('text-sm font-medium', getScoreColor(team.avgDqs))}>
              {getScoreLabel(team.avgDqs)}
            </span>
            <div className="flex items-center gap-1 text-sm">
              {team.trend >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
              <span className={team.trend >= 0 ? 'text-green-500' : 'text-red-500'}>
                {team.trend >= 0 ? '+' : ''}{team.trend}%
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

function CreateTeamModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  error,
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateTeamFormData) => Promise<void>
  isLoading?: boolean
  error?: string | null
}) {
  const [formData, setFormData] = useState<CreateTeamFormData>({
    name: '',
    description: '',
  })
  const [validationErrors, setValidationErrors] = useState<Partial<CreateTeamFormData>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Partial<CreateTeamFormData> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Team name is required'
    } else if (formData.name.length < 2) {
      newErrors.name = 'Team name must be at least 2 characters'
    }

    if (Object.keys(newErrors).length > 0) {
      setValidationErrors(newErrors)
      return
    }

    setValidationErrors({})
    await onSubmit(formData)
  }

  const handleClose = () => {
    setFormData({ name: '', description: '' })
    setValidationErrors({})
    onClose()
  }

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({ name: '', description: '' })
      setValidationErrors({})
    }
  }, [isOpen])

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Team"
      description="Add a new team to your organization"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
            {error}
          </div>
        )}
        
        <div>
          <label htmlFor="team-name" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Team Name *
          </label>
          <Input
            id="team-name"
            type="text"
            placeholder="Enter team name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={validationErrors.name}
          />
        </div>

        <div>
          <label htmlFor="team-description" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Description
          </label>
          <Textarea
            id="team-description"
            placeholder="Enter team description (optional)"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading}>
            <Plus className="mr-2 h-4 w-4" />
            Create Team
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function TeamsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('avgDqs')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [teams, setTeams] = useState<ExtendedTeam[]>([])
  const [loading, setLoading] = useState(true)
  const currentOrganization = useOrganizationStore((s) => s.currentOrganization)
  const [createPending, setCreatePending] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTeams = async () => {
      if (!currentOrganization?.id) {
        setTeams([])
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const data = await teamsService.getAll({ organizationId: currentOrganization.id })
        const items = Array.isArray((data as any)?.items)
          ? (data as any).items
          : Array.isArray(data)
          ? data
          : []
        setTeams(
          items.map((t: any) => ({
            ...t,
            memberCount: t.memberCount ?? t._count?.memberships ?? 0,
            projectCount: t.projectCount ?? t._count?.projectAssignments ?? 0,
            avgDqs: t.avgDqs ?? 0,
            trend: t.trend ?? 0,
            commits: t.commits ?? 0,
          }))
        )
      } catch (err) {
        console.error('Failed to fetch teams:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchTeams()
  }, [currentOrganization?.id])

  const filteredAndSortedTeams = useMemo(() => {
    return teams
      .filter((team) =>
        team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        team.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => {
        let aVal: string | number = a[sortField]
        let bVal: string | number = b[sortField]
        
        if (typeof aVal === 'string') {
          aVal = aVal.toLowerCase()
          bVal = (bVal as string).toLowerCase()
          return sortDirection === 'asc' 
            ? aVal.localeCompare(bVal as string)
            : (bVal as string).localeCompare(aVal)
        }
        
        return sortDirection === 'asc' 
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number)
      })
  }, [teams, searchQuery, sortField, sortDirection])

  const handleCreateTeam = async (data: CreateTeamFormData) => {
    if (!currentOrganization?.id) {
      setCreateError('Select an organization first to create a team.')
      return
    }
    try {
      setCreatePending(true)
      setCreateError(null)
      await teamsService.create({
        name: data.name,
        description: data.description,
      })
      const refreshed = await teamsService.getAll({ organizationId: currentOrganization.id })
      const items = Array.isArray((refreshed as any)?.items)
        ? (refreshed as any).items
        : Array.isArray(refreshed)
        ? refreshed
        : []
      setTeams(
        items.map((t: any) => ({
          ...t,
          memberCount: t.memberCount ?? t._count?.memberships ?? 0,
          projectCount: t.projectCount ?? t._count?.projectAssignments ?? 0,
          avgDqs: t.avgDqs ?? 0,
          trend: t.trend ?? 0,
          commits: t.commits ?? 0,
        }))
      )
      setIsCreateModalOpen(false)
    } catch (err: any) {
      console.error('Failed to create team:', err)
      setCreateError(err?.message || 'Failed to create team. Please try again.')
    } finally {
      setCreatePending(false)
    }
  }

  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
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
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Teams</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Manage and monitor your organization's teams
          </p>
        </div>
        <ProtectedButton permission="team:create" onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Team
        </ProtectedButton>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <Input
            type="text"
            placeholder="Search teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="h-4 w-4" />}
            className="max-w-sm"
          />
        </div>
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Sort by: {sortField === 'avgDqs' ? 'DQS' : sortField === 'memberCount' ? 'Members' : sortField === 'commits' ? 'Commits' : 'Name'}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('avgDqs')}
          >
            DQS Score
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('memberCount')}
          >
            Member Count
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('commits')}
          >
            Commits
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('name')}
          >
            Name
          </button>
        </Dropdown>
      </motion.div>

      {/* Team Grid */}
      <motion.div variants={itemVariants}>
        {loading ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                Loading teams...
              </h3>
            </CardContent>
          </Card>
        ) : filteredAndSortedTeams.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                No teams found
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery
                  ? 'Try adjusting your search query'
                  : 'Create your first team to get started'}
              </p>
              {!searchQuery && (
                <ProtectedButton permission="team:create" className="mt-4" onClick={() => setIsCreateModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Team
                </ProtectedButton>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAndSortedTeams.map((team, index) => (
              <motion.div
                key={team.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <TeamCard team={team} />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Create Team Modal */}
      <CreateTeamModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false)
          setCreateError(null)
        }}
        onSubmit={handleCreateTeam}
        isLoading={createPending}
        error={createError}
      />
    </motion.div>
  )
}
