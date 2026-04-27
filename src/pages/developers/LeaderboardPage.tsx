import { useState, useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy,
  Medal,
  TrendingUp,
  TrendingDown,
  ChevronUp,
  ChevronDown,
  Loader2,
  Users,
  User,
  GitCommit,
  MessageSquare,
  Flame,
  Eye,
  Calendar,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { Card, CardContent, Avatar, Button, Badge, HighlightText, ErrorBoundary } from '@/components/ui'
import { cn, getScoreColor } from '@/lib/utils'
import api from '@/services/api'
import { useAuthStore } from '@/stores/authStore'
import { teamsService } from '@/services/teams.service'
import { filterLeaderboardByRole } from '@/rbac/dataFilters'
import type { DataFilterContext } from '@/rbac/dataFilters'
import { FilterBar, type FilterBarState, type TimePeriod, type DeveloperStatus } from './components/FilterBar'
import { useDebounce } from '@/hooks/useDebounce'
import { usePrefetch } from '@/hooks/usePrefetch'
import { ComparisonModal } from '@/components/common/ComparisonModal'
import { ExportButton } from '@/components/common/ExportButton'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardNavigation'
import { KeyboardShortcutsHelp, leaderboardShortcuts } from '@/components/common/KeyboardShortcutsHelp'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

export interface DeveloperEntry {
  rank: number
  developerId: string
  developerName: string
  developerEmail: string
  avatarUrl: string | null
  dqs: number | null
  dqsTrend: number | null
  commitCount: number
  bugFixCount: number
  featureCount: number
  refactorCount: number
  testCount: number
  docsCount: number
  churn: number
  coverage: number
  reviewsGiven: number
  reviewsReceived: number
  prMergeRate: number
  avgReviewTurnaround: number | null
  streak: number
  teamNames: string[]
  teamIds?: string[] // Add teamIds for filtering
}

export interface TeamEntry {
  rank: number
  teamId: string
  teamName: string
  memberCount: number
  avgDqs: number | null
  dqsTrend: number | null
  totalCommits: number
  sprintVelocity: number | null
  avgReviewTurnaround: number | null
  technicalDebtReduction: number | null
  goalCompletionRate: number | null
}

type TabType = 'developers' | 'teams'
type SortField = 'dqs' | 'commit_count' | 'bug_fix_count' | 'reviews_given' | 'pr_merge_rate' | 'streak'
type TeamSortField = 'avg_dqs' | 'total_commits' | 'member_count' | 'sprint_velocity' | 'avg_review_turnaround' | 'goal_completion_rate'

function RankBadge({ rank }: { rank: number }) {
  const ariaLabel = `Rank ${rank}${rank === 1 ? ' - First place' : rank === 2 ? ' - Second place' : rank === 3 ? ' - Third place' : ''}`
  
  if (rank === 1) {
    return (
      <div 
        className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 shadow-lg"
        role="img"
        aria-label={ariaLabel}
      >
        <Trophy className="h-4 w-4 text-white" aria-hidden="true" />
        {/* Non-color text indicator */}
        <span className="sr-only">1st</span>
      </div>
    )
  }
  if (rank === 2) {
    return (
      <div 
        className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-300 to-slate-400 shadow"
        role="img"
        aria-label={ariaLabel}
      >
        <Medal className="h-4 w-4 text-white" aria-hidden="true" />
        {/* Non-color text indicator */}
        <span className="sr-only">2nd</span>
      </div>
    )
  }
  if (rank === 3) {
    return (
      <div 
        className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-600 to-amber-700 shadow"
        role="img"
        aria-label={ariaLabel}
      >
        <Medal className="h-4 w-4 text-white" aria-hidden="true" />
        {/* Non-color text indicator */}
        <span className="sr-only">3rd</span>
      </div>
    )
  }
  return (
    <div 
      className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
      role="img"
      aria-label={ariaLabel}
    >
      <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{rank}</span>
    </div>
  )
}

function TrendIndicator({ value }: { value: number | null }) {
  if (value === null) return <span className="text-slate-400" aria-label="No trend data">-</span>
  
  const isPositive = value >= 0
  const ariaLabel = `DQS trend: ${isPositive ? 'increased' : 'decreased'} by ${Math.abs(value)} percent`
  
  return (
    <div className="flex items-center gap-1" aria-label={ariaLabel}>
      {isPositive ? (
        <TrendingUp className="h-4 w-4 text-green-500" aria-hidden="true" />
      ) : (
        <TrendingDown className="h-4 w-4 text-red-500" aria-hidden="true" />
      )}
      <span className={isPositive ? 'text-green-500' : 'text-red-500'}>
        {isPositive ? '+' : ''}{value}
      </span>
      {/* Non-color text indicator for WCAG 2.1 AA compliance */}
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
        {isPositive ? '↑' : '↓'}
      </span>
    </div>
  )
}

function RankChangeIndicator({ change }: { change: number }) {
  if (change === 0) return null
  
  const isUp = change < 0 // Negative change means rank improved (went up)
  const ariaLabel = `Rank ${isUp ? 'improved' : 'decreased'} by ${Math.abs(change)} position${Math.abs(change) > 1 ? 's' : ''}`
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, y: isUp ? 10 : -10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.5 }}
      transition={{ duration: 0.3, type: 'spring', stiffness: 200 }}
      className={cn(
        'flex items-center gap-0.5 text-xs font-medium',
        isUp ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
      )}
      role="status"
      aria-label={ariaLabel}
    >
      {isUp ? (
        <ArrowUp className="h-3 w-3" aria-hidden="true" />
      ) : (
        <ArrowDown className="h-3 w-3" aria-hidden="true" />
      )}
      <span>{Math.abs(change)}</span>
      <span className="sr-only">{isUp ? 'up' : 'down'}</span>
    </motion.div>
  )
}

export function LeaderboardPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { prefetchDeveloperProfile } = usePrefetch()
  const [activeTab, setActiveTab] = useState<TabType>('developers')
  const [sortField, setSortField] = useState<SortField>('dqs')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [teamSortField, setTeamSortField] = useState<TeamSortField>('avg_dqs')
  const [teamSortOrder, setTeamSortOrder] = useState<'asc' | 'desc'>('desc')
  const [developers, setDevelopers] = useState<DeveloperEntry[]>([])
  const [teams, setTeams] = useState<TeamEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [userTeams, setUserTeams] = useState<{ teamIds: string[]; leadTeamIds: string[] }>({
    teamIds: [],
    leadTeamIds: [],
  })

  // Comparison state
  const [selectedDevelopers, setSelectedDevelopers] = useState<Set<string>>(new Set())
  const [selectedTeams, setSelectedTeams] = useState<Set<string>>(new Set())
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false)

  // Track previous ranks for animation
  const previousDeveloperRanks = useRef<Map<string, number>>(new Map())
  const previousTeamRanks = useRef<Map<string, number>>(new Map())
  const [developerRankChanges, setDeveloperRankChanges] = useState<Map<string, number>>(new Map())
  const [teamRankChanges, setTeamRankChanges] = useState<Map<string, number>>(new Map())

  // Initialize filters from URL params
  const [filters, setFilters] = useState<FilterBarState>(() => {
    const teamIds = searchParams.get('teams')?.split(',').filter(Boolean) || []
    const period = (searchParams.get('period') as TimePeriod) || 'month'
    const status = (searchParams.get('status') as DeveloperStatus) || 'all'
    const searchQuery = searchParams.get('search') || ''
    const customStart = searchParams.get('customStart')
    const customEnd = searchParams.get('customEnd')

    return {
      searchQuery,
      teamIds,
      period,
      status,
      customDateRange:
        customStart && customEnd ? { start: customStart, end: customEnd } : undefined,
    }
  })

  const user = useAuthStore((state) => state.user)

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'alt+d': () => setActiveTab('developers'), // Switch to developers tab
    'alt+t': () => setActiveTab('teams'), // Switch to teams tab
    'alt+c': () => {
      // Open comparison modal if enough entities selected
      if ((activeTab === 'developers' && selectedDevelopers.size >= 2) ||
          (activeTab === 'teams' && selectedTeams.size >= 2)) {
        handleOpenComparison()
      }
    },
    'alt+x': () => handleClearSelection(), // Clear selection
    'alt+e': () => {
      // Trigger export
      const exportBtn = document.querySelector('[data-export-csv]') as HTMLButtonElement
      exportBtn?.click()
    },
  })

  // Sync filters to URL
  useEffect(() => {
    const params = new URLSearchParams()
    
    if (filters.searchQuery) params.set('search', filters.searchQuery)
    if (filters.teamIds.length > 0) params.set('teams', filters.teamIds.join(','))
    if (filters.period !== 'month') params.set('period', filters.period)
    if (filters.status !== 'all') params.set('status', filters.status)
    if (filters.customDateRange) {
      params.set('customStart', filters.customDateRange.start)
      params.set('customEnd', filters.customDateRange.end)
    }

    setSearchParams(params, { replace: true })
  }, [filters, setSearchParams])


  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        // Build API params based on filters
        const apiParams: any = {
          sortBy: activeTab === 'developers' ? sortField : teamSortField,
          sortOrder: activeTab === 'developers' ? sortOrder : teamSortOrder,
          period: filters.period === 'custom' ? 'all' : filters.period,
        }

        // Add custom date range if specified
        if (filters.customDateRange) {
          apiParams.startDate = filters.customDateRange.start
          apiParams.endDate = filters.customDateRange.end
        }

        // Add team filter if specified
        if (filters.teamIds.length > 0) {
          apiParams.teamIds = filters.teamIds.join(',')
        }

        // Add status filter if specified
        if (filters.status !== 'all') {
          apiParams.status = filters.status
        }

        if (activeTab === 'developers') {
          const response = await api.get('/leaderboard', { params: apiParams })
          const newDevelopers = response.data.entries || []
          
          // Calculate rank changes
          const changes = new Map<string, number>()
          newDevelopers.forEach((dev: DeveloperEntry) => {
            const previousRank = previousDeveloperRanks.current.get(dev.developerId)
            if (previousRank !== undefined && previousRank !== dev.rank) {
              changes.set(dev.developerId, dev.rank - previousRank)
            }
            previousDeveloperRanks.current.set(dev.developerId, dev.rank)
          })
          
          setDeveloperRankChanges(changes)
          setDevelopers(newDevelopers)
          
          // Clear rank change indicators after animation
          setTimeout(() => {
            setDeveloperRankChanges(new Map())
          }, 3000)
        } else {
          const response = await api.get('/leaderboard/teams', { params: apiParams })
          const newTeams = response.data.entries || []
          
          // Calculate rank changes
          const changes = new Map<string, number>()
          newTeams.forEach((team: TeamEntry) => {
            const previousRank = previousTeamRanks.current.get(team.teamId)
            if (previousRank !== undefined && previousRank !== team.rank) {
              changes.set(team.teamId, team.rank - previousRank)
            }
            previousTeamRanks.current.set(team.teamId, team.rank)
          })
          
          setTeamRankChanges(changes)
          setTeams(newTeams)
          
          // Clear rank change indicators after animation
          setTimeout(() => {
            setTeamRankChanges(new Map())
          }, 3000)
        }
      } catch (err) {
        console.error('Failed to fetch leaderboard:', err)
        setDevelopers([])
        setTeams([])
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [activeTab, sortField, sortOrder, teamSortField, teamSortOrder, filters])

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

  // Apply role-based filtering to leaderboard data
  const getFilteredData = () => {
    if (!user) {
      return { developers: [], teams: [] }
    }

    const context: DataFilterContext = {
      userId: user.id,
      role: user.role,
      teamIds: userTeams.teamIds,
      leadTeamIds: userTeams.leadTeamIds,
    }

    return filterLeaderboardByRole(developers, teams, context)
  }

  const { developers: filteredDevelopersData, teams: filteredTeamsData } = getFilteredData()

  // Debounce search query to prevent excessive filtering
  const debouncedSearchQuery = useDebounce(filters.searchQuery, 300)

  // Handle entity selection for comparison
  const handleDeveloperSelect = (developerId: string) => {
    setSelectedDevelopers((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(developerId)) {
        newSet.delete(developerId)
      } else {
        // Limit to 4 selections
        if (newSet.size < 4) {
          newSet.add(developerId)
        }
      }
      return newSet
    })
  }

  const handleTeamSelect = (teamId: string) => {
    setSelectedTeams((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(teamId)) {
        newSet.delete(teamId)
      } else {
        // Limit to 4 selections
        if (newSet.size < 4) {
          newSet.add(teamId)
        }
      }
      return newSet
    })
  }

  const handleOpenComparison = () => {
    if (activeTab === 'developers' && selectedDevelopers.size >= 2) {
      setIsComparisonModalOpen(true)
    } else if (activeTab === 'teams' && selectedTeams.size >= 2) {
      setIsComparisonModalOpen(true)
    }
  }

  const handleClearSelection = () => {
    setSelectedDevelopers(new Set())
    setSelectedTeams(new Set())
  }

  // Get selected entities for comparison modal
  const getComparisonEntities = () => {
    if (activeTab === 'developers') {
      return filteredDevelopers
        .filter((dev) => selectedDevelopers.has(dev.developerId))
        .map((dev) => ({
          id: dev.developerId,
          name: dev.developerName,
          dqs: dev.dqs || 0,
          totalCommits: dev.commitCount,
          reviewsCompleted: dev.reviewsGiven,
          bugsFixes: dev.bugFixCount,
        }))
    } else {
      return filteredTeams
        .filter((team) => selectedTeams.has(team.teamId))
        .map((team) => ({
          id: team.teamId,
          name: team.teamName,
          avgDqs: team.avgDqs || 0,
          memberCount: team.memberCount,
        }))
    }
  }

  // Prepare export data with current filters applied
  const getExportData = () => {
    if (activeTab === 'developers') {
      return filteredDevelopers.map((dev) => ({
        Rank: dev.rank,
        Name: dev.developerName,
        Email: dev.developerEmail,
        Teams: dev.teamNames.join(', '),
        DQS: dev.dqs !== null ? dev.dqs.toFixed(2) : '-',
        'DQS Trend': dev.dqsTrend !== null ? dev.dqsTrend : '-',
        Commits: dev.commitCount,
        'Bug Fixes': dev.bugFixCount,
        Features: dev.featureCount,
        Refactors: dev.refactorCount,
        Tests: dev.testCount,
        Docs: dev.docsCount,
        Churn: dev.churn,
        Coverage: dev.coverage,
        'Reviews Given': dev.reviewsGiven,
        'Reviews Received': dev.reviewsReceived,
        'PR Merge Rate': `${dev.prMergeRate}%`,
        'Avg Review Turnaround': dev.avgReviewTurnaround !== null ? `${dev.avgReviewTurnaround}h` : '-',
        Streak: dev.streak,
      }))
    } else {
      return filteredTeams.map((team) => ({
        Rank: team.rank,
        'Team Name': team.teamName,
        Members: team.memberCount,
        'Avg DQS': team.avgDqs !== null ? team.avgDqs.toFixed(2) : '-',
        'DQS Trend': team.dqsTrend !== null ? team.dqsTrend : '-',
        'Total Commits': team.totalCommits,
        'Sprint Velocity': team.sprintVelocity !== null ? team.sprintVelocity.toFixed(1) : '-',
        'Avg Review Turnaround': team.avgReviewTurnaround ? `${team.avgReviewTurnaround}h` : '-',
        'Technical Debt Reduction': team.technicalDebtReduction !== null ? team.technicalDebtReduction : '-',
        'Goal Completion Rate': team.goalCompletionRate !== null ? `${team.goalCompletionRate}%` : '-',
      }))
    }
  }

  // Generate filename with current filters
  const getExportFilename = () => {
    const type = activeTab === 'developers' ? 'developers' : 'teams'
    const period = filters.period === 'custom' ? 'custom' : filters.period
    const timestamp = new Date().toISOString().split('T')[0]
    return `leaderboard-${type}-${period}-${timestamp}`
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  const handleTeamSort = (field: TeamSortField) => {
    if (teamSortField === field) {
      setTeamSortOrder(teamSortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setTeamSortField(field)
      setTeamSortOrder('desc')
    }
  }

  // Apply search filter to already filtered data using debounced query
  const filteredDevelopers = filteredDevelopersData.filter((dev) =>
    dev.developerName.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
  )

  const filteredTeams = filteredTeamsData.filter((team) =>
    team.teamName.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
  )

  // Get filter level label for UI indicator
  const getFilterLevelLabel = () => {
    if (!user) return ''
    
    switch (user.role) {
      case 'OWNER':
      case 'ADMIN':
        return 'Viewing: All Organization Data'
      case 'TEAM_LEAD':
        return `Viewing: Your Teams (${userTeams.leadTeamIds.length})`
      case 'DEVELOPER':
      case 'VIEWER':
        return `Viewing: Your Teams (${userTeams.teamIds.length})`
      default:
        return ''
    }
  }

  const SortIcon = ({ field }: { field: SortField | TeamSortField }) => {
    const isActive = activeTab === 'developers' 
      ? sortField === field 
      : teamSortField === field
    const currentOrder = activeTab === 'developers' ? sortOrder : teamSortOrder

    if (!isActive) {
      return <ArrowUpDown className="h-3 w-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
    }
    return currentOrder === 'asc' ? (
      <ChevronUp className="h-4 w-4 text-blue-500" />
    ) : (
      <ChevronDown className="h-4 w-4 text-blue-500" />
    )
  }

  const SortableHeader = ({ 
    field, 
    children 
  }: { 
    field: SortField | TeamSortField
    children: React.ReactNode 
  }) => {
    const isActive = activeTab === 'developers' 
      ? sortField === field 
      : teamSortField === field
    const currentOrder = activeTab === 'developers' ? sortOrder : teamSortOrder

    const handleClick = () => {
      if (activeTab === 'developers') {
        handleSort(field as SortField)
      } else {
        handleTeamSort(field as TeamSortField)
      }
    }

    return (
      <th
        className={cn(
          'group cursor-pointer px-4 py-3 text-left text-sm font-medium transition-colors bg-slate-50 dark:bg-slate-800/50',
          isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
        )}
        onClick={handleClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleClick()
          }
        }}
        aria-sort={isActive ? (currentOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        <div className="flex items-center gap-1 whitespace-nowrap">
          {children}
          <SortIcon field={field} />
        </div>
      </th>
    )
  }

  return (
    <ErrorBoundary>
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6" role="main" aria-label="Leaderboard page">
      {/* Header - Mobile Optimized */}
      <motion.div variants={itemVariants}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <header>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">Leaderboard</h1>
            <p className="mt-1 text-sm sm:text-base text-slate-500 dark:text-slate-400">
              Rankings based on quality metrics and contributions
            </p>
          </header>
          <div className="flex flex-wrap items-center gap-2">
            {user && user.role !== 'OWNER' && user.role !== 'ADMIN' && (
              <Badge variant="secondary" className="flex items-center gap-1 text-xs" aria-label={getFilterLevelLabel()}>
                <Eye className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">{getFilterLevelLabel()}</span>
                <span className="sm:hidden">Filtered</span>
              </Badge>
            )}
            <ExportButton
              data={getExportData()}
              filename={getExportFilename()}
              format="csv"
              variant="outline"
              size="sm"
              className="touch-manipulation min-h-[44px]"
              data-export-csv
              aria-label="Export leaderboard data as CSV"
            >
              <span className="hidden sm:inline">CSV</span>
              <span className="sm:hidden">CSV</span>
            </ExportButton>
            <ExportButton
              data={getExportData()}
              filename={getExportFilename()}
              format="json"
              variant="outline"
              size="sm"
              className="touch-manipulation min-h-[44px]"
              aria-label="Export leaderboard data as JSON"
            >
              <span className="hidden sm:inline">JSON</span>
              <span className="sm:hidden">JSON</span>
            </ExportButton>
          </div>
        </div>
      </motion.div>

      {/* Tabs - Mobile Optimized */}
      <motion.div variants={itemVariants} className="flex gap-2" role="tablist" aria-label="Leaderboard view selection">
        <Button
          variant={activeTab === 'developers' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('developers')}
          role="tab"
          aria-selected={activeTab === 'developers'}
          aria-controls="developers-panel"
          aria-label="View developers leaderboard"
          className="touch-manipulation min-h-[44px] flex-1 sm:flex-initial"
        >
          <User className="mr-0 sm:mr-2 h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Developers</span>
          <span className="sm:hidden">Devs</span>
        </Button>
        <Button
          variant={activeTab === 'teams' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('teams')}
          role="tab"
          aria-selected={activeTab === 'teams'}
          aria-controls="teams-panel"
          aria-label="View teams leaderboard"
          className="touch-manipulation min-h-[44px] flex-1 sm:flex-initial"
        >
          <Users className="mr-0 sm:mr-2 h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Teams</span>
          <span className="sm:hidden">Teams</span>
        </Button>
      </motion.div>

      {/* Comparison Controls - Mobile Optimized */}
      {((activeTab === 'developers' && selectedDevelopers.size > 0) ||
        (activeTab === 'teams' && selectedTeams.size > 0)) && (
        <motion.div
          variants={itemVariants}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 sm:p-4 dark:border-blue-800 dark:bg-blue-900/20"
          role="region"
          aria-label="Comparison selection controls"
        >
          <div className="flex items-center gap-2">
            <Badge variant="primary" aria-label={`${activeTab === 'developers' ? selectedDevelopers.size : selectedTeams.size} ${activeTab} selected for comparison`}>
              {activeTab === 'developers' ? selectedDevelopers.size : selectedTeams.size} selected
            </Badge>
            <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <span className="hidden sm:inline">Select 2-4 {activeTab === 'developers' ? 'developers' : 'teams'} to compare</span>
              <span className="sm:hidden">2-4 to compare</span>
            </span>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleClearSelection} 
              aria-label="Clear selection"
              className="touch-manipulation min-h-[44px] flex-1 sm:flex-initial"
            >
              Clear
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenComparison}
              disabled={
                (activeTab === 'developers' && selectedDevelopers.size < 2) ||
                (activeTab === 'teams' && selectedTeams.size < 2)
              }
              aria-label={`Compare selected ${activeTab}`}
              aria-disabled={
                (activeTab === 'developers' && selectedDevelopers.size < 2) ||
                (activeTab === 'teams' && selectedTeams.size < 2)
              }
              className="touch-manipulation min-h-[44px] flex-1 sm:flex-initial"
            >
              Compare
            </Button>
          </div>
        </motion.div>
      )}

      {/* Top 3 Podium */}
      {loading ? (
        <motion.div variants={itemVariants} className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        </motion.div>
      ) : activeTab === 'developers' && filteredDevelopersData.length > 0 ? (
        <motion.div variants={itemVariants} className="grid gap-4 md:grid-cols-3">
          {filteredDevelopersData.slice(0, 3).map((dev, index) => (
            <Link key={dev.developerId} to={`/developers/${dev.developerId}`}>
              <Card
                hover
                className={cn(
                  'relative overflow-hidden transition-transform hover:scale-[1.02]',
                  index === 0 && 'border-yellow-400 bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-900/10 dark:to-amber-900/10',
                  index === 1 && 'border-slate-300 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-700/50',
                  index === 2 && 'border-amber-600 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/10 dark:to-orange-900/10'
                )}
              >
                <CardContent className="p-6 text-center">
                  <RankBadge rank={dev.rank} />
                  <Avatar src={dev.avatarUrl || undefined} alt={dev.developerName} size="lg" className="mx-auto mt-4" />
                  <h3 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
                    <HighlightText text={dev.developerName} query={debouncedSearchQuery} />
                  </h3>
                  {dev.teamNames.length > 0 && (
                    <p className="text-xs text-slate-500">{dev.teamNames.join(', ')}</p>
                  )}
                  <div className="mt-2 flex items-center justify-center gap-1">
                    <span className={cn('text-3xl font-bold', getScoreColor(dev.dqs || 0))}>
                      {dev.dqs !== null ? dev.dqs.toFixed(2) : '-'}
                    </span>
                    <span className="text-sm text-slate-500">DQS</span>
                  </div>
                  <TrendIndicator value={dev.dqsTrend} />
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="flex flex-col items-center">
                      <GitCommit className="h-4 w-4 text-slate-400" />
                      <span className="font-medium">{dev.commitCount}</span>
                      <span className="text-slate-400">Commits</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <MessageSquare className="h-4 w-4 text-slate-400" />
                      <span className="font-medium">{dev.reviewsGiven}</span>
                      <span className="text-slate-400">Reviews</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <Flame className="h-4 w-4 text-orange-400" />
                      <span className="font-medium">{dev.streak}</span>
                      <span className="text-slate-400">Streak</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </motion.div>
      ) : activeTab === 'teams' && filteredTeamsData.length > 0 ? (
        <motion.div variants={itemVariants} className="grid gap-4 md:grid-cols-3">
          {filteredTeamsData.slice(0, 3).map((team, index) => (
            <Link key={team.teamId} to={`/teams/${team.teamId}`}>
              <Card
                hover
                className={cn(
                  'relative overflow-hidden transition-transform hover:scale-[1.02]',
                  index === 0 && 'border-yellow-400 bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-900/10 dark:to-amber-900/10',
                  index === 1 && 'border-slate-300 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-700/50',
                  index === 2 && 'border-amber-600 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/10 dark:to-orange-900/10'
                )}
              >
                <CardContent className="p-6 text-center">
                  <RankBadge rank={team.rank} />
                  <div className="mx-auto mt-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                    <Users className="h-8 w-8 text-slate-500" />
                  </div>
                  <h3 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
                    <HighlightText text={team.teamName} query={debouncedSearchQuery} />
                  </h3>
                  <p className="text-xs text-slate-500">{team.memberCount} members</p>
                  <div className="mt-2 flex items-center justify-center gap-1">
                    <span className={cn('text-3xl font-bold', getScoreColor(team.avgDqs || 0))}>
                      {team.avgDqs !== null ? team.avgDqs.toFixed(2) : '-'}
                    </span>
                    <span className="text-sm text-slate-500">Avg DQS</span>
                  </div>
                  <TrendIndicator value={team.dqsTrend} />
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="flex flex-col items-center">
                      <GitCommit className="h-4 w-4 text-slate-400" />
                      <span className="font-medium">{team.totalCommits}</span>
                      <span className="text-slate-400">Commits</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <TrendingUp className="h-4 w-4 text-slate-400" />
                      <span className="font-medium">{team.sprintVelocity ?? '-'}</span>
                      <span className="text-slate-400">Velocity</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <span className="font-medium">{team.goalCompletionRate ?? '-'}%</span>
                      <span className="text-slate-400">Goals</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </motion.div>
      ) : (
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="py-12 text-center">
              <Trophy className="mx-auto h-12 w-12 text-slate-300" />
              <p className="mt-4 text-slate-500">No leaderboard data available yet</p>
            </CardContent>
          </Card>
        </motion.div>
      )}


      {/* Filters */}
      <motion.div variants={itemVariants}>
        <FilterBar
          filters={filters}
          onChange={setFilters}
          showTeamFilter={true}
          showStatusFilter={true}
          showPeriodFilter={true}
        />
      </motion.div>

      {/* Developer Table */}
      {activeTab === 'developers' && !loading && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <div className="inline-block min-w-full align-middle">
                  <div className="overflow-hidden">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                      <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10">
                        <tr>
                          <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-left text-sm font-medium text-slate-500">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 dark:border-slate-600"
                              checked={
                                filteredDevelopers.length > 0 &&
                                filteredDevelopers.every((dev) => selectedDevelopers.has(dev.developerId))
                              }
                              onChange={(e) => {
                                if (e.target.checked) {
                                  // Select up to 4 developers
                                  const newSelection = new Set(
                                    filteredDevelopers.slice(0, 4).map((dev) => dev.developerId)
                                  )
                                  setSelectedDevelopers(newSelection)
                                } else {
                                  setSelectedDevelopers(new Set())
                                }
                              }}
                              aria-label="Select all developers"
                            />
                          </th>
                          <th className="sticky left-12 z-20 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-left text-sm font-medium text-slate-500">
                            Rank
                          </th>
                          <th className="sticky left-28 z-20 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-left text-sm font-medium text-slate-500 min-w-[200px]">
                            Developer
                          </th>
                          <SortableHeader field="dqs">DQS</SortableHeader>
                          <SortableHeader field="commit_count">Commits</SortableHeader>
                          <SortableHeader field="reviews_given">
                            <span className="hidden md:inline">Reviews</span>
                            <span className="md:hidden">Rev</span>
                          </SortableHeader>
                          <SortableHeader field="pr_merge_rate">
                            <span className="hidden lg:inline">PR Merge</span>
                            <span className="lg:hidden">PR</span>
                          </SortableHeader>
                          <SortableHeader field="streak">
                            <span className="hidden sm:inline">Streak</span>
                            <span className="sm:hidden">🔥</span>
                          </SortableHeader>
                          <th className="px-4 py-3 text-left text-sm font-medium text-slate-500">
                            <span className="hidden sm:inline">Trend</span>
                            <span className="sm:hidden">📈</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                        {filteredDevelopers.map((dev, index) => (
                          <motion.tr
                            key={dev.developerId}
                            layout
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ 
                              layout: { duration: 0.5, type: 'spring', stiffness: 100 },
                              opacity: { duration: 0.3 },
                              x: { duration: 0.3, delay: index * 0.03 }
                            }}
                            className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-inset"
                            tabIndex={0}
                            role="row"
                            aria-label={`${dev.developerName}, rank ${dev.rank}, DQS ${dev.dqs !== null ? dev.dqs.toFixed(2) : 'not available'}`}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                window.location.href = `/developers/${dev.developerId}`
                              }
                            }}
                          >
                            <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 dark:border-slate-600"
                                checked={selectedDevelopers.has(dev.developerId)}
                                onChange={() => handleDeveloperSelect(dev.developerId)}
                                disabled={
                                  !selectedDevelopers.has(dev.developerId) && selectedDevelopers.size >= 4
                                }
                                aria-label={`Select ${dev.developerName}`}
                              />
                            </td>
                            <td className="sticky left-12 z-10 bg-white dark:bg-slate-900 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <div className="flex items-center gap-2">
                                <RankBadge rank={dev.rank} />
                                <AnimatePresence mode="wait">
                                  {developerRankChanges.has(dev.developerId) && (
                                    <RankChangeIndicator 
                                      change={developerRankChanges.get(dev.developerId)!} 
                                    />
                                  )}
                                </AnimatePresence>
                              </div>
                            </td>
                            <td className="sticky left-28 z-10 bg-white dark:bg-slate-900 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <Link 
                                to={`/developers/${dev.developerId}`} 
                                className="flex items-center gap-3 hover:underline"
                                onMouseEnter={() => prefetchDeveloperProfile(dev.developerId)}
                              >
                                <Avatar src={dev.avatarUrl || undefined} alt={dev.developerName} size="sm" />
                                <div className="min-w-0">
                                  <HighlightText
                                    text={dev.developerName}
                                    query={debouncedSearchQuery}
                                    className="font-medium text-slate-900 dark:text-slate-100 truncate block"
                                  />
                                  {dev.teamNames.length > 0 && (
                                    <p className="text-xs text-slate-500 truncate">{dev.teamNames.join(', ')}</p>
                                  )}
                                </div>
                              </Link>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn('font-bold', getScoreColor(dev.dqs || 0))}>
                                {dev.dqs !== null ? dev.dqs.toFixed(2) : '-'}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">{dev.commitCount}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="text-slate-700 dark:text-slate-300">
                                <span className="text-green-600">{dev.reviewsGiven}</span>
                                <span className="text-slate-400 hidden sm:inline"> / </span>
                                <span className="text-blue-600 hidden sm:inline">{dev.reviewsReceived}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">{dev.prMergeRate}%</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <Flame className={cn('h-4 w-4', dev.streak > 0 ? 'text-orange-500' : 'text-slate-300')} />
                                <span className={dev.streak > 0 ? 'font-medium text-orange-500' : 'text-slate-400'}>{dev.streak}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap"><TrendIndicator value={dev.dqsTrend} /></td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Team Table */}
      {activeTab === 'teams' && !loading && (
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <div className="inline-block min-w-full align-middle">
                  <div className="overflow-hidden">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                      <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10">
                        <tr>
                          <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-left text-sm font-medium text-slate-500">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 dark:border-slate-600"
                              checked={
                                filteredTeams.length > 0 &&
                                filteredTeams.every((team) => selectedTeams.has(team.teamId))
                              }
                              onChange={(e) => {
                                if (e.target.checked) {
                                  // Select up to 4 teams
                                  const newSelection = new Set(
                                    filteredTeams.slice(0, 4).map((team) => team.teamId)
                                  )
                                  setSelectedTeams(newSelection)
                                } else {
                                  setSelectedTeams(new Set())
                                }
                              }}
                              aria-label="Select all teams"
                            />
                          </th>
                          <th className="sticky left-12 z-20 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-left text-sm font-medium text-slate-500">
                            Rank
                          </th>
                          <th className="sticky left-28 z-20 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-left text-sm font-medium text-slate-500 min-w-[200px]">
                            Team
                          </th>
                          <SortableHeader field="member_count">
                            <span className="hidden sm:inline">Members</span>
                            <span className="sm:hidden">👥</span>
                          </SortableHeader>
                          <SortableHeader field="avg_dqs">
                            <span className="hidden sm:inline">Avg DQS</span>
                            <span className="sm:hidden">DQS</span>
                          </SortableHeader>
                          <SortableHeader field="total_commits">
                            <span className="hidden md:inline">Commits</span>
                            <span className="md:hidden">Cmt</span>
                          </SortableHeader>
                          <SortableHeader field="sprint_velocity">
                            <span className="hidden lg:inline">Velocity</span>
                            <span className="lg:hidden">Vel</span>
                          </SortableHeader>
                          <SortableHeader field="avg_review_turnaround">
                            <span className="hidden xl:inline">Review Time</span>
                            <span className="xl:hidden">Rev</span>
                          </SortableHeader>
                          <SortableHeader field="goal_completion_rate">
                            <span className="hidden lg:inline">Goals</span>
                            <span className="lg:hidden">🎯</span>
                          </SortableHeader>
                          <th className="px-4 py-3 text-left text-sm font-medium text-slate-500">
                            <span className="hidden sm:inline">Trend</span>
                            <span className="sm:hidden">📈</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                        {filteredTeams.map((team, index) => (
                          <motion.tr
                            key={team.teamId}
                            layout
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ 
                              layout: { duration: 0.5, type: 'spring', stiffness: 100 },
                              opacity: { duration: 0.3 },
                              x: { duration: 0.3, delay: index * 0.03 }
                            }}
                            className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-inset"
                            tabIndex={0}
                            role="row"
                            aria-label={`${team.teamName}, rank ${team.rank}, average DQS ${team.avgDqs !== null ? team.avgDqs.toFixed(2) : 'not available'}`}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                window.location.href = `/teams/${team.teamId}`
                              }
                            }}
                          >
                            <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 dark:border-slate-600"
                                checked={selectedTeams.has(team.teamId)}
                                onChange={() => handleTeamSelect(team.teamId)}
                                disabled={
                                  !selectedTeams.has(team.teamId) && selectedTeams.size >= 4
                                }
                                aria-label={`Select ${team.teamName}`}
                              />
                            </td>
                            <td className="sticky left-12 z-10 bg-white dark:bg-slate-900 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <div className="flex items-center gap-2">
                                <RankBadge rank={team.rank} />
                                <AnimatePresence mode="wait">
                                  {teamRankChanges.has(team.teamId) && (
                                    <RankChangeIndicator 
                                      change={teamRankChanges.get(team.teamId)!} 
                                    />
                                  )}
                                </AnimatePresence>
                              </div>
                            </td>
                            <td className="sticky left-28 z-10 bg-white dark:bg-slate-900 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <Link to={`/teams/${team.teamId}`} className="flex items-center gap-3 hover:underline">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 flex-shrink-0">
                                  <Users className="h-4 w-4 text-slate-500" />
                                </div>
                                <HighlightText
                                  text={team.teamName}
                                  query={debouncedSearchQuery}
                                  className="font-medium text-slate-900 dark:text-slate-100 truncate block"
                                />
                              </Link>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">{team.memberCount}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn('font-bold', getScoreColor(team.avgDqs || 0))}>
                                {team.avgDqs !== null ? team.avgDqs.toFixed(2) : '-'}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">{team.totalCommits}</td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {team.sprintVelocity !== null ? team.sprintVelocity.toFixed(1) : '-'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {team.avgReviewTurnaround ? `${team.avgReviewTurnaround}h` : '-'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {team.goalCompletionRate !== null ? `${team.goalCompletionRate}%` : '-'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap"><TrendIndicator value={team.dqsTrend} /></td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Comparison Modal */}
      <ComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={() => setIsComparisonModalOpen(false)}
        entities={getComparisonEntities()}
        type={activeTab === 'developers' ? 'developer' : 'team'}
      />
      <KeyboardShortcutsHelp shortcuts={leaderboardShortcuts} pageName="Leaderboard" />
    </motion.div>
    </ErrorBoundary>
  )
}
