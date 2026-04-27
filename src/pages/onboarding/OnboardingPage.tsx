import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  UserPlus,
  Search,
  Filter,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Award,
  Target,
  GitCommit,
  Bug,
  Code,
  MessageSquare,
  ChevronDown,
  User,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Dropdown, Progress, Avatar, ErrorBoundary } from '@/components/ui'
import { cn, getScoreColor } from '@/lib/utils'
import { onboardingService, teamsService } from '@/services'
import type { OnboardingDeveloper } from '@/services/onboarding.service'
import { EnhancedChecklistItems } from './components/EnhancedChecklistItems'
import { AssignMentorModal } from './components/AssignMentorModal'
import { ExportButton } from '@/components/common/ExportButton'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardNavigation'
import { KeyboardShortcutsHelp, onboardingShortcuts } from '@/components/common/KeyboardShortcutsHelp'
import { useDebounce } from '@/hooks/useDebounce'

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

type OnboardingStatus = 'IN_PROGRESS' | 'COMPLETED' | 'AT_RISK'
type MilestoneType = 'FIRST_COMMIT' | 'FIRST_BUGFIX' | 'FIRST_FEATURE' | 'FIRST_REVIEW'
type TeamOption = { id: string; name: string }
type MentorOption = { id: string; name: string }

interface Milestone {
  id: string
  type: MilestoneType
  achievedAt: string | null
  description: string
}

// Helper functions
function getStatusColor(status: OnboardingStatus) {
  switch (status) {
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'COMPLETED':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'AT_RISK':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
  }
}

function getStatusIcon(status: OnboardingStatus) {
  switch (status) {
    case 'IN_PROGRESS':
      return <Clock className="h-4 w-4" aria-hidden="true" />
    case 'COMPLETED':
      return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
    case 'AT_RISK':
      return <AlertTriangle className="h-4 w-4" aria-hidden="true" />
  }
}

/**
 * Get status text label for non-color indicator (WCAG 2.1 AA compliance)
 */
function getStatusLabel(status: OnboardingStatus): string {
  switch (status) {
    case 'IN_PROGRESS':
      return '⟳ In Progress'
    case 'COMPLETED':
      return '✓ Completed'
    case 'AT_RISK':
      return '⚠ At Risk'
  }
}

function getMilestoneIcon(type: string) {
  switch (type) {
    case 'FIRST_COMMIT':
      return <GitCommit className="h-4 w-4" aria-hidden="true" />
    case 'FIRST_BUGFIX':
      return <Bug className="h-4 w-4" aria-hidden="true" />
    case 'FIRST_FEATURE':
      return <Code className="h-4 w-4" aria-hidden="true" />
    case 'FIRST_REVIEW':
      return <MessageSquare className="h-4 w-4" aria-hidden="true" />
    default:
      return <Award className="h-4 w-4" aria-hidden="true" />
  }
}

function getMilestoneLabel(type: string) {
  switch (type) {
    case 'FIRST_COMMIT':
      return 'First Commit'
    case 'FIRST_BUGFIX':
      return 'First Bugfix'
    case 'FIRST_FEATURE':
      return 'First Feature'
    case 'FIRST_REVIEW':
      return 'First Review'
    default:
      return type
  }
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}


// Milestone Badge Component - Enhanced with better visual feedback
function MilestoneBadge({ milestone }: { milestone: Milestone }) {
  const isAchieved = milestone.achievedAt !== null
  
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'group relative flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all hover:scale-105',
        isAchieved
          ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 shadow-sm dark:from-green-900/30 dark:to-emerald-900/30 dark:text-green-400'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      )}
    >
      <span className={cn(
        'transition-transform group-hover:rotate-12',
        isAchieved && 'text-green-600 dark:text-green-400'
      )}>
        {getMilestoneIcon(milestone.type)}
      </span>
      <span>{getMilestoneLabel(milestone.type)}</span>
      {isAchieved && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
        >
          <CheckCircle2 className="h-3 w-3" />
        </motion.span>
      )}
      {/* Tooltip on hover */}
      {isAchieved && milestone.achievedAt && (
        <div className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 dark:bg-slate-700">
          Achieved {formatDate(milestone.achievedAt)}
        </div>
      )}
    </motion.div>
  )
}

// Onboarding Developer Card Component - Enhanced
function OnboardingDeveloperCard({
  developer,
  onAssignMentor,
  onRefresh,
}: {
  developer: OnboardingDeveloper
  onAssignMentor: (developerId: string) => void
  onRefresh: () => void
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const milestones = developer.milestones || []
  const checklist = developer.checklist || []
  const completedMilestones = milestones.filter(m => m.achievedAt !== null).length
  const completedChecklist = checklist.filter(c => c.isCompleted).length

  const handleChecklistUpdate = async () => {
    // Refresh the data after update
    onRefresh()
  }
  
  // Calculate detailed progress metrics
  const milestoneProgress = milestones.length > 0 ? (completedMilestones / milestones.length) * 100 : 0
  const checklistProgress = checklist.length > 0 ? (completedChecklist / checklist.length) * 100 : 0

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={cn(
        'transition-all hover:shadow-md',
        developer.status === 'AT_RISK' && 'border-red-300 ring-2 ring-red-200 dark:border-red-700 dark:ring-red-900/50 bg-red-50/30 dark:bg-red-950/10'
      )}>
        <CardContent className="p-6">
          {/* At-Risk Warning Banner */}
          {developer.status === 'AT_RISK' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 dark:border-red-800 dark:bg-red-900/20"
            >
              <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
              <span className="text-sm font-medium text-red-700 dark:text-red-300">
                This developer needs attention
              </span>
            </motion.div>
          )}
          
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar
                  src={developer.user.avatarUrl}
                  alt={developer.user.name}
                  fallback={developer.user.name.charAt(0)}
                  size="lg"
                />
                {developer.status === 'AT_RISK' && (
                  <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-900">
                    <AlertTriangle className="h-3 w-3 text-white" />
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    {developer.user.name}
                  </h3>
                  <span className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                    getStatusColor(developer.status),
                    developer.status === 'AT_RISK' && 'ring-1 ring-red-300 dark:ring-red-700'
                  )}>
                    {getStatusIcon(developer.status)}
                    {/* Non-color text label for WCAG 2.1 AA compliance */}
                    <span>{getStatusLabel(developer.status)}</span>
                  </span>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {developer.team?.name || 'No team'} • Started {formatDate(developer.startDate)}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label={isExpanded ? `Collapse ${developer.user.name} details` : `Expand ${developer.user.name} details`}
              aria-expanded={isExpanded}
            >
              <motion.div
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.3 }}
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </motion.div>
            </Button>
          </div>

          {/* Enhanced Progress Visualization */}
          <div className="mt-4 space-y-3">
            {/* Overall Progress */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Overall Progress
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {Math.round(developer.progress)}%
                  </span>
                  {/* Non-color text labels for WCAG 2.1 AA compliance */}
                  {developer.status === 'AT_RISK' && (
                    <span className="text-xs font-medium text-red-600 dark:text-red-400">
                      ⚠ At Risk
                    </span>
                  )}
                  {developer.status === 'COMPLETED' && (
                    <span className="text-xs font-medium text-green-600 dark:text-green-400">
                      ✓ Complete
                    </span>
                  )}
                  {developer.status === 'IN_PROGRESS' && (
                    <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      ⟳ In Progress
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-2 relative">
                <Progress
                  value={developer.progress}
                  className={cn(
                    'h-3 rounded-full',
                    developer.status === 'AT_RISK' && '[&>div]:bg-red-500',
                    developer.status === 'COMPLETED' && '[&>div]:bg-green-500',
                    developer.status === 'IN_PROGRESS' && '[&>div]:bg-blue-500'
                  )}
                  aria-label={`Overall progress: ${Math.round(developer.progress)} percent, status: ${developer.status}`}
                />
                {developer.daysRemaining > 0 && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {developer.daysRemaining} days remaining
                  </p>
                )}
              </div>
            </div>

            {/* Milestone Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Milestones</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {completedMilestones}/{milestones.length}
                </span>
              </div>
              <div className="mt-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${milestoneProgress}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-green-400 to-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* Checklist Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Checklist</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {completedChecklist}/{checklist.length}
                </span>
              </div>
              <div className="mt-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${checklistProgress}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
                    className="h-full bg-gradient-to-r from-blue-400 to-cyan-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <GitCommit className="h-4 w-4 text-slate-400" />
                <span className="text-xs text-slate-500 dark:text-slate-400">Commits</span>
              </div>
              <div className="mt-1 text-xl font-bold text-slate-700 dark:text-slate-300">
                {developer.commitCount || 0}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-slate-400" />
                <span className="text-xs text-slate-500 dark:text-slate-400">Avg DQS</span>
              </div>
              <div className={cn('mt-1 text-xl font-bold', getScoreColor(developer.avgDqs || 0))}>
                {developer.avgDqs || 0}
              </div>
            </div>
          </div>

          {/* Mentor Section */}
          <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Mentor</p>
                {developer.mentor ? (
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {developer.mentor.name}
                  </p>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">Not assigned</p>
                )}
              </div>
            </div>
            {!developer.mentor && developer.status !== 'COMPLETED' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAssignMentor(developer.id)}
              >
                Assign Mentor
              </Button>
            )}
          </div>

          {/* Expanded Content with Smooth Animation */}
          <motion.div
            initial={false}
            animate={{
              height: isExpanded ? 'auto' : 0,
              opacity: isExpanded ? 1 : 0,
            }}
            transition={{
              height: { duration: 0.3, ease: 'easeInOut' },
              opacity: { duration: 0.2, delay: isExpanded ? 0.1 : 0 },
            }}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              {/* Milestones with Enhanced Display */}
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Award className="h-4 w-4" />
                  Milestones
                  <span className="ml-auto text-xs font-normal text-slate-500">
                    {completedMilestones} of {milestones.length} achieved
                  </span>
                </h4>
                {milestones.length === 0 ? (
                  <p className="text-sm text-slate-500">No milestones defined</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {milestones.map((milestone) => (
                      <MilestoneBadge key={milestone.id} milestone={milestone as Milestone} />
                    ))}
                  </div>
                )}
              </div>

              {/* Checklist */}
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Target className="h-4 w-4" />
                  Checklist
                  <span className="ml-auto text-xs font-normal text-slate-500">
                    {completedChecklist} of {checklist.length} completed
                  </span>
                </h4>
                {checklist.length === 0 ? (
                  <p className="text-sm text-slate-500">No checklist items</p>
                ) : (
                  <EnhancedChecklistItems
                    onboardingId={developer.id}
                    items={checklist}
                    onUpdate={handleChecklistUpdate}
                  />
                )}
              </div>
            </div>
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  )
}


// Summary Stats Card - Enhanced with better visual indicators
function SummaryStatsCard({
  stats,
  totalDevelopers,
}: {
  stats: { inProgress: number; atRisk: number; completed: number; withoutMentor: number }
  totalDevelopers: number
}) {
  // Calculate percentages for better context
  const inProgressPercent = totalDevelopers > 0 ? Math.round((stats.inProgress / totalDevelopers) * 100) : 0
  const atRiskPercent = totalDevelopers > 0 ? Math.round((stats.atRisk / totalDevelopers) * 100) : 0
  const completedPercent = totalDevelopers > 0 ? Math.round((stats.completed / totalDevelopers) * 100) : 0
  const withoutMentorPercent = totalDevelopers > 0 ? Math.round((stats.withoutMentor / totalDevelopers) * 100) : 0

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0 }}
      >
        <Card className="transition-all hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.inProgress}</p>
                  {totalDevelopers > 0 && (
                    <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      {inProgressPercent}%
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">In Progress</p>
              </div>
            </div>
            {totalDevelopers > 0 && (
              <div className="mt-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${inProgressPercent}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-blue-400 to-blue-600"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <Card className={cn(
          'transition-all hover:shadow-md',
          stats.atRisk > 0 && 'ring-2 ring-red-200 dark:ring-red-900/50'
        )}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/30">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.atRisk}</p>
                  {totalDevelopers > 0 && (
                    <span className="text-xs font-medium text-red-600 dark:text-red-400">
                      {atRiskPercent}%
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">At Risk</p>
              </div>
            </div>
            {totalDevelopers > 0 && (
              <div className="mt-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${atRiskPercent}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
                    className="h-full bg-gradient-to-r from-red-400 to-red-600"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        <Card className="transition-all hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.completed}</p>
                  {totalDevelopers > 0 && (
                    <span className="text-xs font-medium text-green-600 dark:text-green-400">
                      {completedPercent}%
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Completed</p>
              </div>
            </div>
            {totalDevelopers > 0 && (
              <div className="mt-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${completedPercent}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut', delay: 0.2 }}
                    className="h-full bg-gradient-to-r from-green-400 to-green-600"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.3 }}
      >
        <Card className={cn(
          'transition-all hover:shadow-md',
          stats.withoutMentor > 0 && 'ring-2 ring-amber-200 dark:ring-amber-900/50'
        )}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <User className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.withoutMentor}</p>
                  {totalDevelopers > 0 && (
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      {withoutMentorPercent}%
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Need Mentor</p>
              </div>
            </div>
            {totalDevelopers > 0 && (
              <div className="mt-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${withoutMentorPercent}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut', delay: 0.3 }}
                    className="h-full bg-gradient-to-r from-amber-400 to-amber-600"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}


// Main OnboardingPage Component
export function OnboardingPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<OnboardingStatus | 'ALL'>('ALL')
  const [teamFilter, setTeamFilter] = useState<string>('ALL')
  const [mentorFilter, setMentorFilter] = useState<string>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [developers, setDevelopers] = useState<OnboardingDeveloper[]>([])
  const [teams, setTeams] = useState<TeamOption[]>([])
  const [mentors, setMentors] = useState<MentorOption[]>([])
  const [assignMentorModal, setAssignMentorModal] = useState<{
    isOpen: boolean
    developerId: string | null
    developerName: string
  }>({ isOpen: false, developerId: null, developerName: '' })

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'alt+a': () => setStatusFilter('ALL'), // All statuses
    'alt+p': () => setStatusFilter('IN_PROGRESS'), // In progress
    'alt+r': () => setStatusFilter('AT_RISK'), // At risk
    'alt+c': () => setStatusFilter('COMPLETED'), // Completed
    'alt+e': () => {
      // Trigger export
      const exportBtn = document.querySelector('[data-export-onboarding]') as HTMLButtonElement
      exportBtn?.click()
    },
    'alt+f': () => {
      // Focus search input
      const searchInput = document.querySelector('input[type="text"]') as HTMLInputElement
      searchInput?.focus()
    },
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [developersData, teamsData, mentorsData] = await Promise.all([
        onboardingService.getAll(),
        teamsService.getAll(),
        onboardingService.getAvailableMentors(),
      ])
      
      setDevelopers(Array.isArray(developersData) ? developersData : developersData.data || [])
      const teamsArr = (Array.isArray(teamsData) ? teamsData : teamsData.data || []) as TeamOption[]
      setTeams(teamsArr.map((t) => ({ id: t.id, name: t.name })))
      const mentorsArr = (Array.isArray(mentorsData) ? mentorsData : mentorsData.data || []) as MentorOption[]
      setMentors(mentorsArr.map((m) => ({ id: m.id, name: m.name })))
    } catch (err) {
      console.error('Failed to fetch onboarding data:', err)
      setDevelopers([])
      setTeams([])
      setMentors([])
      setError('We could not load onboarding data right now. Please refresh and try again.')
    } finally {
      setLoading(false)
    }
  }

  // Debounce search query to reduce unnecessary filtering (Requirements 8.4, 8.5)
  const debouncedSearchQuery = useDebounce(searchQuery, 300)

  // Filter developers
  const filteredDevelopers = useMemo(() => {
    return developers.filter((dev) => {
      const matchesSearch =
        dev.user.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        dev.user.email.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'ALL' || dev.status === statusFilter
      const matchesTeam = teamFilter === 'ALL' || dev.team?.id === teamFilter
      const matchesMentor = 
        mentorFilter === 'ALL' || 
        (mentorFilter === 'NONE' && !dev.mentor) ||
        (dev.mentor?.id === mentorFilter)
      return matchesSearch && matchesStatus && matchesTeam && matchesMentor
    })
  }, [developers, debouncedSearchQuery, statusFilter, teamFilter, mentorFilter])

  // Calculate statistics from developer data
  const calculatedStats = useMemo(() => {
    const inProgress = developers.filter(d => d.status === 'IN_PROGRESS').length
    const atRisk = developers.filter(d => d.status === 'AT_RISK').length
    const completed = developers.filter(d => d.status === 'COMPLETED').length
    const withoutMentor = developers.filter(d => !d.mentor).length
    
    return { inProgress, atRisk, completed, withoutMentor }
  }, [developers])

  // Format data for export - include all developer progress data
  const exportData = useMemo(() => {
    return filteredDevelopers.map((dev) => {
      const milestones = dev.milestones || []
      const checklist = dev.checklist || []
      const completedMilestones = milestones.filter(m => m.achievedAt !== null).length
      const completedChecklist = checklist.filter(c => c.isCompleted).length

      return {
        'Developer Name': dev.user.name,
        'Email': dev.user.email,
        'Status': dev.status,
        'Team': dev.team?.name || 'No team',
        'Start Date': formatDate(dev.startDate),
        'Overall Progress (%)': Math.round(dev.progress),
        'Days Remaining': dev.daysRemaining || 0,
        'Mentor': dev.mentor?.name || 'Not assigned',
        'Commits': dev.commitCount || 0,
        'Average DQS': dev.avgDqs || 0,
        'Milestones Completed': `${completedMilestones}/${milestones.length}`,
        'Checklist Completed': `${completedChecklist}/${checklist.length}`,
        'Milestones': milestones.map(m => 
          `${getMilestoneLabel(m.type)}${m.achievedAt ? ` (${formatDate(m.achievedAt)})` : ' (Not achieved)'}`
        ).join('; '),
        'Checklist Items': checklist.map(c => 
          `${c.title}${c.isCompleted ? ` (Completed${c.completedAt ? ` on ${formatDate(c.completedAt)}` : ''})` : ' (Pending)'}`
        ).join('; '),
      }
    })
  }, [filteredDevelopers])

  const handleOpenAssignMentor = (developerId: string) => {
    const developer = developers.find(d => d.id === developerId)
    if (developer) {
      setAssignMentorModal({
        isOpen: true,
        developerId,
        developerName: developer.user.name,
      })
    }
  }

  const handleAssignMentor = async (mentorId: string) => {
    if (!assignMentorModal.developerId) return
    try {
      await onboardingService.assignMentor(assignMentorModal.developerId, mentorId)
      fetchData()
      setAssignMentorModal({ isOpen: false, developerId: null, developerName: '' })
    } catch (err) {
      console.error('Failed to assign mentor:', err)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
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
        aria-label="Developer onboarding page"
      >
      {/* Header - Mobile Optimized */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <header>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Developer Onboarding
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-500 dark:text-slate-400">
            Track and manage new developer onboarding progress
          </p>
        </header>
        <div className="flex flex-wrap items-center gap-2">
          <ExportButton
            data={exportData}
            filename={`onboarding-report-${new Date().toISOString().split('T')[0]}`}
            format="csv"
            variant="outline"
            size="sm"
            className="touch-manipulation min-h-[44px]"
            data-export-onboarding
            aria-label="Export onboarding data as CSV"
          >
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">CSV</span>
          </ExportButton>
          <ExportButton
            data={exportData}
            filename={`onboarding-report-${new Date().toISOString().split('T')[0]}`}
            format="json"
            variant="outline"
            size="sm"
            className="touch-manipulation min-h-[44px]"
            aria-label="Export onboarding data as JSON"
          >
            <span className="hidden sm:inline">Export JSON</span>
            <span className="sm:hidden">JSON</span>
          </ExportButton>
        </div>
      </motion.div>

      {error && (
        <motion.div variants={itemVariants}>
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300">
            {error}
          </div>
        </motion.div>
      )}

      {/* Summary Stats */}
      <motion.div variants={itemVariants}>
        <SummaryStatsCard stats={calculatedStats} totalDevelopers={developers.length} />
      </motion.div>

      {/* Filters - Mobile Optimized */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4" role="search" aria-label="Filter onboarding developers">
        <div className="flex-1 min-w-full sm:min-w-[200px] sm:max-w-sm">
          <Input
            type="text"
            placeholder="Search developers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="h-4 w-4" />}
            className="w-full touch-manipulation min-h-[44px]"
            aria-label="Search developers by name or email"
          />
        </div>

        <Dropdown
          trigger={
            <Button variant="outline" size="sm" className="touch-manipulation min-h-[44px] w-full sm:w-auto justify-between" aria-label={`Filter by status: ${statusFilter === 'ALL' ? 'All statuses' : statusFilter.replace('_', ' ')}`}>
              <span className="flex items-center gap-2">
                <Filter className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Status: </span>
                {statusFilter === 'ALL' ? 'All' : statusFilter.replace('_', ' ')}
              </span>
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
            onClick={() => setStatusFilter('ALL')}
            aria-label="Show all statuses"
          >
            All Statuses
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
            onClick={() => setStatusFilter('IN_PROGRESS')}
            aria-label="Show only in progress developers"
          >
            In Progress
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
            onClick={() => setStatusFilter('AT_RISK')}
            aria-label="Show only at risk developers"
          >
            At Risk
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
            onClick={() => setStatusFilter('COMPLETED')}
            aria-label="Show only completed developers"
          >
            Completed
          </button>
        </Dropdown>

        <Dropdown
          trigger={
            <Button variant="outline" size="sm" className="touch-manipulation min-h-[44px] w-full sm:w-auto justify-between" aria-label={`Filter by team: ${teamFilter === 'ALL' ? 'All teams' : teams.find(t => t.id === teamFilter)?.name || 'Unknown'}`}>
              <span className="flex items-center gap-2 truncate">
                <Users className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Team: </span>
                <span className="truncate">{teamFilter === 'ALL' ? 'All' : teams.find(t => t.id === teamFilter)?.name || 'Unknown'}</span>
              </span>
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
            onClick={() => setTeamFilter('ALL')}
            aria-label="Show all teams"
          >
            All Teams
          </button>
          {teams.map((team) => (
            <button
              key={team.id}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
              onClick={() => setTeamFilter(team.id)}
              aria-label={`Filter by team: ${team.name}`}
            >
              {team.name}
            </button>
          ))}
        </Dropdown>

        <Dropdown
          trigger={
            <Button variant="outline" size="sm" className="touch-manipulation min-h-[44px] w-full sm:w-auto justify-between" aria-label={`Filter by mentor: ${mentorFilter === 'ALL' ? 'All mentors' : mentorFilter === 'NONE' ? 'No mentor' : mentors.find(m => m.id === mentorFilter)?.name || 'Unknown'}`}>
              <span className="flex items-center gap-2 truncate">
                <User className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Mentor: </span>
                <span className="truncate">{mentorFilter === 'ALL' ? 'All' : mentorFilter === 'NONE' ? 'No Mentor' : mentors.find(m => m.id === mentorFilter)?.name || 'Unknown'}</span>
              </span>
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
            onClick={() => setMentorFilter('ALL')}
            aria-label="Show all mentors"
          >
            All Mentors
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
            onClick={() => setMentorFilter('NONE')}
            aria-label="Show developers without a mentor"
          >
            No Mentor
          </button>
          {mentors.map((mentor) => (
            <button
              key={mentor.id}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 touch-manipulation min-h-[44px]"
              onClick={() => setMentorFilter(mentor.id)}
              aria-label={`Filter by mentor: ${mentor.name}`}
            >
              {mentor.name}
            </button>
          ))}
        </Dropdown>
      </motion.div>

      {/* Developer Cards */}
      <motion.div variants={itemVariants} className="space-y-4" role="region" aria-label="Onboarding developers list">
        {filteredDevelopers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <UserPlus className="h-12 w-12 text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                No onboarding developers
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {developers.length === 0 ? 'No developers are currently being onboarded' : 'Try adjusting your filters'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredDevelopers.map((developer) => (
            <OnboardingDeveloperCard
              key={developer.id}
              developer={developer}
              onAssignMentor={handleOpenAssignMentor}
              onRefresh={fetchData}
            />
          ))
        )}
      </motion.div>

      {/* Assign Mentor Modal */}
      <AssignMentorModal
        isOpen={assignMentorModal.isOpen}
        onClose={() => setAssignMentorModal({ isOpen: false, developerId: null, developerName: '' })}
        developerId={assignMentorModal.developerId || ''}
        developerName={assignMentorModal.developerName}
        onAssign={handleAssignMentor}
      />
      <KeyboardShortcutsHelp shortcuts={onboardingShortcuts} pageName="Onboarding" />
    </motion.div>
    </ErrorBoundary>
  )
}
