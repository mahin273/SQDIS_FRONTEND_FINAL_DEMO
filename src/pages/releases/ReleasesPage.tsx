import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Package,
  Plus,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  PlayCircle,
  Calendar,
  Target,
  Rocket,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Dropdown, Modal } from '@/components/ui'
import { ProtectedButton } from '@/rbac/components/ProtectedButton'
import { cn, getScoreColor } from '@/lib/utils'
import type { Release, ReleaseStatus, Sprint, Team } from '@/types'
import { releasesService, teamsService, sprintsService } from '@/services'
import { usePrefetch } from '@/hooks/usePrefetch'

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

// Extended Release type with additional metrics for display
interface ReleaseWithMetrics extends Release {
  bugsOpen?: number
  avgDqs?: number
  avgCoverage?: number
  totalCommits?: number
  testsPassRate?: number
}

// No mock data - using real API data

type SortField = 'name' | 'targetDate' | 'status' | 'readinessScore'
type SortDirection = 'asc' | 'desc'

interface CreateReleaseFormData {
  name: string
  version: string
  description: string
  targetDate: string
  sprintIds: string[]
}

interface FormErrors {
  name?: string
  version?: string
  targetDate?: string
}


function getStatusIcon(status: ReleaseStatus) {
  switch (status) {
    case 'IN_PROGRESS':
      return <PlayCircle className="h-4 w-4" />
    case 'RELEASED':
      return <CheckCircle2 className="h-4 w-4" />
    case 'READY':
      return <Rocket className="h-4 w-4" />
    case 'PLANNING':
      return <Clock className="h-4 w-4" />
  }
}

function getStatusColor(status: ReleaseStatus) {
  switch (status) {
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'RELEASED':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'READY':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
    case 'PLANNING':
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
  }
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getReadinessColor(score: number): string {
  if (score >= 90) return 'text-green-600 dark:text-green-400'
  if (score >= 70) return 'text-blue-600 dark:text-blue-400'
  if (score >= 50) return 'text-amber-600 dark:text-amber-400'
  return 'text-red-600 dark:text-red-400'
}

function getReadinessLabel(score: number): string {
  if (score >= 90) return 'Ready'
  if (score >= 70) return 'Almost Ready'
  if (score >= 50) return 'In Progress'
  return 'Not Ready'
}

// Readiness Score Gauge Component
function ReadinessGauge({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 40
  const strokeDashoffset = circumference - (score / 100) * circumference

  // Generate aria-label for accessibility
  const readinessLabel = getReadinessLabel(score)
  const ariaLabel = `Readiness score gauge showing ${score} percent, status: ${readinessLabel}`

  return (
    <div 
      className="relative h-24 w-24"
      role="img"
      aria-label={ariaLabel}
    >
      <svg className="h-24 w-24 -rotate-90 transform" aria-hidden="true">
        <circle
          cx="48"
          cy="48"
          r="40"
          stroke="currentColor"
          strokeWidth="8"
          fill="none"
          className="text-slate-200 dark:text-slate-700"
        />
        <motion.circle
          cx="48"
          cy="48"
          r="40"
          stroke="currentColor"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          className={getReadinessColor(score)}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className={cn('text-2xl font-bold', getReadinessColor(score))}>
          {score}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">%</span>
      </div>
    </div>
  )
}


// Release Card Component
function ReleaseCard({ release, onMouseEnter }: { release: ReleaseWithMetrics; onMouseEnter?: () => void }) {
  const isInProgress = release.status === 'IN_PROGRESS'
  const isReady = release.status === 'READY'
  const isReleased = release.status === 'RELEASED'

  return (
    <Link to={`/releases/${release.id}`} onMouseEnter={onMouseEnter}>
      <Card hover className="h-full">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={cn(
                'flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-lg',
                isReleased ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
                isReady ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                isInProgress ? 'bg-gradient-to-br from-blue-500 to-indigo-600' :
                'bg-gradient-to-br from-slate-400 to-slate-500'
              )}>
                <Package className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {release.name}
                </h3>
                <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
                  {release.version}
                </p>
              </div>
            </div>
            <span className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
              getStatusColor(release.status)
            )}>
              {getStatusIcon(release.status)}
              {release.status.replace('_', ' ')}
            </span>
          </div>

          {release.description && (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
              {release.description}
            </p>
          )}

          <div className="mt-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Calendar className="h-4 w-4" />
            {release.releasedAt ? (
              <span>Released {formatDate(release.releasedAt)}</span>
            ) : release.targetDate ? (
              <span>Target: {formatDate(release.targetDate)}</span>
            ) : (
              <span>No target date</span>
            )}
          </div>

          {/* Readiness Score */}
          <div className="mt-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Readiness Score
              </div>
              <div className={cn('text-2xl font-bold', getReadinessColor(release.readinessScore))}>
                {release.readinessScore}%
              </div>
              <div className={cn('text-xs', getReadinessColor(release.readinessScore))}>
                {getReadinessLabel(release.readinessScore)}
              </div>
            </div>
            <ReadinessGauge score={release.readinessScore} />
          </div>

          {/* Associated Sprints */}
          {release.sprints.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Associated Sprints ({release.sprints.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {release.sprints.slice(0, 3).map((sprint) => (
                  <span
                    key={sprint.id}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <Calendar className="h-3 w-3" />
                    {sprint.name}
                  </span>
                ))}
                {release.sprints.length > 3 && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    +{release.sprints.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Metrics grid for non-planning releases */}
          {release.status !== 'PLANNING' && (
            <div className="mt-4 grid grid-cols-4 gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="text-center">
                <div className="text-lg font-bold text-slate-700 dark:text-slate-300">
                  {release.totalCommits}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Commits</div>
              </div>
              <div className="text-center">
                <div className={cn('text-lg font-bold', release.avgDqs > 0 ? getScoreColor(release.avgDqs) : 'text-slate-400')}>
                  {release.avgDqs > 0 ? release.avgDqs : '-'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Avg DQS</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-slate-700 dark:text-slate-300">
                  {release.avgCoverage > 0 ? `${release.avgCoverage}%` : '-'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Coverage</div>
              </div>
              <div className="text-center">
                <div className={cn('text-lg font-bold', release.bugsOpen > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400')}>
                  {release.bugsOpen}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Open Bugs</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}


// Create Release Modal
function CreateReleaseModal({
  isOpen,
  onClose,
  onSubmit,
  availableSprints,
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateReleaseFormData) => void
  availableSprints: Sprint[]
}) {
  const today = new Date().toISOString().split('T')[0]
  const [formData, setFormData] = useState<CreateReleaseFormData>({
    name: '',
    version: '',
    description: '',
    targetDate: '',
    sprintIds: [],
  })
  const [errors, setErrors] = useState<FormErrors>({})

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: FormErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Release name is required'
    } else if (formData.name.length < 2) {
      newErrors.name = 'Release name must be at least 2 characters'
    }

    if (!formData.version.trim()) {
      newErrors.version = 'Version is required'
    } else if (!/^v?\d+\.\d+\.\d+/.test(formData.version)) {
      newErrors.version = 'Version must follow semantic versioning (e.g., v1.0.0)'
    }

    if (formData.targetDate) {
      const targetDate = new Date(formData.targetDate)
      if (targetDate < new Date(today)) {
        newErrors.targetDate = 'Target date cannot be in the past'
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    onSubmit(formData)
    setFormData({ name: '', version: '', description: '', targetDate: '', sprintIds: [] })
    setErrors({})
    onClose()
  }

  const handleClose = () => {
    setFormData({ name: '', version: '', description: '', targetDate: '', sprintIds: [] })
    setErrors({})
    onClose()
  }

  const toggleSprint = (sprintId: string) => {
    setFormData(prev => ({
      ...prev,
      sprintIds: prev.sprintIds.includes(sprintId)
        ? prev.sprintIds.filter(id => id !== sprintId)
        : [...prev.sprintIds, sprintId]
    }))
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Release"
      description="Plan a new release for your organization"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Release Name *
          </label>
          <Input
            type="text"
            placeholder="e.g., Q4 Release"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Version *
          </label>
          <Input
            type="text"
            placeholder="e.g., v2.5.0"
            value={formData.version}
            onChange={(e) => setFormData({ ...formData, version: e.target.value })}
            error={errors.version}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Description
          </label>
          <textarea
            className={cn(
              'flex min-h-[80px] w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
              'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
              'focus:outline-none focus:ring-2',
              'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            )}
            placeholder="Describe the release..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Target Date
          </label>
          <Input
            type="date"
            value={formData.targetDate}
            min={today}
            onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
            error={errors.targetDate}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Associate Sprints
          </label>
          <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
            {availableSprints.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 p-2">
                No sprints available
              </p>
            ) : (
              availableSprints.map((sprint) => (
                <label
                  key={sprint.id}
                  className="flex items-center gap-2 rounded p-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={formData.sprintIds.includes(sprint.id)}
                    onChange={() => toggleSprint(sprint.id)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    {sprint.name}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    ({sprint.team.name})
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit">
            <Plus className="mr-2 h-4 w-4" />
            Create Release
          </Button>
        </div>
      </form>
    </Modal>
  )
}


// Main ReleasesPage component
export function ReleasesPage() {
  const { prefetchReleaseDetail } = usePrefetch()
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ReleaseStatus | 'ALL'>('ALL')
  const [sortField, setSortField] = useState<SortField>('targetDate')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  // State for releases from API
  const [releases, setReleases] = useState<ReleaseWithMetrics[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [sprints, setSprints] = useState<Sprint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [releasesData, teamsData, sprintsData] = await Promise.all([
          releasesService.getAll(),
          teamsService.getAll().catch(() => []),
          sprintsService.getAll().catch(() => []),
        ])
        const releasesArray = Array.isArray(releasesData) ? releasesData : (releasesData.data || [])
        setReleases(releasesArray)
        setTeams(Array.isArray(teamsData) ? teamsData : (teamsData.data || []))
        setSprints(Array.isArray(sprintsData) ? sprintsData : (sprintsData.data || []))
      } catch (err: any) {
        console.error('Failed to fetch releases:', err)
        setError(err.message || 'Failed to load releases')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  // Filter and sort releases
  const filteredAndSortedReleases = useMemo(() => {
    return releases
      .filter((release) => {
        // Search filter
        const matchesSearch = 
          release.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          release.version.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (release.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
        
        // Status filter
        const matchesStatus = statusFilter === 'ALL' || release.status === statusFilter
        
        return matchesSearch && matchesStatus
      })
      .sort((a, b) => {
        let aVal: string | number | Date
        let bVal: string | number | Date
        
        switch (sortField) {
          case 'name':
            aVal = a.name.toLowerCase()
            bVal = b.name.toLowerCase()
            return sortDirection === 'asc' 
              ? aVal.localeCompare(bVal)
              : bVal.localeCompare(aVal)
          case 'targetDate':
            aVal = a.targetDate ? new Date(a.targetDate).getTime() : Infinity
            bVal = b.targetDate ? new Date(b.targetDate).getTime() : Infinity
            break
          case 'status': {
            const statusOrder = { PLANNING: 0, IN_PROGRESS: 1, READY: 2, RELEASED: 3 }
            aVal = statusOrder[a.status]
            bVal = statusOrder[b.status]
            break
          }
          case 'readinessScore':
            aVal = a.readinessScore
            bVal = b.readinessScore
            break
          default:
            return 0
        }
        
        return sortDirection === 'asc' 
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number)
      })
  }, [searchQuery, statusFilter, sortField, sortDirection])

  const handleCreateRelease = async (data: CreateReleaseFormData) => {
    try {
      const newRelease = await releasesService.create({
        version: data.version,
        name: data.name,
        description: data.description,
        targetDate: data.targetDate,
      })
      setReleases([newRelease, ...releases])
      setIsCreateModalOpen(false)
    } catch (err: any) {
      console.error('Failed to create release:', err)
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

  // Summary stats
  const stats = useMemo(() => {
    const inProgress = releases.filter(r => r.status === 'IN_PROGRESS').length
    const ready = releases.filter(r => r.status === 'READY').length
    const released = releases.filter(r => r.status === 'RELEASED').length
    const avgReadiness = releases.length > 0
      ? Math.round(releases.reduce((sum, r) => sum + (r.readinessScore || 0), 0) / releases.length)
      : 0
    return { inProgress, ready, released, avgReadiness }
  }, [releases])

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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Releases</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Plan and track your software releases
          </p>
        </div>
        <ProtectedButton permission="release:create" onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Release
        </ProtectedButton>
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <PlayCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.inProgress}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">In Progress</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                <Rocket className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.ready}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Ready to Release</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.released}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Released</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <Target className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <div className={cn('text-2xl font-bold', getReadinessColor(stats.avgReadiness))}>
                  {stats.avgReadiness}%
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Avg Readiness</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <Input
            type="text"
            placeholder="Search releases..."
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
              Status: {statusFilter === 'ALL' ? 'All' : statusFilter.replace('_', ' ')}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('ALL')}
          >
            All Statuses
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('PLANNING')}
          >
            Planning
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('IN_PROGRESS')}
          >
            In Progress
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('READY')}
          >
            Ready
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('RELEASED')}
          >
            Released
          </button>
        </Dropdown>

        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Sort: {sortField === 'targetDate' ? 'Date' : sortField === 'readinessScore' ? 'Readiness' : sortField === 'status' ? 'Status' : 'Name'}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('targetDate')}
          >
            Target Date
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('readinessScore')}
          >
            Readiness Score
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('status')}
          >
            Status
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('name')}
          >
            Name
          </button>
        </Dropdown>
      </motion.div>

      {/* Release Grid */}
      <motion.div variants={itemVariants}>
        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
          {statusFilter === 'ALL' ? 'All Releases' : `${statusFilter.replace('_', ' ')} Releases`}
        </h2>
        {filteredAndSortedReleases.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                No releases found
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery || statusFilter !== 'ALL'
                  ? 'Try adjusting your filters'
                  : 'Create your first release to get started'}
              </p>
              {!searchQuery && statusFilter === 'ALL' && (
                <ProtectedButton permission="release:create" className="mt-4" onClick={() => setIsCreateModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Release
                </ProtectedButton>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAndSortedReleases.map((release, index) => (
              <motion.div
                key={release.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <ReleaseCard 
                  release={release} 
                  onMouseEnter={() => prefetchReleaseDetail(release.id)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Create Release Modal */}
      <CreateReleaseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateRelease}
        availableSprints={sprints}
      />
    </motion.div>
  )
}
