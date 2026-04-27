import { useState, useMemo, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  GitPullRequest,
  Clock,
  CheckCircle,
  XCircle,
  MessageSquare,
  Search,
  Filter,
  Trophy,
  Medal,
  TrendingUp,
  AlertCircle,
  ChevronUp,
  ChevronDown,
  Loader2,
  Download,
  Calendar,
  BarChart3,
  Users,
  ExternalLink,
  Sparkles,
  ThumbsUp,
  MessageCircle,
} from 'lucide-react'
import { Card, CardContent, Avatar, Input, Button, Dropdown, Badge } from '@/components/ui'
import type { ReviewState, TurnaroundClass } from '@/types'
import { reviewsService, type ReviewFilters } from '@/services/reviews.service'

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

// Types
interface ExtendedReview {
  id: string
  prTitle: string
  pullRequestTitle: string
  prNumber: number
  prUrl: string
  repositoryName: string
  reviewer: { id: string; name: string; avatarUrl?: string }
  state: ReviewState
  turnaroundMinutes: number
  turnaroundClass: TurnaroundClass
  submittedAt: string
  _count?: { comments: number }
}

interface TopReviewer {
  id: string
  name: string
  avatarUrl?: string
  reviewCount: number
  avgTurnaroundMinutes: number
  approvalRate: number
  constructiveComments: number
  rank: number
}

interface QualityMetrics {
  totalComments: number
  avgCommentsPerReview: number
  commentClassification: {
    CONSTRUCTIVE: number
    NITPICK: number
    NEUTRAL: number
  }
  reviewDepthScore: number
}

interface ActivityData {
  date: string
  reviewCount: number
  avgTurnaroundMinutes: number
}

interface Repository {
  id: string
  name: string
  fullName: string
}

type ViewType = 'all' | 'my_reviews' | 'reviews_on_my_prs' | 'team'
type SortField = 'submittedAt' | 'turnaroundMinutes' | 'state'
type SortDirection = 'asc' | 'desc'
type TimePeriod = 'week' | 'month' | 'quarter' | 'all'

// Helper functions
function getStateIcon(state: ReviewState) {
  switch (state) {
    case 'APPROVED':
      return <CheckCircle className="h-4 w-4 text-green-500" />
    case 'CHANGES_REQUESTED':
      return <XCircle className="h-4 w-4 text-red-500" />
    case 'COMMENTED':
      return <MessageSquare className="h-4 w-4 text-blue-500" />
    case 'DISMISSED':
      return <AlertCircle className="h-4 w-4 text-slate-400" />
    default:
      return null
  }
}

function getStateLabel(state: ReviewState): string {
  switch (state) {
    case 'APPROVED':
      return 'Approved'
    case 'CHANGES_REQUESTED':
      return 'Changes Requested'
    case 'COMMENTED':
      return 'Commented'
    case 'DISMISSED':
      return 'Dismissed'
    default:
      return state
  }
}

function getTurnaroundBadgeVariant(turnaroundClass: TurnaroundClass): 'success' | 'warning' | 'danger' {
  switch (turnaroundClass) {
    case 'FAST':
      return 'success'
    case 'NORMAL':
      return 'warning'
    case 'SLOW':
      return 'danger'
    default:
      return 'warning'
  }
}

function formatTurnaround(minutes: number): string {
  if (!minutes || minutes === 0) return '0m'
  if (minutes < 60) return `${Math.round(minutes)}m`
  if (minutes < 1440) return `${Math.round(minutes / 60)}h`
  return `${Math.round(minutes / 1440)}d`
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

function getDateRange(period: TimePeriod): { startDate?: string; endDate?: string } {
  const now = new Date()
  const endDate = now.toISOString().split('T')[0]
  
  switch (period) {
    case 'week': {
      const start = new Date(now)
      start.setDate(start.getDate() - 7)
      return { startDate: start.toISOString().split('T')[0], endDate }
    }
    case 'month': {
      const start = new Date(now)
      start.setMonth(start.getMonth() - 1)
      return { startDate: start.toISOString().split('T')[0], endDate }
    }
    case 'quarter': {
      const start = new Date(now)
      start.setMonth(start.getMonth() - 3)
      return { startDate: start.toISOString().split('T')[0], endDate }
    }
    default:
      return {}
  }
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 shadow-lg">
        <Trophy className="h-4 w-4 text-white" />
      </div>
    )
  }
  if (rank === 2) {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-300 to-slate-400 shadow">
        <Medal className="h-4 w-4 text-white" />
      </div>
    )
  }
  if (rank === 3) {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-600 to-amber-700 shadow">
        <Medal className="h-4 w-4 text-white" />
      </div>
    )
  }
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
      <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{rank}</span>
    </div>
  )
}

// Tab Button Component
function TabButton({ 
  active, 
  onClick, 
  children, 
  icon: Icon 
}: { 
  active: boolean
  onClick: () => void
  children: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
        active
          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
      }`}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  )
}


// Quality Metrics Card Component
function QualityMetricsCard({ metrics, loading }: { metrics: QualityMetrics | null; loading: boolean }) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!metrics) return null

  const total = metrics.commentClassification.CONSTRUCTIVE + 
                metrics.commentClassification.NITPICK + 
                metrics.commentClassification.NEUTRAL

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-5 w-5 text-purple-500" />
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Review Quality</h3>
        </div>
        
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-600 dark:text-slate-400">Avg Comments/Review</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {metrics.avgCommentsPerReview}
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-600 dark:text-slate-400">Review Depth Score</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {metrics.reviewDepthScore.toFixed(2)}
            </span>
          </div>

          <div className="space-y-2">
            <span className="text-sm text-slate-600 dark:text-slate-400">Comment Types</span>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 rounded-full"
                    style={{ width: `${total > 0 ? (metrics.commentClassification.CONSTRUCTIVE / total) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 w-20">
                  Constructive ({metrics.commentClassification.CONSTRUCTIVE})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${total > 0 ? (metrics.commentClassification.NEUTRAL / total) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 w-20">
                  Neutral ({metrics.commentClassification.NEUTRAL})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: `${total > 0 ? (metrics.commentClassification.NITPICK / total) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 w-20">
                  Nitpick ({metrics.commentClassification.NITPICK})
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Activity Chart Component (Simple bar chart)
function ActivityChart({ data, loading }: { data: ActivityData[]; loading: boolean }) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          </div>
        </CardContent>
      </Card>
    )
  }

  const maxCount = Math.max(...data.map(d => d.reviewCount), 1)
  const last14Days = data.slice(-14)

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-blue-500" />
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Review Activity (Last 14 Days)</h3>
        </div>
        
        <div className="flex items-end gap-1 h-32">
          {last14Days.map((day, index) => (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
              <div 
                className="w-full bg-blue-500 rounded-t transition-all hover:bg-blue-600"
                style={{ 
                  height: `${(day.reviewCount / maxCount) * 100}%`,
                  minHeight: day.reviewCount > 0 ? '4px' : '0'
                }}
                title={`${day.date}: ${day.reviewCount} reviews`}
              />
              {index % 2 === 0 && (
                <span className="text-[10px] text-slate-400 rotate-45 origin-left">
                  {new Date(day.date).getDate()}
                </span>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// Top Reviewers Leaderboard Component
function TopReviewersLeaderboard({ reviewers, loading }: { reviewers: TopReviewer[]; loading: boolean }) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Top Reviewers</h3>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Most active code reviewers
          </p>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {reviewers.length === 0 ? (
            <div className="px-6 py-8 text-center text-slate-500">No reviewers found</div>
          ) : (
            reviewers.map((reviewer) => (
              <Link
                key={reviewer.id}
                to={`/developers/${reviewer.id}`}
                className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div className="flex items-center gap-4">
                  <RankBadge rank={reviewer.rank} />
                  <Avatar src={reviewer.avatarUrl} alt={reviewer.name} size="sm" />
                  <div>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {reviewer.name}
                    </span>
                    <div className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {reviewer.reviewCount} reviews • {reviewer.constructiveComments} helpful
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="text-center">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatTurnaround(reviewer.avgTurnaroundMinutes)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Avg Time</div>
                  </div>
                  <div className="text-center">
                    <div className="font-semibold text-green-600 dark:text-green-400">
                      {reviewer.approvalRate}%
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Approval</div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Pending Reviews Section Component
function PendingReviewsSection({ reviews, loading }: { reviews: ExtendedReview[]; loading: boolean }) {
  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        </CardContent>
      </Card>
    )
  }

  if (reviews.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8">
          <CheckCircle className="h-12 w-12 text-green-500" />
          <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
            All caught up!
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            You have no pending reviews
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-900/10">
      <CardContent className="p-0">
        <div className="border-b border-amber-200 bg-amber-100/50 px-6 py-4 dark:border-amber-900/50 dark:bg-amber-900/20">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <h3 className="font-semibold text-amber-800 dark:text-amber-300">
              Pending Reviews ({reviews.length})
            </h3>
          </div>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            These pull requests are waiting for your review
          </p>
        </div>
        <div className="divide-y divide-amber-100 dark:divide-amber-900/30">
          {reviews.slice(0, 5).map((review) => (
            <div
              key={review.id}
              className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-amber-100/50 dark:hover:bg-amber-900/20"
            >
              <div className="flex items-center gap-4">
                <GitPullRequest className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {review.pullRequestTitle || review.prTitle}
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      #{review.prNumber}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                    <span>{review.repositoryName}</span>
                    <span>•</span>
                    <span>Waiting {formatRelativeTime(review.submittedAt)}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {review.prUrl && (
                  <a
                    href={review.prUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}


// Main ReviewsPage Component
export function ReviewsPage() {
  // State
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('submittedAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [stateFilter, setStateFilter] = useState<ReviewState | 'ALL'>('ALL')
  const [turnaroundFilter, setTurnaroundFilter] = useState<TurnaroundClass | 'ALL'>('ALL')
  const [viewType, setViewType] = useState<ViewType>('all')
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('month')
  const [repositoryFilter, setRepositoryFilter] = useState<string>('ALL')
  
  // Data state
  const [reviews, setReviews] = useState<ExtendedReview[]>([])
  const [pendingReviews, setPendingReviews] = useState<ExtendedReview[]>([])
  const [topReviewers, setTopReviewers] = useState<TopReviewer[]>([])
  const [qualityMetrics, setQualityMetrics] = useState<QualityMetrics | null>(null)
  const [activityData, setActivityData] = useState<ActivityData[]>([])
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [stats, setStats] = useState({ 
    totalReviews: 0, 
    avgTurnaround: 0, 
    approvalRate: 0,
    pendingCount: 0 
  })
  
  // Loading states
  const [loading, setLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(true)

  // Fetch reviews based on filters
  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true)
      const dateRange = getDateRange(timePeriod)
      
      const filters: ReviewFilters = {
        viewType,
        ...dateRange,
        limit: 100,
      }
      
      if (stateFilter !== 'ALL') filters.state = stateFilter
      if (turnaroundFilter !== 'ALL') filters.turnaroundClass = turnaroundFilter
      if (repositoryFilter !== 'ALL') filters.repositoryId = repositoryFilter

      const [allReviews, pending] = await Promise.all([
        reviewsService.getAll(filters),
        reviewsService.getPending(),
      ])
      
      const reviewsArr = Array.isArray(allReviews) ? allReviews : ((allReviews as { data?: unknown[] }).data || [])
      const pendingArr = Array.isArray(pending) ? pending : []
      
      const mapReview = (r: Record<string, unknown>): ExtendedReview => ({
        id: r.id as string,
        prTitle: (r.prTitle as string) || '',
        pullRequestTitle: (r.prTitle as string) || (r.pullRequestTitle as string) || 'Untitled PR',
        prNumber: (r.prNumber as number) || 0,
        prUrl: (r.prUrl as string) || '',
        repositoryName: ((r.repository as Record<string, unknown>)?.name as string) || 'Unknown',
        reviewer: (r.reviewer as { id: string; name: string; avatarUrl?: string }) || { id: '', name: 'Unknown', avatarUrl: '' },
        state: r.state as ReviewState,
        turnaroundMinutes: (r.turnaroundMinutes as number) || 0,
        turnaroundClass: r.turnaroundClass as TurnaroundClass,
        submittedAt: r.submittedAt as string,
        _count: r._count as { comments: number } | undefined,
      })
      
      const mappedReviews = reviewsArr.map(mapReview)
      setReviews(mappedReviews)
      setPendingReviews(pendingArr.map(mapReview))
      
      // Calculate stats
      if (mappedReviews.length > 0) {
        const totalTurnaround = mappedReviews.reduce((sum: number, r: ExtendedReview) => sum + (r.turnaroundMinutes || 0), 0)
        const avgTurnaround = totalTurnaround / mappedReviews.length
        const approvedCount = mappedReviews.filter((r: ExtendedReview) => r.state === 'APPROVED').length
        const approvalRate = (approvedCount / mappedReviews.length) * 100
        setStats({ 
          totalReviews: mappedReviews.length,
          avgTurnaround, 
          approvalRate: Math.round(approvalRate),
          pendingCount: pendingArr.length
        })
      } else {
        setStats({ totalReviews: 0, avgTurnaround: 0, approvalRate: 0, pendingCount: pendingArr.length })
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err)
    } finally {
      setLoading(false)
    }
  }, [viewType, timePeriod, stateFilter, turnaroundFilter, repositoryFilter])

  // Fetch analytics data
  const fetchAnalytics = useCallback(async () => {
    try {
      setAnalyticsLoading(true)
      const dateRange = getDateRange(timePeriod)
      
      const [leaderboard, quality, activity, repos] = await Promise.all([
        reviewsService.getLeaderboard(5),
        reviewsService.getQualityMetrics(dateRange.startDate, dateRange.endDate),
        reviewsService.getActivityTrend(30),
        reviewsService.getRepositoriesWithReviews(),
      ])
      
      // Map leaderboard
      const mappedLeaderboard: TopReviewer[] = (Array.isArray(leaderboard) ? leaderboard : []).map(
        (r: Record<string, unknown>, index: number) => ({
          id: ((r.reviewer as Record<string, unknown>)?.id as string) || '',
          name: ((r.reviewer as Record<string, unknown>)?.name as string) || 'Unknown',
          avatarUrl: (r.reviewer as Record<string, unknown>)?.avatarUrl as string | undefined,
          reviewCount: (r.reviewCount as number) || 0,
          avgTurnaroundMinutes: (r.avgTurnaroundMinutes as number) || 0,
          approvalRate: (r.approvalRate as number) || 0,
          constructiveComments: (r.constructiveComments as number) || 0,
          rank: index + 1,
        })
      )
      
      setTopReviewers(mappedLeaderboard)
      setQualityMetrics(quality)
      setActivityData(Array.isArray(activity) ? activity : [])
      setRepositories(Array.isArray(repos) ? repos : [])
    } catch (err) {
      console.error('Failed to fetch analytics:', err)
    } finally {
      setAnalyticsLoading(false)
    }
  }, [timePeriod])

  // Initial load
  useEffect(() => {
    fetchReviews()
    fetchAnalytics()
  }, [fetchReviews, fetchAnalytics])

  // Filter and sort reviews
  const filteredAndSortedReviews = useMemo(() => {
    return reviews
      .filter((review) => {
        const title = review.pullRequestTitle || review.prTitle || ''
        const reviewerName = review.reviewer?.name || ''
        const repoName = review.repositoryName || ''
        
        const matchesSearch =
          title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          reviewerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          repoName.toLowerCase().includes(searchQuery.toLowerCase())
        
        return matchesSearch
      })
      .sort((a, b) => {
        let aVal: string | number
        let bVal: string | number

        switch (sortField) {
          case 'submittedAt':
            aVal = new Date(a.submittedAt).getTime()
            bVal = new Date(b.submittedAt).getTime()
            break
          case 'turnaroundMinutes':
            aVal = a.turnaroundMinutes || 0
            bVal = b.turnaroundMinutes || 0
            break
          case 'state':
            aVal = a.state
            bVal = b.state
            break
          default:
            aVal = new Date(a.submittedAt).getTime()
            bVal = new Date(b.submittedAt).getTime()
        }

        if (typeof aVal === 'string') {
          return sortDirection === 'asc'
            ? aVal.localeCompare(bVal as string)
            : (bVal as string).localeCompare(aVal)
        }
        return sortDirection === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number)
      })
  }, [reviews, searchQuery, sortField, sortDirection])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const handleExport = async () => {
    try {
      const dateRange = getDateRange(timePeriod)
      const filters: ReviewFilters = {
        viewType,
        ...dateRange,
      }
      if (stateFilter !== 'ALL') filters.state = stateFilter
      if (repositoryFilter !== 'ALL') filters.repositoryId = repositoryFilter

      const blob = await reviewsService.exportReviews(filters)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `reviews-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      console.error('Failed to export reviews:', err)
    }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortDirection === 'asc' ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    )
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Code Reviews</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Track and manage code review activity across your organization
          </p>
        </div>
        <Button variant="outline" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </motion.div>

      {/* View Type Tabs */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-2">
        <TabButton 
          active={viewType === 'all'} 
          onClick={() => setViewType('all')}
          icon={GitPullRequest}
        >
          All Reviews
        </TabButton>
        <TabButton 
          active={viewType === 'my_reviews'} 
          onClick={() => setViewType('my_reviews')}
          icon={Users}
        >
          My Reviews
        </TabButton>
        <TabButton 
          active={viewType === 'reviews_on_my_prs'} 
          onClick={() => setViewType('reviews_on_my_prs')}
          icon={MessageCircle}
        >
          Reviews on My PRs
        </TabButton>
        
        <div className="ml-auto flex items-center gap-2">
          <Dropdown
            trigger={
              <Button variant="outline" size="sm">
                <Calendar className="mr-2 h-4 w-4" />
                {timePeriod === 'week' ? 'This Week' : 
                 timePeriod === 'month' ? 'This Month' : 
                 timePeriod === 'quarter' ? 'This Quarter' : 'All Time'}
              </Button>
            }
          >
            <button
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setTimePeriod('week')}
            >
              This Week
            </button>
            <button
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setTimePeriod('month')}
            >
              This Month
            </button>
            <button
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setTimePeriod('quarter')}
            >
              This Quarter
            </button>
            <button
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setTimePeriod('all')}
            >
              All Time
            </button>
          </Dropdown>
        </div>
      </motion.div>

      {/* Stats Overview */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <GitPullRequest className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.totalReviews}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Total Reviews</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.pendingCount}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Pending</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : formatTurnaround(stats.avgTurnaround)}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Avg Turnaround</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <ThumbsUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : `${stats.approvalRate}%`}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Approval Rate</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Pending Reviews */}
      <motion.div variants={itemVariants}>
        <PendingReviewsSection reviews={pendingReviews} loading={loading} />
      </motion.div>

      {/* Analytics Row */}
      <motion.div variants={itemVariants} className="grid gap-4 lg:grid-cols-2">
        <ActivityChart data={activityData} loading={analyticsLoading} />
        <QualityMetricsCard metrics={qualityMetrics} loading={analyticsLoading} />
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Review History */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Review History
            </h2>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Search reviews..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="h-4 w-4" />}
                className="max-w-sm"
              />
            </div>
            
            {/* Repository Filter */}
            <Dropdown
              trigger={
                <Button variant="outline" size="sm">
                  <Filter className="mr-2 h-4 w-4" />
                  Repo: {repositoryFilter === 'ALL' ? 'All' : repositories.find(r => r.id === repositoryFilter)?.name || 'All'}
                </Button>
              }
            >
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setRepositoryFilter('ALL')}
              >
                All Repositories
              </button>
              {repositories.map((repo) => (
                <button
                  key={repo.id}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                  onClick={() => setRepositoryFilter(repo.id)}
                >
                  {repo.name}
                </button>
              ))}
            </Dropdown>

            {/* State Filter */}
            <Dropdown
              trigger={
                <Button variant="outline" size="sm">
                  <Filter className="mr-2 h-4 w-4" />
                  State: {stateFilter === 'ALL' ? 'All' : getStateLabel(stateFilter)}
                </Button>
              }
            >
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setStateFilter('ALL')}
              >
                All States
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setStateFilter('APPROVED')}
              >
                Approved
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setStateFilter('CHANGES_REQUESTED')}
              >
                Changes Requested
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setStateFilter('COMMENTED')}
              >
                Commented
              </button>
            </Dropdown>

            {/* Turnaround Filter */}
            <Dropdown
              trigger={
                <Button variant="outline" size="sm">
                  <Clock className="mr-2 h-4 w-4" />
                  Speed: {turnaroundFilter === 'ALL' ? 'All' : turnaroundFilter}
                </Button>
              }
            >
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setTurnaroundFilter('ALL')}
              >
                All
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setTurnaroundFilter('FAST')}
              >
                Fast (&lt;4h)
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setTurnaroundFilter('NORMAL')}
              >
                Normal (4-24h)
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setTurnaroundFilter('SLOW')}
              >
                Slow (&gt;24h)
              </button>
            </Dropdown>
          </div>

          {/* Review History Table */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-500 dark:text-slate-400">
                        Pull Request
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-500 dark:text-slate-400">
                        Reviewer
                      </th>
                      <th
                        className="cursor-pointer px-4 py-3 text-left text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        onClick={() => handleSort('state')}
                      >
                        <div className="flex items-center gap-1">
                          State
                          <SortIcon field="state" />
                        </div>
                      </th>
                      <th
                        className="cursor-pointer px-4 py-3 text-left text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        onClick={() => handleSort('turnaroundMinutes')}
                      >
                        <div className="flex items-center gap-1">
                          Turnaround
                          <SortIcon field="turnaroundMinutes" />
                        </div>
                      </th>
                      <th
                        className="cursor-pointer px-4 py-3 text-left text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        onClick={() => handleSort('submittedAt')}
                      >
                        <div className="flex items-center gap-1">
                          Date
                          <SortIcon field="submittedAt" />
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-500 dark:text-slate-400">
                        Link
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-blue-600" />
                        </td>
                      </tr>
                    ) : filteredAndSortedReviews.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center">
                          <GitPullRequest className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto" />
                          <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                            No reviews found
                          </h3>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Try adjusting your search or filters
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredAndSortedReviews.slice(0, 20).map((review, index) => (
                        <motion.tr
                          key={review.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.03 }}
                          className="border-b border-slate-100 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-4 py-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <GitPullRequest className="h-4 w-4 text-slate-400" />
                                <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[200px]">
                                  {review.pullRequestTitle || review.prTitle}
                                </span>
                              </div>
                              <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                {review.repositoryName} #{review.prNumber}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              to={`/developers/${review.reviewer?.id}`}
                              className="flex items-center gap-2 hover:underline"
                            >
                              <Avatar src={review.reviewer?.avatarUrl} alt={review.reviewer?.name || ''} size="sm" />
                              <span className="text-slate-700 dark:text-slate-300">
                                {review.reviewer?.name || 'Unknown'}
                              </span>
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {getStateIcon(review.state)}
                              <span className="text-sm text-slate-700 dark:text-slate-300">
                                {getStateLabel(review.state)}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={getTurnaroundBadgeVariant(review.turnaroundClass)}>
                              {formatTurnaround(review.turnaroundMinutes)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                            {formatRelativeTime(review.submittedAt)}
                          </td>
                          <td className="px-4 py-3">
                            {review.prUrl && (
                              <a
                                href={review.prUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            )}
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Top Reviewers Leaderboard */}
        <motion.div variants={itemVariants}>
          <TopReviewersLeaderboard reviewers={topReviewers} loading={analyticsLoading} />
        </motion.div>
      </div>
    </motion.div>
  )
}


//Iam sad


//this for final test