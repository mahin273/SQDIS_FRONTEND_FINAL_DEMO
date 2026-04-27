import { useState, useEffect, useRef } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Mail,
  Calendar,
  GitCommit,
  GitPullRequest,
  Bug,
  TrendingUp,
  TrendingDown,
  ArrowLeft,
  User,
  Users,
  Shield,
} from 'lucide-react'
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  Badge, 
  Progress, 
  Avatar, 
  PeriodSelector, 
  type TimePeriod,
  ErrorBoundary,
  Skeleton,
  SkeletonText,
  SkeletonCard,
  SkeletonAvatar,
  SkeletonChart,
  SectionError,
  EmptyState,
} from '@/components/ui'
import { ScoreGauge, TrendChart, CommitChart } from '@/components/charts'
import { cn } from '@/lib/utils'
import { developersService } from '@/services'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardNavigation'
import { usePrefetch } from '@/hooks/usePrefetch'
import { KeyboardShortcutsHelp, developerProfileShortcuts } from '@/components/common/KeyboardShortcutsHelp'

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

interface Developer {
  id: string
  name: string
  email: string
  avatarUrl?: string
  role: string
  joinedAt: string
  dqs: number
  dqsTrend: number
  totalCommits: number
  bugsFixes: number
  reviewsCompleted: number
  teams: { id: string; name: string; role: string; joinedAt?: string }[]
}

interface ShapExplanation {
  feature: string
  value: number
  contribution: number
}

interface ScoreHistory {
  date: string
  value: number
}

interface CommitHistory {
  date: string
  feature: number
  bugfix: number
  refactor: number
  docs: number
  other: number
}

interface RecentCommit {
  id: string
  sha: string
  message: string
  classification: string
  date: string
}

interface ReviewStats {
  totalReviews: number
  avgTurnaround: string
  approvalRate: number
  commentsPerReview: number
}

interface EnhancedReviewStats {
  totalReviews: number
  approvalRate: number
  avgTurnaroundMinutes: number
  turnaroundDistribution: {
    FAST: number
    NORMAL: number
    SLOW: number
  }
}

interface ReviewActivityData {
  date: string
  reviewCount: number
  avgTurnaroundMinutes: number
}

function CommitTypeBadge({ type }: { type: string }) {
  const variants: Record<string, 'success' | 'warning' | 'default' | 'secondary'> = {
    FEATURE: 'success',
    BUGFIX: 'warning',
    REFACTOR: 'default',
    DOCUMENTATION: 'secondary',
  }
  
  // Add icons for non-color indicators (WCAG 2.1 AA compliance)
  const icons: Record<string, React.ReactNode> = {
    FEATURE: <GitCommit className="h-3 w-3 mr-1" aria-hidden="true" />,
    BUGFIX: <Bug className="h-3 w-3 mr-1" aria-hidden="true" />,
    REFACTOR: <TrendingUp className="h-3 w-3 mr-1" aria-hidden="true" />,
    DOCUMENTATION: <Mail className="h-3 w-3 mr-1" aria-hidden="true" />,
  }
  
  return (
    <Badge variant={variants[type] || 'secondary'} className="flex items-center" aria-label={`Commit type: ${type}`}>
      {icons[type]}
      {type}
    </Badge>
  )
}

export function DeveloperProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { prefetchDeveloperList, prefetchLeaderboard } = usePrefetch()
  const [developer, setDeveloper] = useState<Developer | null>(null)
  const [shapExplanation, setShapExplanation] = useState<ShapExplanation[]>([])
  const [scoreHistory, setScoreHistory] = useState<ScoreHistory[]>([])
  const [commitHistory, setCommitHistory] = useState<CommitHistory[]>([])
  const [recentCommits, setRecentCommits] = useState<RecentCommit[]>([])
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null)
  const [enhancedReviewStats, setEnhancedReviewStats] = useState<EnhancedReviewStats | null>(null)
  const [reviewActivityData, setReviewActivityData] = useState<ReviewActivityData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('month')
  const [isLoadingScoreHistory, setIsLoadingScoreHistory] = useState(false)
  
  // Section-specific loading and error states
  const [sectionStates, setSectionStates] = useState({
    shap: { loading: false, error: null as string | null },
    reviewStats: { loading: false, error: null as string | null },
    scoreHistory: { loading: false, error: null as string | null },
    commitHistory: { loading: false, error: null as string | null },
    recentCommits: { loading: false, error: null as string | null },
    reviewActivity: { loading: false, error: null as string | null },
  })

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'alt+b': () => navigate('/developers'), // Back to developers list
    'alt+w': () => setSelectedPeriod('week'), // Week view
    'alt+m': () => setSelectedPeriod('month'), // Month view
    'alt+q': () => setSelectedPeriod('quarter'), // Quarter view
    'alt+y': () => setSelectedPeriod('year'), // Year view
  })

  // Retry functions for each section
  const retryScoreHistory = async () => {
    if (!id) return
    setSectionStates(prev => ({ ...prev, scoreHistory: { loading: true, error: null } }))
    try {
      const { startDate, endDate, granularity } = getDateRangeForPeriod(selectedPeriod)
      const historyData = await developersService.getDqsHistory(id, { startDate, endDate, granularity })
      if (historyData && Array.isArray(historyData)) {
        setScoreHistory(historyData.map((item: any, index: number) => ({
          date: item.date || `Week ${index + 1}`,
          value: item.score || item.value || 0,
        })))
      }
      setSectionStates(prev => ({ ...prev, scoreHistory: { loading: false, error: null } }))
    } catch (err: any) {
      setSectionStates(prev => ({ 
        ...prev, 
        scoreHistory: { loading: false, error: err.response?.data?.message || 'Failed to load score history' } 
      }))
    }
  }

  const retryCommitHistory = async () => {
    if (!id) return
    setSectionStates(prev => ({ ...prev, commitHistory: { loading: true, error: null } }))
    try {
      const commitsData = await developersService.getCommitHistory(id, 7)
      if (commitsData && Array.isArray(commitsData)) {
        setCommitHistory(commitsData)
      }
      setSectionStates(prev => ({ ...prev, commitHistory: { loading: false, error: null } }))
    } catch (err: any) {
      setSectionStates(prev => ({ 
        ...prev, 
        commitHistory: { loading: false, error: err.response?.data?.message || 'Failed to load commit history' } 
      }))
    }
  }

  const retryRecentCommits = async () => {
    if (!id) return
    setSectionStates(prev => ({ ...prev, recentCommits: { loading: true, error: null } }))
    try {
      const recentData = await developersService.getRecentCommits(id, 10)
      if (recentData && Array.isArray(recentData)) {
        setRecentCommits(recentData.map((commit: any) => ({
          id: commit.id,
          sha: commit.sha?.substring(0, 7) || commit.id.substring(0, 7),
          message: commit.message,
          classification: commit.classification || 'OTHER',
          date: formatRelativeTime(commit.createdAt || commit.date),
        })))
      }
      setSectionStates(prev => ({ ...prev, recentCommits: { loading: false, error: null } }))
    } catch (err: any) {
      setSectionStates(prev => ({ 
        ...prev, 
        recentCommits: { loading: false, error: err.response?.data?.message || 'Failed to load recent commits' } 
      }))
    }
  }

  const retryReviewStats = async () => {
    if (!id) return
    setSectionStates(prev => ({ ...prev, reviewStats: { loading: true, error: null } }))
    try {
      const reviewStatsData = await developersService.getReviewStats(id)
      if (reviewStatsData) {
        setEnhancedReviewStats(reviewStatsData)
      }
      setSectionStates(prev => ({ ...prev, reviewStats: { loading: false, error: null } }))
    } catch (err: any) {
      setSectionStates(prev => ({ 
        ...prev, 
        reviewStats: { loading: false, error: err.response?.data?.message || 'Failed to load review statistics' } 
      }))
    }
  }

  const retryReviewActivity = async () => {
    if (!id) return
    setSectionStates(prev => ({ ...prev, reviewActivity: { loading: true, error: null } }))
    try {
      const activityData = await developersService.getReviewActivityTrend(id, 30)
      if (activityData && Array.isArray(activityData)) {
        setReviewActivityData(activityData)
      }
      setSectionStates(prev => ({ ...prev, reviewActivity: { loading: false, error: null } }))
    } catch (err: any) {
      setSectionStates(prev => ({ 
        ...prev, 
        reviewActivity: { loading: false, error: err.response?.data?.message || 'Failed to load review activity' } 
      }))
    }
  }

  useEffect(() => {
    if (!id) return

    const fetchDeveloperData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        // Fetch developer profile
        const profileData = await developersService.getById(id)
        setDeveloper(profileData.developer || profileData)
        
        // Set SHAP explanation if available
        if (profileData.shapExplanation) {
          setShapExplanation(profileData.shapExplanation)
        }
        
        // Set review stats if available
        if (profileData.reviewStats) {
          setReviewStats(profileData.reviewStats)
        }

        // Fetch score history with initial period
        try {
          const { startDate, endDate, granularity } = getDateRangeForPeriod(selectedPeriod)
          const historyData = await developersService.getDqsHistory(id, { startDate, endDate, granularity })
          if (historyData && Array.isArray(historyData)) {
            setScoreHistory(historyData.map((item: any, index: number) => ({
              date: item.date || `Week ${index + 1}`,
              value: item.score || item.value || 0,
            })))
          }
        } catch {
          // Score history not available
        }

        // Fetch commit history
        try {
          const commitsData = await developersService.getCommitHistory(id, 7)
          if (commitsData && Array.isArray(commitsData)) {
            setCommitHistory(commitsData)
          }
        } catch {
          // Commit history not available
        }

        // Fetch recent commits
        try {
          const recentData = await developersService.getRecentCommits(id, 10)
          if (recentData && Array.isArray(recentData)) {
            setRecentCommits(recentData.map((commit: any) => ({
              id: commit.id,
              sha: commit.sha?.substring(0, 7) || commit.id.substring(0, 7),
              message: commit.message,
              classification: commit.classification || 'OTHER',
              date: formatRelativeTime(commit.createdAt || commit.date),
            })))
          }
        } catch {
          // Recent commits not available
        }

        // Fetch enhanced review statistics
        try {
          const reviewStatsData = await developersService.getReviewStats(id)
          if (reviewStatsData) {
            setEnhancedReviewStats(reviewStatsData)
          }
        } catch {
          // Review stats not available
        }

        // Fetch review activity trend
        try {
          const activityData = await developersService.getReviewActivityTrend(id, 30)
          if (activityData && Array.isArray(activityData)) {
            setReviewActivityData(activityData)
          }
        } catch {
          // Review activity not available
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load developer profile')
      } finally {
        setIsLoading(false)
      }
    }

    fetchDeveloperData()
  }, [id, selectedPeriod])

  // Prefetch likely next pages after initial load
  useEffect(() => {
    if (!isLoading && developer) {
      // Prefetch developer list and leaderboard since users often navigate back
      prefetchDeveloperList()
      prefetchLeaderboard()
    }
  }, [isLoading, developer, prefetchDeveloperList, prefetchLeaderboard])

  // Separate effect for period changes to show loading state
  useEffect(() => {
    if (!id || isLoading) return

    const fetchScoreHistoryForPeriod = async () => {
      setIsLoadingScoreHistory(true)
      try {
        const { startDate, endDate, granularity } = getDateRangeForPeriod(selectedPeriod)
        const historyData = await developersService.getDqsHistory(id, { startDate, endDate, granularity })
        if (historyData && Array.isArray(historyData)) {
          setScoreHistory(historyData.map((item: any, index: number) => ({
            date: item.date || `Week ${index + 1}`,
            value: item.score || item.value || 0,
          })))
        }
      } catch {
        // Score history not available
      } finally {
        setIsLoadingScoreHistory(false)
      }
    }

    fetchScoreHistoryForPeriod()
  }, [selectedPeriod, id, isLoading])

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Back button skeleton */}
        <Skeleton height={20} width={150} />
        
        {/* Profile Header Skeleton */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <SkeletonAvatar size="xl" />
              <div className="flex-1 space-y-3">
                <Skeleton height={32} width="60%" />
                <div className="flex flex-wrap gap-4">
                  <Skeleton height={16} width={200} />
                  <Skeleton height={16} width={150} />
                </div>
              </div>
              <Skeleton variant="circular" height={120} width={120} />
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid Skeleton */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>

        {/* Main Content Skeleton */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SkeletonCard />
          </div>
          <SkeletonCard />
        </div>

        {/* Charts Skeleton */}
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (error || !developer) {
    return (
      <div className="space-y-6">
        <Link
          to="/developers"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Developers
        </Link>
        <Card>
          <CardContent className="py-12">
            <SectionError
              title={error || 'Developer not found'}
              message="The developer profile could not be loaded. Please try again."
              onRetry={() => window.location.reload()}
              size="lg"
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
        role="main"
        aria-label="Developer profile page"
      >
      {/* Back button */}
      <motion.div variants={itemVariants}>
        <Link
          to="/developers"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          aria-label="Navigate back to developers list"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Developers
        </Link>
      </motion.div>

      {/* Profile Header - Mobile Optimized */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="p-4 sm:p-6">
            <header className="flex flex-col gap-4 sm:gap-6 sm:flex-row sm:items-center">
              {/* Mobile: Avatar and Score side by side */}
              <div className="flex items-center justify-between sm:block">
                <Avatar
                  src={developer.avatarUrl || undefined}
                  alt={`${developer.name}'s profile picture`}
                  size="xl"
                  className="sm:mb-0"
                />
                {/* Score gauge on mobile - smaller size */}
                <div className="sm:hidden" role="img" aria-label={`Developer Quality Score: ${developer.dqs || 0}`}>
                  <ScoreGauge score={developer.dqs || 0} size="sm" />
                </div>
              </div>
              <div className="flex-1">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {developer.name}
                </h1>
                <div className="mt-2 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-4 text-sm text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1 break-all">
                    <Mail className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                    <span aria-label="Email address" className="truncate">{developer.email}</span>
                  </span>
                  {developer.joinedAt && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                      <time dateTime={developer.joinedAt} aria-label="Join date">
                        Joined {new Date(developer.joinedAt).toLocaleDateString()}
                      </time>
                    </span>
                  )}
                </div>
              </div>
              {/* Score gauge on desktop */}
              <div className="hidden sm:flex items-center gap-6" role="img" aria-label={`Developer Quality Score: ${developer.dqs || 0}`}>
                <ScoreGauge score={developer.dqs || 0} size="md" />
              </div>
            </header>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Grid - Mobile Optimized with 2 columns */}
      <motion.div variants={itemVariants} className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4" role="region" aria-label="Developer statistics">
        <Card hover className="touch-manipulation">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
              <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30" aria-hidden="true">
                <GitCommit className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="w-full">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total Commits</p>
                <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100" aria-label={`${developer.totalCommits || 0} total commits`}>
                  {developer.totalCommits || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover className="touch-manipulation">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
              <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900/30" aria-hidden="true">
                <Bug className="h-4 w-4 sm:h-5 sm:w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="w-full">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Bugs Fixed</p>
                <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100" aria-label={`${developer.bugsFixes || 0} bugs fixed`}>
                  {developer.bugsFixes || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover className="touch-manipulation">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
              <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30" aria-hidden="true">
                <GitPullRequest className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="w-full">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Reviews</p>
                <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100" aria-label={`${developer.reviewsCompleted || 0} reviews completed`}>
                  {developer.reviewsCompleted || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover className="touch-manipulation">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
              <div className={cn(
                "rounded-lg p-2",
                (developer.dqsTrend || 0) >= 0 
                  ? "bg-green-100 dark:bg-green-900/30" 
                  : "bg-red-100 dark:bg-red-900/30"
              )} aria-hidden="true">
                {(developer.dqsTrend || 0) >= 0 ? (
                  <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                ) : (
                  <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5 text-red-600 dark:text-red-400" />
                )}
              </div>
              <div className="w-full">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">DQS Trend</p>
                <div className="flex items-center gap-1 sm:gap-2">
                  <p className={cn(
                    'text-lg sm:text-xl font-bold',
                    (developer.dqsTrend || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                  )} aria-label={`DQS trend: ${(developer.dqsTrend || 0) >= 0 ? 'up' : 'down'} ${Math.abs(developer.dqsTrend || 0)} percent`}>
                    {(developer.dqsTrend || 0) >= 0 ? '+' : ''}{developer.dqsTrend || 0}%
                  </p>
                  <span className={cn(
                    'text-xs font-medium',
                    (developer.dqsTrend || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                  )}>
                    {(developer.dqsTrend || 0) >= 0 ? '↑ Up' : '↓ Down'}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Team Membership Section - Mobile Optimized */}
      {developer.teams && developer.teams.length > 0 && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Users className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                Team Memberships
              </CardTitle>
            </CardHeader>
            <CardContent>
              <nav className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" aria-label="Team memberships">
                {developer.teams.map((team) => (
                  <Link
                    key={team.id}
                    to={`/teams/${team.id}`}
                    className="group block rounded-lg border border-slate-200 p-3 sm:p-4 transition-all hover:border-blue-500 hover:shadow-md dark:border-slate-700 dark:hover:border-blue-400 touch-manipulation min-h-[44px] flex items-center"
                    aria-label={`View ${team.name} team details. Role: ${team.role}${team.joinedAt ? `, joined ${new Date(team.joinedAt).toLocaleDateString()}` : ''}`}
                  >
                    <div className="flex items-start justify-between w-full">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm sm:text-base text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400 truncate">
                          {team.name}
                        </h3>
                        {team.joinedAt && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <time dateTime={team.joinedAt}>
                              Joined {new Date(team.joinedAt).toLocaleDateString()}
                            </time>
                          </p>
                        )}
                      </div>
                      <Badge
                        variant={team.role === 'LEAD' ? 'default' : 'secondary'}
                        className="flex items-center gap-1 ml-2 flex-shrink-0"
                        aria-label={`Team role: ${team.role}`}
                      >
                        {team.role === 'LEAD' && <Shield className="h-3 w-3" aria-hidden="true" />}
                        <span className="hidden sm:inline">{team.role}</span>
                        <span className="sm:hidden">{team.role === 'LEAD' ? 'L' : 'M'}</span>
                      </Badge>
                    </div>
                  </Link>
                ))}
              </nav>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* SHAP Explanation */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>DQS Score Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {sectionStates.shap.loading ? (
                <div className="space-y-4" aria-live="polite" aria-busy="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Skeleton height={16} width="40%" />
                        <Skeleton height={16} width={50} />
                      </div>
                      <Skeleton height={8} />
                    </div>
                  ))}
                </div>
              ) : sectionStates.shap.error ? (
                <SectionError
                  title="Failed to load score breakdown"
                  message={sectionStates.shap.error}
                  onRetry={() => {
                    // SHAP data is loaded with initial profile, so retry by reloading
                    window.location.reload()
                  }}
                  size="sm"
                />
              ) : shapExplanation.length === 0 ? (
                <EmptyState
                  title="No score breakdown available"
                  description="Score breakdown data is not available for this developer"
                  size="sm"
                />
              ) : (
                <div className="space-y-4" role="list" aria-label="DQS score breakdown by feature">
                  {shapExplanation.map((item) => (
                    <div key={item.feature} role="listitem">
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="text-slate-700 dark:text-slate-300">{item.feature}</span>
                        <span className="font-medium text-slate-900 dark:text-slate-100" aria-label={`${item.feature}: ${item.value} percent`}>
                          {item.value}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress
                          value={item.value}
                          variant={item.value >= 80 ? 'success' : item.value >= 60 ? 'default' : 'warning'}
                          size="sm"
                          className="flex-1"
                          aria-label={`${item.feature} progress bar`}
                        />
                        <span className="w-12 text-right text-xs text-slate-500" aria-label={`Contribution: plus ${item.contribution}`}>
                          +{item.contribution}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Basic Review Stats (kept for backward compatibility) */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Review Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              {sectionStates.reviewStats.loading ? (
                <div className="space-y-4" aria-live="polite" aria-busy="true">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <Skeleton height={16} width="40%" />
                      <Skeleton height={16} width={60} />
                    </div>
                  ))}
                </div>
              ) : sectionStates.reviewStats.error ? (
                <SectionError
                  title="Failed to load review stats"
                  message={sectionStates.reviewStats.error}
                  onRetry={retryReviewStats}
                  size="sm"
                />
              ) : !reviewStats && !enhancedReviewStats ? (
                <EmptyState
                  title="No review statistics"
                  description="Review statistics are not available for this developer"
                  size="sm"
                />
              ) : (
                <dl className="space-y-4">
                  <div className="flex items-center justify-between">
                    <dt className="text-sm text-slate-500 dark:text-slate-400">Total Reviews</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100" aria-label={`${enhancedReviewStats?.totalReviews || reviewStats?.totalReviews || 0} total reviews`}>
                      {enhancedReviewStats?.totalReviews || reviewStats?.totalReviews || 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-sm text-slate-500 dark:text-slate-400">Avg Turnaround</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100" aria-label={`Average turnaround time: ${enhancedReviewStats ? `${Math.round(enhancedReviewStats.avgTurnaroundMinutes / 60)} hours` : reviewStats?.avgTurnaround || 'not available'}`}>
                      {enhancedReviewStats 
                        ? `${Math.round(enhancedReviewStats.avgTurnaroundMinutes / 60)}h`
                        : reviewStats?.avgTurnaround || 'N/A'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-sm text-slate-500 dark:text-slate-400">Approval Rate</dt>
                    <dd className="font-semibold text-green-600 dark:text-green-400" aria-label={`Approval rate: ${enhancedReviewStats?.approvalRate?.toFixed(1) || reviewStats?.approvalRate || 0} percent`}>
                      {enhancedReviewStats?.approvalRate?.toFixed(1) || reviewStats?.approvalRate || 0}%
                    </dd>
                  </div>
                  {reviewStats?.commentsPerReview && (
                    <div className="flex items-center justify-between">
                      <dt className="text-sm text-slate-500 dark:text-slate-400">Comments/Review</dt>
                      <dd className="font-semibold text-slate-900 dark:text-slate-100" aria-label={`${reviewStats.commentsPerReview} comments per review on average`}>
                        {reviewStats.commentsPerReview}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Enhanced Review Statistics Section */}
      {enhancedReviewStats && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Detailed Review Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {/* Approval Rate Visualization */}
                <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 p-6 dark:border-slate-700">
                  <h3 className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                    Approval Rate
                  </h3>
                  <ScoreGauge 
                    score={Math.round(enhancedReviewStats.approvalRate)} 
                    size="md" 
                    showLabel={false}
                  />
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {enhancedReviewStats.approvalRate.toFixed(1)}% of reviews approved
                  </p>
                </div>

                {/* Turnaround Time Breakdown */}
                <div className="rounded-lg border border-slate-200 p-6 dark:border-slate-700">
                  <h3 className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                    Turnaround Distribution
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <span className="h-2 w-2 rounded-full bg-green-500"></span>
                          Fast (&lt;4h)
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {enhancedReviewStats.turnaroundDistribution.FAST}
                        </span>
                      </div>
                      <Progress
                        value={(enhancedReviewStats.turnaroundDistribution.FAST / enhancedReviewStats.totalReviews) * 100}
                        variant="success"
                        size="sm"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                          Normal (4-24h)
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {enhancedReviewStats.turnaroundDistribution.NORMAL}
                        </span>
                      </div>
                      <Progress
                        value={(enhancedReviewStats.turnaroundDistribution.NORMAL / enhancedReviewStats.totalReviews) * 100}
                        variant="default"
                        size="sm"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                          Slow (&gt;24h)
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {enhancedReviewStats.turnaroundDistribution.SLOW}
                        </span>
                      </div>
                      <Progress
                        value={(enhancedReviewStats.turnaroundDistribution.SLOW / enhancedReviewStats.totalReviews) * 100}
                        variant="warning"
                        size="sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Average Turnaround Time */}
                <div className="flex flex-col justify-center rounded-lg border border-slate-200 p-6 dark:border-slate-700">
                  <h3 className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    Average Turnaround Time
                  </h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                      {Math.round(enhancedReviewStats.avgTurnaroundMinutes / 60)}
                    </span>
                    <span className="text-lg text-slate-500 dark:text-slate-400">hours</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {Math.round(enhancedReviewStats.avgTurnaroundMinutes)} minutes average
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Review Turnaround Time Chart */}
      {(reviewActivityData.length > 0 || sectionStates.reviewActivity.loading || sectionStates.reviewActivity.error) && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Review Turnaround Trend (Last 30 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              {sectionStates.reviewActivity.loading ? (
                <SkeletonChart height={250} />
              ) : sectionStates.reviewActivity.error ? (
                <SectionError
                  title="Failed to load review activity"
                  message={sectionStates.reviewActivity.error}
                  onRetry={retryReviewActivity}
                  size="md"
                />
              ) : reviewActivityData.length === 0 ? (
                <EmptyState
                  title="No review activity"
                  description="Review activity data is not available for this developer"
                  size="md"
                />
              ) : (
                <TrendChart 
                  data={reviewActivityData.map(item => ({
                    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    value: Math.round(item.avgTurnaroundMinutes / 60), // Convert to hours
                  }))}
                  height={250}
                  color="purple"
                  valueFormatter={(v) => `${v}h`}
                />
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Score History Chart */}
      {(scoreHistory.length > 0 || sectionStates.scoreHistory.loading || sectionStates.scoreHistory.error) && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>DQS Score History</CardTitle>
                <PeriodSelector
                  value={selectedPeriod}
                  onChange={setSelectedPeriod}
                  aria-label="Select time period for score history"
                />
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingScoreHistory || sectionStates.scoreHistory.loading ? (
                <SkeletonChart height={250} aria-live="polite" aria-busy="true" />
              ) : sectionStates.scoreHistory.error ? (
                <SectionError
                  title="Failed to load score history"
                  message={sectionStates.scoreHistory.error}
                  onRetry={retryScoreHistory}
                  size="md"
                />
              ) : scoreHistory.length === 0 ? (
                <EmptyState
                  title="No score history"
                  description="Score history data is not available for the selected period"
                  size="md"
                />
              ) : (
                <div role="img" aria-label={`DQS score history chart showing ${scoreHistory.length} data points over ${selectedPeriod}`}>
                  <TrendChart data={scoreHistory} height={250} color="blue" />
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Commit History */}
      {(commitHistory.length > 0 || sectionStates.commitHistory.loading || sectionStates.commitHistory.error) && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Commit Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {sectionStates.commitHistory.loading ? (
                <SkeletonChart height={250} aria-live="polite" aria-busy="true" />
              ) : sectionStates.commitHistory.error ? (
                <SectionError
                  title="Failed to load commit activity"
                  message={sectionStates.commitHistory.error}
                  onRetry={retryCommitHistory}
                  size="md"
                />
              ) : commitHistory.length === 0 ? (
                <EmptyState
                  title="No commit activity"
                  description="Commit activity data is not available for this developer"
                  size="md"
                />
              ) : (
                <div role="img" aria-label={`Commit activity chart showing ${commitHistory.length} days of commit data by type`}>
                  <CommitChart data={commitHistory} height={250} />
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Recent Commits */}
      {(recentCommits.length > 0 || sectionStates.recentCommits.loading || sectionStates.recentCommits.error) && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Recent Commits</CardTitle>
            </CardHeader>
            <CardContent>
              {sectionStates.recentCommits.loading ? (
                <div className="space-y-3" aria-live="polite" aria-busy="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                      <div className="flex items-center gap-3 flex-1">
                        <Skeleton height={24} width={60} />
                        <Skeleton height={16} className="flex-1" />
                      </div>
                      <div className="flex items-center gap-3">
                        <Skeleton height={20} width={80} />
                        <Skeleton height={16} width={100} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : sectionStates.recentCommits.error ? (
                <SectionError
                  title="Failed to load recent commits"
                  message={sectionStates.recentCommits.error}
                  onRetry={retryRecentCommits}
                  size="md"
                />
              ) : recentCommits.length === 0 ? (
                <EmptyState
                  icon={GitCommit}
                  title="No recent commits"
                  description="This developer has no recent commits"
                  size="md"
                />
              ) : (
                <ul className="space-y-3" role="list" aria-label="Recent commits">
                  {recentCommits.map((commit) => (
                    <li
                      key={commit.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-3">
                        <code className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400" aria-label={`Commit SHA: ${commit.sha}`}>
                          {commit.sha}
                        </code>
                        <span className="text-sm text-slate-900 dark:text-slate-100">
                          {commit.message}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <CommitTypeBadge type={commit.classification} />
                        <time className="text-xs text-slate-500" dateTime={commit.date} aria-label={`Committed ${commit.date}`}>
                          {commit.date}
                        </time>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
    <KeyboardShortcutsHelp shortcuts={developerProfileShortcuts} pageName="Developer Profile" />
    </ErrorBoundary>
  )
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 60) return `${diffMins} minutes ago`
  if (diffHours < 24) return `${diffHours} hours ago`
  if (diffDays === 1) return '1 day ago'
  return `${diffDays} days ago`
}

function getDateRangeForPeriod(period: TimePeriod): { startDate: string; endDate: string; granularity: string } {
  const endDate = new Date()
  const startDate = new Date()
  let granularity = 'day'

  switch (period) {
    case 'week':
      startDate.setDate(endDate.getDate() - 7)
      granularity = 'day'
      break
    case 'month':
      startDate.setMonth(endDate.getMonth() - 1)
      granularity = 'day'
      break
    case 'quarter':
      startDate.setMonth(endDate.getMonth() - 3)
      granularity = 'week'
      break
    case 'year':
      startDate.setFullYear(endDate.getFullYear() - 1)
      granularity = 'month'
      break
  }

  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    granularity,
  }
}
