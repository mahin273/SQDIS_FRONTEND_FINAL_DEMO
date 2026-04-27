import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FolderKanban,
  ArrowLeft,
  GitBranch,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Plus,
  Trash2,
  Users,
  MoreVertical,
  Shield,
  GitCommit,
  Bug,
  Code,
  FileText,
  TestTube,
  Wrench,
  Activity,
  Clock,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Modal,
  Input,
  Dropdown,
  Avatar,
} from '@/components/ui'
import { ScoreGauge, TrendChart } from '@/components/charts'
import { cn, getScoreColor, getScoreLabel } from '@/lib/utils'

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'just now'
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours}h ago`
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `${diffInDays}d ago`
  const diffInWeeks = Math.floor(diffInDays / 7)
  if (diffInWeeks < 4) return `${diffInWeeks}w ago`
  const diffInMonths = Math.floor(diffInDays / 30)
  if (diffInMonths < 12) return `${diffInMonths}mo ago`
  return `${Math.floor(diffInDays / 365)}y ago`
}
import { projectsService, teamsService, repositoriesService, scoresService } from '@/services'
import { useOrganizationStore } from '@/stores/organizationStore'
import { Protected } from '@/rbac/components'
import type { Repository, Team, RiskyModule } from '@/types'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

interface Project {
  id: string
  name: string
  description?: string
  sqs: number
  trend: number
  totalCommits: number
  bugsFixes: number
  coverage: number
  repositories: (Repository & { commits?: number; coverage?: number })[]
  teams: (Team & { dqs?: number })[]
}

interface ProjectMetrics {
  totalCommits: number
  bugfixCommits: number
  featureCommits: number
  refactorCommits: number
  testCommits: number
  docsCommits: number
  coverage: number
  technicalDebt: {
    total: number
    todo: number
    fixme: number
    hack: number
    xxx: number
  }
  recentActivity: RecentCommit[]
  commitTrend: { date: string; commits: number }[]
}

interface RecentCommit {
  id: string
  sha: string
  message: string
  authorName: string
  classification?: string
  committedAt: string
  linesAdded: number
  linesDeleted: number
  repository?: { name: string }
  developer?: { id: string; name: string; avatarUrl?: string }
}

interface DebtItem {
  id: string
  markerType: string
  content: string
  filePath: string
  lineNumber: number
  createdAt: string
  repository?: { name: string }
  author?: { id: string; name: string; avatarUrl?: string }
}

interface ScoreHistory {
  date: string
  value: number
}

function getRiskBadgeVariant(riskLevel: string): 'danger' | 'warning' | 'secondary' {
  switch (riskLevel) {
    case 'HIGH': return 'danger'
    case 'MEDIUM': return 'warning'
    default: return 'secondary'
  }
}

function getDebtBadgeVariant(type: string): 'danger' | 'warning' | 'secondary' | 'default' {
  switch (type) {
    case 'FIXME': return 'danger'
    case 'HACK': return 'warning'
    case 'TODO': return 'default'
    default: return 'secondary'
  }
}

function CommitTypeBadge({ type }: { type?: string }) {
  if (!type) return null
  const variants: Record<string, 'success' | 'warning' | 'default' | 'secondary'> = {
    FEATURE: 'success',
    BUGFIX: 'warning',
    REFACTOR: 'default',
    DOCS: 'secondary',
    TEST: 'secondary',
  }
  return <Badge variant={variants[type] || 'secondary'}>{type}</Badge>
}

function AddRepositoryModal({
  isOpen,
  onClose,
  onAdd,
  availableRepositories,
}: {
  isOpen: boolean
  onClose: () => void
  onAdd: (repoId: string) => void
  availableRepositories: Repository[]
}) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredRepos = availableRepositories.filter(
    (repo) =>
      repo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      repo.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Repository" size="md">
      <div className="space-y-4">
        <Input
          type="text"
          placeholder="Search repositories..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {filteredRepos.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500">No repositories found</p>
          ) : (
            filteredRepos.map((repo) => (
              <div
                key={repo.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
                    <GitBranch className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{repo.name}</p>
                    <p className="text-sm text-slate-500">{repo.fullName}</p>
                  </div>
                </div>
                <Button size="sm" onClick={() => onAdd(repo.id)}>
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

function AddTeamModal({
  isOpen,
  onClose,
  onAdd,
  availableTeams,
}: {
  isOpen: boolean
  onClose: () => void
  onAdd: (teamId: string) => void
  availableTeams: Team[]
}) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredTeams = availableTeams.filter(
    (team) =>
      team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Assign Team" size="md">
      <div className="space-y-4">
        <Input
          type="text"
          placeholder="Search teams..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {filteredTeams.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500">No teams found</p>
          ) : (
            filteredTeams.map((team) => (
              <div
                key={team.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
                    <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{team.name}</p>
                    <p className="text-sm text-slate-500">{team.memberCount} members</p>
                  </div>
                </div>
                <Button size="sm" onClick={() => onAdd(team.id)}>
                  <Plus className="mr-1 h-4 w-4" />
                  Assign
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  )
}

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const currentOrganization = useOrganizationStore((s) => s.currentOrganization)
  const [project, setProject] = useState<Project | null>(null)
  const [metrics, setMetrics] = useState<ProjectMetrics | null>(null)
  const [riskyModules, setRiskyModules] = useState<RiskyModule[]>([])
  const [debtItems, setDebtItems] = useState<DebtItem[]>([])
  const [scoreHistory, setScoreHistory] = useState<ScoreHistory[]>([])
  const [availableRepositories, setAvailableRepositories] = useState<Repository[]>([])
  const [availableTeams, setAvailableTeams] = useState<Team[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddRepoModalOpen, setIsAddRepoModalOpen] = useState(false)
  const [isAddTeamModalOpen, setIsAddTeamModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isCalculatingSQS, setIsCalculatingSQS] = useState(false)

  useEffect(() => {
    if (!id) return
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, currentOrganization?.id])

  const fetchData = async () => {
    if (!id) return
    setIsLoading(true)
    try {
      // Fetch project details
      const projectData = await projectsService.getById(id)
      
      // Transform repositories from nested structure to flat structure
      const transformedRepos = (projectData.repositories || []).map((pr: Record<string, unknown>) => ({
        id: (pr.repository as Record<string, unknown>)?.id || pr.id,
        name: (pr.repository as Record<string, unknown>)?.name || pr.name,
        fullName: (pr.repository as Record<string, unknown>)?.fullName || pr.fullName,
        url: (pr.repository as Record<string, unknown>)?.url || pr.url || `https://github.com/${(pr.repository as Record<string, unknown>)?.fullName || pr.fullName}`,
        isEnabled: (pr.repository as Record<string, unknown>)?.isEnabled ?? pr.isEnabled ?? true,
        commits: pr.commits || 0,
        coverage: pr.coverage || 0,
      }))

      // Transform teams from nested structure to flat structure
      const transformedTeams = (projectData.teamAssignments || projectData.teams || []).map((ta: Record<string, unknown>) => ({
        id: (ta.team as Record<string, unknown>)?.id || ta.id,
        name: (ta.team as Record<string, unknown>)?.name || ta.name,
        description: (ta.team as Record<string, unknown>)?.description || ta.description,
        memberCount: (ta.team as Record<string, unknown>)?.memberCount || ta.memberCount || 0,
        avgDqs: (ta.team as Record<string, unknown>)?.avgDqs || ta.avgDqs || 0,
        dqs: (ta.team as Record<string, unknown>)?.avgDqs || ta.avgDqs || ta.dqs || 0,
      }))

      setProject({
        id: projectData.id,
        name: projectData.name,
        description: projectData.description,
        sqs: projectData.sqs || 0,
        trend: projectData.trend || 0,
        totalCommits: projectData.totalCommits || 0,
        bugsFixes: projectData.bugsFixes || 0,
        coverage: projectData.coverage || 0,
        repositories: transformedRepos,
        teams: transformedTeams,
      })

      // Fetch project metrics
      try {
        const metricsData = await projectsService.getMetrics(id)
        setMetrics(metricsData)
      } catch {
        // Metrics not available
      }

      // Fetch technical debt
      try {
        const debtData = await projectsService.getTechnicalDebt(id)
        setDebtItems(debtData.items || [])
      } catch {
        // Debt not available
      }

      // Fetch risky modules
      try {
        const risksData = await scoresService.getRiskyModules(id)
        if (Array.isArray(risksData)) {
          setRiskyModules(risksData)
        }
      } catch {
        // Risky modules not available
      }

      // Fetch score history
      try {
        const historyData = await scoresService.getSQSHistory(id)
        if (Array.isArray(historyData)) {
          setScoreHistory(historyData.map((item: Record<string, unknown>, index: number) => ({
            date: (item.date as string) || `Week ${index + 1}`,
            value: (item.score as number) || (item.value as number) || 0,
          })))
        }
      } catch {
        // Score history not available
      }

      // Fetch available repositories for adding
      try {
        const reposData = await repositoriesService.getAll()
        if (Array.isArray(reposData)) {
          const assignedIds = new Set(transformedRepos.map((r: { id: string }) => r.id))
          setAvailableRepositories(reposData.filter((r: Repository) => !assignedIds.has(r.id)))
        }
      } catch {
        // Available repos not available
      }

      // Fetch available teams for assigning
      try {
        if (currentOrganization?.id) {
          const teamsData = await teamsService.getAll({ organizationId: currentOrganization.id })
          const teamsArr = Array.isArray((teamsData as { items?: Team[] })?.items)
            ? (teamsData as { items: Team[] }).items
            : Array.isArray(teamsData)
            ? teamsData
            : []
          const assignedTeamIds = new Set(transformedTeams.map((t: { id: string }) => t.id))
          setAvailableTeams((teamsArr as Team[]).filter((t: Team) => !assignedTeamIds.has(t.id)))
        }
      } catch {
        // Available teams not available
      }
    } catch (error) {
      console.error('Failed to fetch project:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddRepository = async (repoId: string) => {
    if (!id || !project) return
    try {
      await projectsService.assignRepository(id, repoId)
      const repo = availableRepositories.find((r) => r.id === repoId)
      if (repo) {
        setProject({
          ...project,
          repositories: [...project.repositories, { ...repo, commits: 0, coverage: 0 }],
        })
        setAvailableRepositories(availableRepositories.filter((r) => r.id !== repoId))
      }
      setIsAddRepoModalOpen(false)
    } catch (error) {
      console.error('Failed to add repository:', error)
    }
  }

  const handleRemoveRepository = async (repoId: string) => {
    if (!id || !project) return
    try {
      await projectsService.removeRepository(id, repoId)
      const repo = project.repositories.find((r) => r.id === repoId)
      if (repo) {
        setAvailableRepositories([...availableRepositories, repo])
      }
      setProject({
        ...project,
        repositories: project.repositories.filter((r) => r.id !== repoId),
      })
    } catch (error) {
      console.error('Failed to remove repository:', error)
    }
  }

  const handleAddTeam = async (teamId: string) => {
    if (!id || !project) return
    try {
      await projectsService.assignTeam(id, teamId)
      const team = availableTeams.find((t) => t.id === teamId)
      if (team) {
        setProject({
          ...project,
          teams: [...project.teams, { ...team, dqs: team.avgDqs }],
        })
        setAvailableTeams(availableTeams.filter((t) => t.id !== teamId))
      }
      setIsAddTeamModalOpen(false)
    } catch (error) {
      console.error('Failed to add team:', error)
    }
  }

  const handleRemoveTeam = async (teamId: string) => {
    if (!id || !project) return
    try {
      await projectsService.removeTeam(id, teamId)
      const team = project.teams.find((t) => t.id === teamId)
      if (team) {
        setAvailableTeams([...availableTeams, team])
      }
      setProject({
        ...project,
        teams: project.teams.filter((t) => t.id !== teamId),
      })
    } catch (error) {
      console.error('Failed to remove team:', error)
    }
  }

  const handleDeleteProject = async () => {
    if (!id) return
    try {
      setIsDeleting(true)
      await projectsService.delete(id)
      navigate('/projects')
    } catch (error) {
      console.error('Failed to delete project:', error)
      alert('Failed to delete project. Please try again.')
    } finally {
      setIsDeleting(false)
      setIsDeleteModalOpen(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="space-y-6">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FolderKanban className="h-12 w-12 text-slate-300 dark:text-slate-600" />
            <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">Project not found</h3>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <motion.div variants={itemVariants}>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </motion.div>

      {/* Project Header */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-lg">
                <FolderKanban className="h-8 w-8" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{project.name}</h1>
                  <Badge variant="secondary">{project.repositories.length} repos</Badge>
                  <Badge variant="secondary">{project.teams.length} teams</Badge>
                </div>
                {project.description && (
                  <p className="mt-1 text-slate-500 dark:text-slate-400">{project.description}</p>
                )}
              </div>
              <div className="flex items-center gap-4">
                <ScoreGauge score={project.sqs} size="md" />
                <Protected permission="project:delete">
                  <Button variant="destructive" size="sm" onClick={() => setIsDeleteModalOpen(true)}>
                    <Trash2 className="mr-1 h-4 w-4" />
                    Delete
                  </Button>
                </Protected>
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
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{metrics?.totalCommits || project.totalCommits}</p>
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
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{metrics?.bugfixCommits || project.bugsFixes}</p>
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
                <p className="text-sm text-slate-500 dark:text-slate-400">Coverage</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{metrics?.coverage || project.coverage}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
                {project.trend >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
                )}
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">SQS Trend</p>
                <p className={cn('text-xl font-bold', project.trend >= 0 ? 'text-green-600' : 'text-red-600')}>
                  {project.trend >= 0 ? '+' : ''}{project.trend}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Commit Classification Breakdown */}
      {metrics && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="h-5 w-5" />
                Commit Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-5">
                <div className="flex items-center gap-3 rounded-lg bg-green-50 p-3 dark:bg-green-900/20">
                  <Code className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-lg font-bold text-green-700 dark:text-green-400">{metrics.featureCommits}</p>
                    <p className="text-xs text-green-600">Features</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
                  <Bug className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-lg font-bold text-amber-700 dark:text-amber-400">{metrics.bugfixCommits}</p>
                    <p className="text-xs text-amber-600">Bugfixes</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
                  <Wrench className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-lg font-bold text-blue-700 dark:text-blue-400">{metrics.refactorCommits}</p>
                    <p className="text-xs text-blue-600">Refactors</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-purple-50 p-3 dark:bg-purple-900/20">
                  <TestTube className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="text-lg font-bold text-purple-700 dark:text-purple-400">{metrics.testCommits}</p>
                    <p className="text-xs text-purple-600">Tests</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                  <FileText className="h-5 w-5 text-slate-600" />
                  <div>
                    <p className="text-lg font-bold text-slate-700 dark:text-slate-300">{metrics.docsCommits}</p>
                    <p className="text-xs text-slate-600">Docs</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Risky Modules Section */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Risky Modules
            </CardTitle>
          </CardHeader>
          <CardContent>
            {riskyModules.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">No risky modules detected</p>
            ) : (
              <div className="space-y-3">
                {riskyModules.slice(0, 5).map((module, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <code className="rounded bg-slate-100 px-2 py-1 text-sm font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {module.path}
                        </code>
                        <Badge variant={getRiskBadgeVariant(module.riskLevel)}>{module.riskLevel}</Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {module.reasons.map((reason, idx) => (
                          <span key={idx} className="text-xs text-slate-500 dark:text-slate-400">• {reason}</span>
                        ))}
                      </div>
                    </div>
                    <div className="ml-4 text-right">
                      <p className={cn('text-lg font-bold', getScoreColor(module.score))}>{module.score}</p>
                      <p className="text-xs text-slate-500">{getScoreLabel(module.score)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Assigned Repositories */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-5 w-5" />
                Repositories
              </CardTitle>
              <Button size="sm" onClick={() => setIsAddRepoModalOpen(true)}>
                <Plus className="mr-1 h-4 w-4" />
                Add Repository
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {project.repositories.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-500">No repositories assigned</p>
                ) : (
                  project.repositories.map((repo) => (
                    <div
                      key={repo.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
                          <GitBranch className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">{repo.name}</p>
                          <p className="text-sm text-slate-500">{repo.commits || 0} commits</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-medium text-slate-700 dark:text-slate-300">{repo.coverage || 0}%</p>
                          <p className="text-xs text-slate-500">Coverage</p>
                        </div>
                        <Dropdown
                          trigger={
                            <button className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                              <MoreVertical className="h-4 w-4 text-slate-500" />
                            </button>
                          }
                        >
                          <a
                            href={repo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                          >
                            View on GitHub
                          </a>
                          <Protected permission="project:assign">
                            <button
                              className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                              onClick={() => handleRemoveRepository(repo.id)}
                            >
                              <Trash2 className="mr-2 inline h-4 w-4" />
                              Remove
                            </button>
                          </Protected>
                        </Dropdown>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Assigned Teams */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Assigned Teams
              </CardTitle>
              <Button size="sm" onClick={() => setIsAddTeamModalOpen(true)}>
                <Plus className="mr-1 h-4 w-4" />
                Assign Team
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {project.teams.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-500">No teams assigned</p>
                ) : (
                  project.teams.map((team) => (
                    <div
                      key={team.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
                          <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <Link
                            to={`/teams/${team.id}`}
                            className="font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                          >
                            {team.name}
                          </Link>
                          <p className="text-sm text-slate-500">{team.memberCount} members</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className={cn('font-bold', getScoreColor(team.dqs || team.avgDqs || 0))}>
                            {team.dqs || team.avgDqs || 0}
                          </p>
                          <p className="text-xs text-slate-500">DQS</p>
                        </div>
                        <Dropdown
                          trigger={
                            <button className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                              <MoreVertical className="h-4 w-4 text-slate-500" />
                            </button>
                          }
                        >
                          <Link
                            to={`/teams/${team.id}`}
                            className="block px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                          >
                            View Team
                          </Link>
                          <Protected permission="project:assign">
                            <button
                              className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                              onClick={() => handleRemoveTeam(team.id)}
                            >
                              <Trash2 className="mr-2 inline h-4 w-4" />
                              Remove
                            </button>
                          </Protected>
                        </Dropdown>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Technical Debt Section */}
      {metrics && metrics.technicalDebt.total > 0 && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-orange-500" />
                Technical Debt
                <Badge variant="warning">{metrics.technicalDebt.total} items</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4 grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                  <p className="text-lg font-bold text-slate-700 dark:text-slate-300">{metrics.technicalDebt.todo}</p>
                  <p className="text-xs text-slate-500">TODO</p>
                </div>
                <div className="rounded-lg bg-red-50 p-3 dark:bg-red-900/20">
                  <p className="text-lg font-bold text-red-700 dark:text-red-400">{metrics.technicalDebt.fixme}</p>
                  <p className="text-xs text-red-600">FIXME</p>
                </div>
                <div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
                  <p className="text-lg font-bold text-amber-700 dark:text-amber-400">{metrics.technicalDebt.hack}</p>
                  <p className="text-xs text-amber-600">HACK</p>
                </div>
                <div className="rounded-lg bg-orange-50 p-3 dark:bg-orange-900/20">
                  <p className="text-lg font-bold text-orange-700 dark:text-orange-400">{metrics.technicalDebt.xxx}</p>
                  <p className="text-xs text-orange-600">XXX</p>
                </div>
              </div>
              {debtItems.length > 0 && (
                <div className="space-y-2">
                  {debtItems.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <Badge variant={getDebtBadgeVariant(item.markerType)}>{item.markerType}</Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-700 dark:text-slate-300 truncate">{item.content}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {item.repository?.name} • {item.filePath}:{item.lineNumber}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Recent Activity */}
      {metrics && metrics.recentActivity.length > 0 && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {metrics.recentActivity.slice(0, 10).map((commit) => (
                  <div
                    key={commit.id}
                    className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                  >
                    <Avatar
                      src={commit.developer?.avatarUrl}
                      alt={commit.developer?.name || commit.authorName}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {commit.developer ? (
                          <Link
                            to={`/developers/${commit.developer.id}`}
                            className="font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                          >
                            {commit.developer.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-slate-900 dark:text-slate-100">{commit.authorName}</span>
                        )}
                        <CommitTypeBadge type={commit.classification} />
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 truncate mt-1">{commit.message}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        <span>{commit.repository?.name}</span>
                        <span className="text-green-600">+{commit.linesAdded}</span>
                        <span className="text-red-600">-{commit.linesDeleted}</span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(commit.committedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* SQS History Chart */}
      {scoreHistory.length > 0 && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>SQS History</CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart data={scoreHistory} height={250} color="purple" />
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Modals */}
      <AddRepositoryModal
        isOpen={isAddRepoModalOpen}
        onClose={() => setIsAddRepoModalOpen(false)}
        onAdd={handleAddRepository}
        availableRepositories={availableRepositories}
      />
      <AddTeamModal
        isOpen={isAddTeamModalOpen}
        onClose={() => setIsAddTeamModalOpen(false)}
        onAdd={handleAddTeam}
        availableTeams={availableTeams}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete Project"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Are you sure you want to delete <strong>{project.name}</strong>? This will remove all repository and team assignments. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteProject} disabled={isDeleting}>
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Project
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
