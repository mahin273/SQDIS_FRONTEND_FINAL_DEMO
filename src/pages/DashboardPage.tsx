import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  TrendingUp,
  TrendingDown,
  GitCommit,
  GitBranch,
  Bug,
  Shield,
  AlertTriangle,
  Users,
  FolderKanban,
  Activity,
  Award,
  BarChart3,
  Wifi,
  WifiOff,
  Eye,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Badge, Progress } from '@/components/ui'
import { TrendChart } from '@/components/charts'
import { cn, getScoreColor, getScoreLabel } from '@/lib/utils'
import { dashboardService } from '@/services'
import { useDashboardRealtime } from '@/hooks'
import { useAuthStore } from '@/stores/authStore'
import { teamsService } from '@/services/teams.service'
import { filterDashboardByRole } from '@/rbac/dataFilters'
import type { DataFilterContext } from '@/rbac/dataFilters'
import type {
  DashboardStats,
  TrendData,
  TopRepository,
  TopDeveloper,
  TopTeam,
  RecentActivity,
  Alert,
} from '@/services/dashboard.service'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}


function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  suffix = '',
  color = 'blue',
}: {
  title: string
  value: number | string
  icon: React.ElementType
  trend?: number
  suffix?: string
  color?: 'blue' | 'green' | 'purple' | 'amber' | 'red'
}) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  }

  return (
    <Card hover>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={cn('rounded-lg p-2', colorClasses[color])}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {value}{suffix}
              </p>
              {trend !== undefined && (
                <span className={cn(
                  'flex items-center text-xs font-medium',
                  trend >= 0 ? 'text-green-500' : 'text-red-500'
                )}>
                  {trend >= 0 ? <TrendingUp className="h-3 w-3 mr-0.5" /> : <TrendingDown className="h-3 w-3 mr-0.5" />}
                  {trend >= 0 ? '+' : ''}{trend}%
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ScoreGauge({ score, label }: { score: number; label: string }) {
  const circumference = 2 * Math.PI * 45
  const strokeDashoffset = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center">
        <svg className="h-28 w-28 -rotate-90 transform">
          <circle
            cx="56"
            cy="56"
            r="45"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-slate-200 dark:text-slate-700"
          />
          <motion.circle
            cx="56"
            cy="56"
            r="45"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            className={getScoreColor(score)}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: 'easeOut' }}
            style={{ strokeDasharray: circumference }}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className={cn('text-2xl font-bold', getScoreColor(score))}>{score}</span>
          <span className="text-xs text-slate-500">{getScoreLabel(score)}</span>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
    </div>
  )
}

function CommitTypeBadge({ type }: { type: string }) {
  const variants: Record<string, 'success' | 'warning' | 'default' | 'secondary'> = {
    FEATURE: 'success',
    BUGFIX: 'warning',
    REFACTOR: 'default',
    DOCUMENTATION: 'secondary',
  }
  return <Badge variant={variants[type] || 'secondary'}>{type}</Badge>
}


export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [sqsTrend, setSqsTrend] = useState<TrendData[]>([])
  const [commitTrend, setCommitTrend] = useState<TrendData[]>([])
  const [topRepos, setTopRepos] = useState<TopRepository[]>([])
  const [bottomRepos, setBottomRepos] = useState<TopRepository[]>([])
  const [topDevelopers, setTopDevelopers] = useState<TopDeveloper[]>([])
  const [topTeams, setTopTeams] = useState<TopTeam[]>([])
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [userTeams, setUserTeams] = useState<{ teamIds: string[]; leadTeamIds: string[] }>({
    teamIds: [],
    leadTeamIds: [],
  })

  const user = useAuthStore((state) => state.user)

  // Fetch dashboard data function
  const fetchDashboardData = useCallback(async () => {
    try {
      const [
        statsData,
        sqsTrendData,
        commitTrendData,
        topReposData,
        bottomReposData,
        topDevsData,
        topTeamsData,
        activityData,
        alertsData,
      ] = await Promise.all([
        dashboardService.getStats().catch(() => null),
        dashboardService.getSQSTrend(30).catch(() => []),
        dashboardService.getCommitTrend(30).catch(() => []),
        dashboardService.getTopRepositories(5).catch(() => []),
        dashboardService.getBottomRepositories(5).catch(() => []),
        dashboardService.getTopDevelopers(5).catch(() => []),
        dashboardService.getTopTeams(5).catch(() => []),
        dashboardService.getRecentActivity(10).catch(() => []),
        dashboardService.getAlerts().catch(() => []),
      ])

      if (statsData) setStats(statsData)
      setSqsTrend(sqsTrendData)
      setCommitTrend(commitTrendData)
      setTopRepos(topReposData)
      setBottomRepos(bottomReposData)
      setTopDevelopers(topDevsData)
      setTopTeams(topTeamsData)
      setRecentActivity(activityData)
      setAlerts(alertsData)
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
    }
  }, [])

  // Fetch user's team information for filtering
  useEffect(() => {
    const fetchUserTeams = async () => {
      if (!user) return

      try {
        const allTeams = await teamsService.getAll()
        const teamIds: string[] = []
        const leadTeamIds: string[] = []

        // Check each team to see if user is a member or lead
        for (const team of allTeams) {
          // Check if user is the team lead
          if (team.leadId === user.id) {
            leadTeamIds.push(team.id)
            teamIds.push(team.id) // Leads are also members
          } else {
            // Check if user is a member
            try {
              const members = await teamsService.getMembers(team.id)
              if (members.some((member: any) => member.userId === user.id)) {
                teamIds.push(team.id)
              }
            } catch (err) {
              // Ignore errors for individual team member fetches
              console.warn(`Failed to fetch members for team ${team.id}:`, err)
            }
          }
        }

        setUserTeams({ teamIds, leadTeamIds })
      } catch (err) {
        console.error('Failed to fetch user teams:', err)
      }
    }

    fetchUserTeams()
  }, [user])

  // Apply role-based filtering to dashboard data
  const getFilteredDashboardData = () => {
    if (!user) {
      return {
        topDevelopers: [],
        topTeams: [],
        recentActivity: [],
        alerts: [],
      }
    }

    const context: DataFilterContext = {
      userId: user.id,
      role: user.role,
      teamIds: userTeams.teamIds,
      leadTeamIds: userTeams.leadTeamIds,
    }

    const dashboardData = {
      stats,
      topDevelopers,
      topTeams,
      topRepos,
      bottomRepos,
      recentActivity,
      alerts,
    }

    return filterDashboardByRole(dashboardData, context)
  }

  const filteredData = getFilteredDashboardData()

  // Get filter level label for UI indicator
  const getFilterLevelLabel = () => {
    if (!user) return ''
    
    switch (user.role) {
      case 'OWNER':
      case 'ADMIN':
        return 'All Organization Data'
      case 'TEAM_LEAD':
        return `Your Teams (${userTeams.leadTeamIds.length})`
      case 'DEVELOPER':
        return `Your Teams (${userTeams.teamIds.length})`
      case 'VIEWER':
        return `Your Teams (${userTeams.teamIds.length})`
      default:
        return ''
    }
  }

  // Subscribe to real-time updates
  const { isConnected } = useDashboardRealtime({
    onCommitNew: useCallback((event) => {
      console.log('New commit received:', event)
      // Add new commit to recent activity
      setRecentActivity((prev) => [
        {
          id: event.commitId,
          message: event.message,
          author: event.author,
          repository: event.repoId,
          timestamp: event.timestamp,
          classification: event.classification,
        },
        ...prev.slice(0, 9), // Keep only 10 items
      ])
      // Update commit count in stats
      setStats((prev) => prev ? { ...prev, totalCommits: prev.totalCommits + 1 } : prev)
      // Refresh data to get updated trends
      fetchDashboardData()
    }, [fetchDashboardData]),
    onScoreUpdated: useCallback((event) => {
      console.log('Score updated:', event)
      // Refresh data to get updated scores
      fetchDashboardData()
    }, [fetchDashboardData]),
    onAlertNew: useCallback((event) => {
      console.log('New alert received:', event)
      // Add new alert to alerts list
      setAlerts((prev) => [
        {
          id: event.alertId,
          title: event.type,
          description: event.message,
          severity: event.severity.toLowerCase() as 'high' | 'medium' | 'low',
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ])
    }, []),
  })

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      await fetchDashboardData()
      setIsLoading(false)
    }
    loadData()
  }, [fetchDashboardData])

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {/* Page Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Dashboard</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Organization-wide software quality overview
          </p>
        </div>
        <div className="flex items-center gap-2">
          {user && user.role !== 'OWNER' && user.role !== 'ADMIN' && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {getFilterLevelLabel()}
            </Badge>
          )}
          {isConnected ? (
            <Badge variant="success" className="flex items-center gap-1">
              <Wifi className="h-3 w-3" />
              Live
            </Badge>
          ) : (
            <Badge variant="secondary" className="flex items-center gap-1">
              <WifiOff className="h-3 w-3" />
              Offline
            </Badge>
          )}
        </div>
      </motion.div>

      {/* Key Metrics Overview */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        <StatCard
          title="Avg SQS"
          value={stats?.avgSQS || 0}
          icon={BarChart3}
          color="purple"
        />
        <StatCard
          title="Repositories"
          value={stats?.totalRepositories || 0}
          icon={GitBranch}
          color="blue"
        />
        <StatCard
          title="Teams"
          value={stats?.totalTeams || 0}
          icon={Users}
          color="green"
        />
        <StatCard
          title="Developers"
          value={stats?.totalDevelopers || 0}
          icon={Users}
          color="amber"
        />
        <StatCard
          title="Coverage"
          value={stats?.avgCoverage || 0}
          suffix="%"
          icon={Shield}
          color="green"
        />
      </motion.div>

      {/* Quick Stats Row */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Commits"
          value={stats?.totalCommits || 0}
          icon={GitCommit}
          color="blue"
        />
        <StatCard
          title="Bug Fixes"
          value={stats?.bugFixCommits || 0}
          icon={Bug}
          color="amber"
        />
        <StatCard
          title="Active Projects"
          value={stats?.totalProjects || 0}
          icon={FolderKanban}
          color="purple"
        />
        <StatCard
          title="Risky Modules"
          value={stats?.riskyModulesCount || 0}
          icon={AlertTriangle}
          color="red"
        />
      </motion.div>


      {/* Trend Charts */}
      <motion.div variants={itemVariants} className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-purple-500" />
              SQS Trend (30 days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sqsTrend.length > 0 ? (
              <TrendChart data={sqsTrend} height={200} color="purple" />
            ) : (
              <div className="flex h-48 items-center justify-center text-slate-500">
                No trend data available
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-500" />
              Commit Activity (30 days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {commitTrend.length > 0 ? (
              <TrendChart data={commitTrend} height={200} color="blue" />
            ) : (
              <div className="flex h-48 items-center justify-center text-slate-500">
                No commit data available
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Top/Bottom Performers */}
      <motion.div variants={itemVariants} className="grid gap-6 lg:grid-cols-2">
        {/* Top Repositories */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-green-500" />
              Top Repositories
            </CardTitle>
            <Link to="/repositories" className="text-sm text-blue-600 hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {topRepos.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">No repositories yet</p>
            ) : (
              <div className="space-y-3">
                {topRepos.map((repo, idx) => (
                  <div key={repo.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-600 dark:bg-green-900/30">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{repo.name}</p>
                        <p className="text-xs text-slate-500">{repo.commits} commits</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={cn('font-bold', getScoreColor(repo.sqs))}>{repo.sqs}</p>
                      <p className="text-xs text-slate-500">SQS</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bottom Repositories */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Needs Attention
            </CardTitle>
            <Link to="/repositories" className="text-sm text-blue-600 hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {bottomRepos.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">All repositories are healthy</p>
            ) : (
              <div className="space-y-3">
                {bottomRepos.map((repo, idx) => (
                  <div key={repo.id} className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-800 dark:bg-amber-900/10">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-600 dark:bg-amber-900/30">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{repo.name}</p>
                        <p className="text-xs text-slate-500">{repo.coverage}% coverage</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={cn('font-bold', getScoreColor(repo.sqs))}>{repo.sqs}</p>
                      <p className="text-xs text-slate-500">SQS</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>


      {/* Top Developers & Teams */}
      <motion.div variants={itemVariants} className="grid gap-6 lg:grid-cols-2">
        {/* Top Developers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-blue-500" />
              Top Developers
            </CardTitle>
            <Link to="/developers" className="text-sm text-blue-600 hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {filteredData.topDevelopers && filteredData.topDevelopers.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">No developers yet</p>
            ) : (
              <div className="space-y-3">
                {(filteredData.topDevelopers || []).map((dev, idx) => (
                  <div key={dev.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/30">
                        {idx + 1}
                      </span>
                      {dev.avatarUrl ? (
                        <img src={dev.avatarUrl} alt={dev.name} className="h-8 w-8 rounded-full" />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          {dev.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{dev.name}</p>
                        <p className="text-xs text-slate-500">{dev.commits} commits</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={cn('font-bold', getScoreColor(dev.dqs))}>{dev.dqs}</p>
                      <p className="text-xs text-slate-500">DQS</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Teams */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-500" />
              Top Teams
            </CardTitle>
            <Link to="/teams" className="text-sm text-blue-600 hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {filteredData.topTeams && filteredData.topTeams.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">No teams yet</p>
            ) : (
              <div className="space-y-3">
                {(filteredData.topTeams || []).map((team, idx) => (
                  <div key={team.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-100 text-xs font-bold text-purple-600 dark:bg-purple-900/30">
                        {idx + 1}
                      </span>
                      <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
                        <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <Link to={`/teams/${team.id}`} className="font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100">
                          {team.name}
                        </Link>
                        <p className="text-xs text-slate-500">{team.memberCount} members</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={cn('font-bold', getScoreColor(team.avgDqs))}>{team.avgDqs}</p>
                      <p className="text-xs text-slate-500">Avg DQS</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>


      {/* Recent Activity & Alerts */}
      <motion.div variants={itemVariants} className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-500" />
              Recent Activity
            </CardTitle>
            <Link to="/commits" className="text-sm text-blue-600 hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {filteredData.recentActivity && filteredData.recentActivity.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">No recent activity</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {(filteredData.recentActivity || []).map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3">
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                      <GitCommit className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {activity.message}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500">{activity.author}</span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500">{activity.repository}</span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500">
                          {new Date(activity.timestamp).toLocaleDateString()}
                        </span>
                        {activity.classification && (
                          <CommitTypeBadge type={activity.classification} />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Alerts & Notifications
            </CardTitle>
            <Badge variant={(filteredData.alerts && filteredData.alerts.length > 0) ? 'danger' : 'secondary'}>
              {filteredData.alerts ? filteredData.alerts.length : 0}
            </Badge>
          </CardHeader>
          <CardContent>
            {filteredData.alerts && filteredData.alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Shield className="h-12 w-12 text-green-300 dark:text-green-600" />
                <p className="mt-4 text-sm text-slate-500">All systems healthy</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {(filteredData.alerts || []).map((alert) => (
                  <div
                    key={alert.id}
                    className={cn(
                      'rounded-lg border p-3',
                      alert.severity === 'high'
                        ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/10'
                        : 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/10'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle
                        className={cn(
                          'h-5 w-5 mt-0.5',
                          alert.severity === 'high' ? 'text-red-500' : 'text-amber-500'
                        )}
                      />
                      <div className="flex-1">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{alert.title}</p>
                        <p className="text-sm text-slate-500">{alert.description}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {new Date(alert.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
