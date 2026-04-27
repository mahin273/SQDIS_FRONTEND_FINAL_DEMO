import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  GitBranch,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  AlertCircle,
  Loader2,
  Download,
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
import { useOrganizationStore } from '@/stores/organizationStore'
import { cn } from '@/lib/utils'
import { githubService, type Repository as GitHubRepository } from '@/services'

// Extended repository type with optional fields from API
interface Repository extends GitHubRepository {
  commitCount?: number
  url?: string
}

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

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

export function RepositoriesPage() {
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [togglingRepoId, setTogglingRepoId] = useState<string | null>(null)
  const [syncingRepoId, setSyncingRepoId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const { user } = useAuthStore()
  const { currentOrganization } = useOrganizationStore()

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'OWNER'

  useEffect(() => {
    const fetchRepositories = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await githubService.getRepositories()
        const repos = Array.isArray(data) ? data : (data.data || data.repositories || [])
        setRepositories(repos)
      } catch (err: unknown) {
        console.error('Failed to fetch repositories:', err)
        const errorMessage = (err as { message?: string })?.message 
          || 'Failed to fetch repositories. Make sure GitHub is connected.'
        setError(errorMessage)
        setRepositories([])
      } finally {
        setLoading(false)
      }
    }
    fetchRepositories()
  }, [currentOrganization?.id])

  const filteredRepositories = useMemo(() => {
    return repositories.filter((repo) => {
      const matchesSearch =
        repo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        repo.fullName.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'enabled' && repo.isEnabled) ||
        (statusFilter === 'disabled' && !repo.isEnabled)
      return matchesSearch && matchesStatus
    })
  }, [repositories, searchQuery, statusFilter])

  const enabledCount = repositories.filter((r) => r.isEnabled).length
  const disabledCount = repositories.filter((r) => !r.isEnabled).length
  const totalCommits = repositories.reduce((sum, r) => sum + (r.commitCount || 0), 0)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      const data = await githubService.getRepositories()
      const repos = Array.isArray(data) ? data : (data.data || data.repositories || [])
      setRepositories(repos)
    } catch (err) {
      console.error('Failed to refresh repositories:', err)
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleToggleRepo = async (repo: Repository, enable: boolean) => {
    setTogglingRepoId(repo.id || String(repo.githubId))
    setError(null)
    try {
      if (enable) {
        await githubService.enableRepository(String(repo.githubId), {
          githubId: repo.githubId,
          name: repo.name,
          fullName: repo.fullName,
        })
      } else {
        await githubService.disableRepository(repo.id || String(repo.githubId))
      }
      // Refresh the list
      const data = await githubService.getRepositories()
      const repos = Array.isArray(data) ? data : (data.data || data.repositories || [])
      setRepositories(repos)
    } catch (err: unknown) {
      console.error('Failed to toggle repository:', err)
      const errorMessage = (err as { message?: string })?.message 
        || `Failed to ${enable ? 'enable' : 'disable'} repository. Please try again.`
      setError(errorMessage)
    } finally {
      setTogglingRepoId(null)
    }
  }

  const handleSyncRepo = async (repo: Repository) => {
    setSyncingRepoId(repo.id || String(repo.githubId))
    setError(null)
    setSuccessMessage(null)
    try {
      const result = await githubService.triggerBackfill(repo.id || String(repo.githubId), 90)
      setSuccessMessage(
        `Sync started for ${repo.fullName}! Fetching commits from ${new Date(result.startDate).toLocaleDateString()} to ${new Date(result.endDate).toLocaleDateString()}. ${result.commitsQueued} commits queued for processing. Refresh the dashboard in a few minutes.`
      )
      // Auto-hide success message after 10 seconds
      setTimeout(() => setSuccessMessage(null), 10000)
    } catch (err: unknown) {
      console.error('Failed to sync repository:', err)
      const errorMessage = (err as { message?: string })?.message 
        || 'Failed to sync repository. Please try again.'
      setError(errorMessage)
    } finally {
      setSyncingRepoId(null)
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
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
            <GitBranch className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Repositories</h1>
            <p className="text-slate-500 dark:text-slate-400">
              Manage tracked GitHub repositories
              {currentOrganization && (
                <span className="ml-1">
                  for <span className="font-medium text-slate-700 dark:text-slate-300">{currentOrganization.name}</span>
                </span>
              )}
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={handleRefresh} isLoading={isRefreshing}>
          <RefreshCw className={cn('mr-2 h-4 w-4', isRefreshing && 'animate-spin')} />
          Refresh
        </Button>
      </motion.div>

      {/* Error Message */}
      {error && (
        <motion.div variants={itemVariants}>
          <Card className="border-red-200 dark:border-red-800">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/30">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-900 dark:text-red-100">{error}</p>
                {error.includes('No GitHub connection found') && (
                  <p className="mt-1 text-sm text-red-800 dark:text-red-200">
                    GitHub is not connected for {currentOrganization?.name || 'this organization'}. 
                    Please go to <a href="/settings/github" className="underline hover:no-underline">GitHub Settings</a> to connect your GitHub account, 
                    or switch to the organization where GitHub is already connected.
                  </p>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                <XCircle className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Success Message */}
      {successMessage && (
        <motion.div variants={itemVariants}>
          <Card className="border-green-200 dark:border-green-800">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-green-900 dark:text-green-100">{successMessage}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSuccessMessage(null)}>
                <XCircle className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Stats */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{enabledCount}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Enabled</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
              <XCircle className="h-5 w-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{disabledCount}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Disabled</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <GitBranch className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {totalCommits.toLocaleString()}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Total Commits</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <Input
          type="text"
          placeholder="Search repositories..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={<Search className="h-4 w-4" />}
          className="max-w-sm"
        />
        <div className="flex gap-2">
          {(['all', 'enabled', 'disabled'] as const).map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Button>
          ))}
        </div>
      </motion.div>

      {/* Repositories List */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Repositories ({filteredRepositories.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
              </div>
            ) : filteredRepositories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <GitBranch className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                  No repositories found
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {searchQuery || statusFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Connect GitHub to see available repositories'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRepositories.map((repo) => (
                  <div
                    key={repo.id || `github-${repo.githubId}`}
                    className={cn(
                      'flex items-center justify-between rounded-lg border p-4 transition-colors',
                      repo.isEnabled
                        ? 'border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-900/10'
                        : 'border-slate-200 dark:border-slate-700'
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={cn(
                          'flex h-10 w-10 items-center justify-center rounded-lg',
                          repo.isEnabled
                            ? 'bg-green-100 dark:bg-green-900/30'
                            : 'bg-slate-100 dark:bg-slate-800'
                        )}
                      >
                        <GitBranch
                          className={cn(
                            'h-5 w-5',
                            repo.isEnabled
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-slate-400'
                          )}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {repo.fullName}
                          </span>
                          <Badge variant={repo.isEnabled ? 'success' : 'secondary'}>
                            {repo.isEnabled ? 'Enabled' : 'Disabled'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                          {repo.isEnabled && repo.lastSyncAt && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Synced {formatTimeAgo(repo.lastSyncAt)}
                            </span>
                          )}
                          {repo.isEnabled && repo.commitCount && (
                            <span>{repo.commitCount.toLocaleString()} commits</span>
                          )}
                          <a
                            href={repo.url || `https://github.com/${repo.fullName}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            <ExternalLink className="h-3 w-3" />
                            View on GitHub
                          </a>
                        </div>
                      </div>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-2">
                        {repo.isEnabled && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSyncRepo(repo)}
                            disabled={syncingRepoId === (repo.id || String(repo.githubId))}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400"
                          >
                            {syncingRepoId === (repo.id || String(repo.githubId)) ? (
                              <>
                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                                Syncing...
                              </>
                            ) : (
                              <>
                                <Download className="mr-2 h-4 w-4" />
                                Sync Data
                              </>
                            )}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleRepo(repo, !repo.isEnabled)}
                          disabled={togglingRepoId === (repo.id || String(repo.githubId))}
                          className={cn(
                            repo.isEnabled
                              ? 'text-green-600 hover:text-green-700 dark:text-green-400'
                              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                          )}
                        >
                          {togglingRepoId === (repo.id || String(repo.githubId)) ? (
                            <RefreshCw className="h-5 w-5 animate-spin" />
                          ) : repo.isEnabled ? (
                            <ToggleRight className="h-6 w-6" />
                          ) : (
                            <ToggleLeft className="h-6 w-6" />
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Info Notice */}
      <motion.div variants={itemVariants}>
        <Card className="border-blue-200 dark:border-blue-800">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="font-medium text-blue-900 dark:text-blue-100">
                About Repository Tracking
              </h4>
              <p className="mt-1 text-sm text-blue-800 dark:text-blue-200">
                When you enable a repository, SQDIS will configure webhooks to receive real-time
                commit notifications. Use the "Sync Data" button to backfill the last 90 days of commit history.
                Disabling a repository removes the webhook but preserves historical data.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
