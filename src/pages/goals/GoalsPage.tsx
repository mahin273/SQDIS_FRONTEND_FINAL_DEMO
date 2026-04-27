import { useState, useMemo, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Target,
  Plus,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Users,
  BarChart3,
  Calendar,
  Loader2,
  AlertCircle,
  Copy,
  History,
  FileText,
  Download,
  ChevronDown,
  ChevronRight,
  Trash2,
  Edit,
  MoreVertical,
  Award,
  ArrowUpDown,
  X,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Dropdown, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { Goal, GoalStatus, MetricType, ComparisonOp, Team, User } from '@/types'
import { goalsService, teamsService } from '@/services'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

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

// Extended types
interface KeyResult {
  id: string
  description: string
  targetValue: number
  currentValue: number
  weight: number
  progressPercentage?: number
  isAchieved?: boolean
}

interface GoalWithKeyResults extends Goal {
  keyResults?: KeyResult[]
  isOKR?: boolean
  keyResultsCount?: number
  keyResultsAchieved?: number
  project?: { id: string; name: string }
}

interface GoalTemplate {
  id: string
  name: string
  metricType: MetricType
  targetValue: number
  operator: ComparisonOp
  durationDays: number
}

interface GoalSnapshot {
  id: string
  goalId: string
  name: string
  metricType: MetricType
  targetValue: number
  finalValue: number
  finalStatus: GoalStatus
  progressPercentage: number
  wasAchieved: boolean
  snapshotAt: string
  startDate: string
  endDate: string
}

interface TeamComparison {
  teamId: string
  teamName: string
  totalGoals: number
  achievedGoals: number
  achievementRate: number
}

interface AchievementRateData {
  month: string
  rate: number
  achieved: number
  total: number
}

// Sort options
type SortOption = 'progress-asc' | 'progress-desc' | 'endDate-asc' | 'endDate-desc' | 'createdAt-desc' | 'status'

// Helper functions
function getStatusColor(status: GoalStatus) {
  switch (status) {
    case 'ACHIEVED':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'IN_PROGRESS':
    case 'ACTIVE':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'AT_RISK':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'NOT_STARTED':
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
    case 'FAILED':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
  }
}

function getStatusIcon(status: GoalStatus) {
  switch (status) {
    case 'ACHIEVED':
      return <CheckCircle2 className="h-3 w-3" />
    case 'IN_PROGRESS':
    case 'ACTIVE':
      return <TrendingUp className="h-3 w-3" />
    case 'AT_RISK':
      return <AlertTriangle className="h-3 w-3" />
    case 'NOT_STARTED':
      return <Clock className="h-3 w-3" />
    case 'FAILED':
      return <TrendingDown className="h-3 w-3" />
    default:
      return <Clock className="h-3 w-3" />
  }
}

function getMetricTypeLabel(type: MetricType | string) {
  switch (type) {
    case 'DQS':
      return 'Developer Quality Score'
    case 'SQS':
      return 'Software Quality Score'
    case 'COVERAGE':
      return 'Test Coverage'
    case 'COMMITS':
    case 'COMMIT_COUNT':
      return 'Commits'
    case 'REVIEWS':
    case 'REVIEW_COUNT':
      return 'Code Reviews'
    case 'BUGS_FIXED':
    case 'BUG_COUNT':
      return 'Bugs'
    default:
      return type
  }
}

function getMetricTypeIcon(type: MetricType | string) {
  switch (type) {
    case 'DQS':
    case 'SQS':
      return <BarChart3 className="h-4 w-4" />
    case 'COVERAGE':
      return <Target className="h-4 w-4" />
    default:
      return <TrendingUp className="h-4 w-4" />
  }
}

function getProgressColor(progress: number, status: GoalStatus) {
  if (status === 'ACHIEVED') return 'bg-green-500'
  if (status === 'AT_RISK') return 'bg-red-500'
  if (progress >= 75) return 'bg-green-500'
  if (progress >= 50) return 'bg-blue-500'
  if (progress >= 25) return 'bg-amber-500'
  return 'bg-red-500'
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getDaysRemaining(endDate: string): number {
  const end = new Date(endDate).getTime()
  const now = Date.now()
  return Math.ceil((end - now) / (1000 * 60 * 60 * 24))
}

function getComparisonLabel(op: ComparisonOp | string): string {
  switch (op) {
    case 'GTE':
      return '≥'
    case 'LTE':
      return '≤'
    case 'EQ':
      return '='
    case 'GT':
      return '>'
    case 'LT':
      return '<'
    default:
      return op
  }
}

function mapGoalFromApi(g: any): GoalWithKeyResults {
  return {
    ...g,
    title: g.name || g.title,
    comparisonOp: g.operator || g.comparisonOp,
    status: g.status || 'ACTIVE',
    progress: g.progress?.percentage ?? (g.currentValue && g.targetValue 
      ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100))
      : 0),
    keyResults: g.keyResults?.map((kr: any) => ({
      ...kr,
      progressPercentage: kr.progressPercentage ?? (kr.targetValue > 0 
        ? Math.min(100, Math.round((kr.currentValue / kr.targetValue) * 100))
        : 0),
      isAchieved: kr.isAchieved ?? kr.currentValue >= kr.targetValue,
    })),
  }
}

// Progress Bar Component
function ProgressBar({ progress, status, size = 'md' }: { progress: number; status: GoalStatus; size?: 'sm' | 'md' }) {
  return (
    <div className={cn('w-full rounded-full bg-slate-200 dark:bg-slate-700', size === 'sm' ? 'h-1.5' : 'h-2')}>
      <div
        className={cn('rounded-full transition-all duration-500', getProgressColor(progress, status), size === 'sm' ? 'h-1.5' : 'h-2')}
        style={{ width: `${Math.min(progress, 100)}%` }}
      />
    </div>
  )
}


// Key Result Item Component with edit capability
function KeyResultItem({ 
  keyResult, 
  goalId,
  onUpdate,
  onDelete,
  editable = false 
}: { 
  keyResult: KeyResult
  goalId: string
  onUpdate?: (krId: string, data: any) => void
  onDelete?: (krId: string) => void
  editable?: boolean
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [currentValue, setCurrentValue] = useState(keyResult.currentValue.toString())
  const progress = keyResult.progressPercentage ?? Math.min(100, Math.round((keyResult.currentValue / keyResult.targetValue) * 100))
  const isAchieved = keyResult.isAchieved ?? keyResult.currentValue >= keyResult.targetValue

  const handleSave = () => {
    if (onUpdate) {
      onUpdate(keyResult.id, { currentValue: Number(currentValue) })
    }
    setIsEditing(false)
  }

  return (
    <div className="py-2 group">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2 flex-1">
          {isAchieved && <CheckCircle2 className="h-4 w-4 text-green-500" />}
          <span className={cn(
            "text-sm",
            isAchieved ? "text-green-700 dark:text-green-400" : "text-slate-700 dark:text-slate-300"
          )}>
            {keyResult.description}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <div className="flex items-center gap-1">
              <Input
                type="number"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-20 h-7 text-xs"
              />
              <span className="text-xs text-slate-500">/ {keyResult.targetValue}</span>
              <Button size="sm" variant="ghost" onClick={handleSave} className="h-6 px-2">
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)} className="h-6 px-2">
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <>
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {keyResult.currentValue}/{keyResult.targetValue}
              </span>
              {editable && (
                <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setIsEditing(true)} className="h-6 px-2">
                    <Edit className="h-3 w-3" />
                  </Button>
                  {onDelete && (
                    <Button size="sm" variant="ghost" onClick={() => onDelete(keyResult.id)} className="h-6 px-2 text-red-500">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <ProgressBar progress={progress} status={isAchieved ? 'ACHIEVED' : 'IN_PROGRESS'} size="sm" />
    </div>
  )
}

// Goal Card Component with OKR expansion
function GoalCard({ 
  goal, 
  onViewDetails,
  onDuplicate,
  onDelete,
  onUpdateKeyResult,
  onDeleteKeyResult,
}: { 
  goal: GoalWithKeyResults
  onViewDetails: (goal: GoalWithKeyResults) => void
  onDuplicate?: (goal: GoalWithKeyResults) => void
  onDelete?: (goalId: string) => void
  onUpdateKeyResult?: (goalId: string, krId: string, data: any) => void
  onDeleteKeyResult?: (goalId: string, krId: string) => void
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const daysRemaining = getDaysRemaining(goal.endDate)
  const isOverdue = daysRemaining < 0
  const isAtRisk = goal.status === 'AT_RISK'
  const hasKeyResults = goal.keyResults && goal.keyResults.length > 0

  return (
    <Card className={cn(
      'transition-all hover:shadow-md',
      isAtRisk && 'border-red-200 dark:border-red-800'
    )}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 cursor-pointer" onClick={() => onViewDetails(goal)}>
            <div className="flex items-center gap-2 mb-1">
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                getStatusColor(goal.status)
              )}>
                {getStatusIcon(goal.status)}
                {(goal.status || 'ACTIVE').replace('_', ' ')}
              </span>
              {hasKeyResults && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                  OKR
                </span>
              )}
              {isOverdue && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                  Overdue
                </span>
              )}
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">{goal.title}</h3>
            {goal.description && (
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{goal.description}</p>
            )}
          </div>
          <div className="flex items-start gap-2">
            <div className="text-right">
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{goal.progress}%</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">progress</div>
            </div>
            <Dropdown
              trigger={
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              }
            >
              <button
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => onViewDetails(goal)}
              >
                <FileText className="h-4 w-4" />
                View Details
              </button>
              {onDuplicate && (
                <button
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                  onClick={() => onDuplicate(goal)}
                >
                  <Copy className="h-4 w-4" />
                  Duplicate
                </button>
              )}
              {onDelete && (
                <button
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                  onClick={() => onDelete(goal.id)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              )}
            </Dropdown>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-3">
          <ProgressBar progress={goal.progress} status={goal.status} />
        </div>

        {/* Metric info */}
        <div className="flex items-center justify-between text-sm mb-3">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            {getMetricTypeIcon(goal.metricType)}
            <span>{getMetricTypeLabel(goal.metricType)}</span>
          </div>
          <div className="font-medium text-slate-900 dark:text-slate-100">
            {goal.currentValue} {getComparisonLabel(goal.comparisonOp)} {goal.targetValue}
          </div>
        </div>

        {/* Key Results expandable section */}
        {hasKeyResults && (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-3 mb-3">
            <button
              className="flex items-center justify-between w-full text-xs font-medium text-slate-500 dark:text-slate-400 mb-2"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <span>Key Results ({goal.keyResultsAchieved || 0}/{goal.keyResults!.length} achieved)</span>
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            {isExpanded ? (
              <div className="space-y-1 divide-y divide-slate-100 dark:divide-slate-800">
                {goal.keyResults!.map((kr) => (
                  <KeyResultItem 
                    key={kr.id} 
                    keyResult={kr} 
                    goalId={goal.id}
                    editable
                    onUpdate={(krId, data) => onUpdateKeyResult?.(goal.id, krId, data)}
                    onDelete={(krId) => onDeleteKeyResult?.(goal.id, krId)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {goal.keyResults!.slice(0, 2).map((kr) => (
                  <div key={kr.id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400 truncate flex-1 mr-2">
                      {kr.isAchieved && <CheckCircle2 className="h-3 w-3 inline mr-1 text-green-500" />}
                      {kr.description}
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {kr.progressPercentage || Math.round((kr.currentValue / kr.targetValue) * 100)}%
                    </span>
                  </div>
                ))}
                {goal.keyResults!.length > 2 && (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    +{goal.keyResults!.length - 2} more
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer info */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-4">
            {goal.team && (
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {goal.team.name}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(goal.endDate)}
            </span>
          </div>
          <span className={cn(isOverdue ? 'text-red-500' : daysRemaining <= 7 ? 'text-amber-500' : '')}>
            {isOverdue ? `${Math.abs(daysRemaining)} days overdue` : `${daysRemaining} days left`}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}


// Goal Detail Modal with Activity
function GoalDetailModal({
  goal,
  isOpen,
  onClose,
  onAddKeyResult,
  onUpdateKeyResult,
  onDeleteKeyResult,
}: {
  goal: GoalWithKeyResults | null
  isOpen: boolean
  onClose: () => void
  onAddKeyResult?: (goalId: string, data: any) => void
  onUpdateKeyResult?: (goalId: string, krId: string, data: any) => void
  onDeleteKeyResult?: (goalId: string, krId: string) => void
}) {
  const [showAddKR, setShowAddKR] = useState(false)
  const [newKRDescription, setNewKRDescription] = useState('')
  const [newKRTarget, setNewKRTarget] = useState('')
  const [newKRWeight, setNewKRWeight] = useState('1')

  if (!goal) return null

  const daysRemaining = getDaysRemaining(goal.endDate)
  const isOverdue = daysRemaining < 0

  const handleAddKeyResult = () => {
    if (onAddKeyResult && newKRDescription && newKRTarget) {
      onAddKeyResult(goal.id, {
        description: newKRDescription,
        targetValue: Number(newKRTarget),
        weight: Number(newKRWeight) || 1,
      })
      setNewKRDescription('')
      setNewKRTarget('')
      setNewKRWeight('1')
      setShowAddKR(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Goal Details" size="lg">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
            <Target className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                getStatusColor(goal.status)
              )}>
                {getStatusIcon(goal.status)}
                {(goal.status || 'ACTIVE').replace('_', ' ')}
              </span>
              {goal.keyResults && goal.keyResults.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                  OKR
                </span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{goal.title}</h3>
            {goal.description && (
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{goal.description}</p>
            )}
          </div>
        </div>

        {/* Progress */}
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Overall Progress</span>
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">{goal.progress}%</span>
          </div>
          <ProgressBar progress={goal.progress} status={goal.status} />
          <div className="flex items-center justify-between mt-2 text-sm">
            <span className="text-slate-600 dark:text-slate-400">
              Current: {goal.currentValue}
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              Target: {getComparisonLabel(goal.comparisonOp)} {goal.targetValue}
            </span>
          </div>
        </div>

        {/* Key Results */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Key Results {goal.keyResults && `(${goal.keyResultsAchieved || 0}/${goal.keyResults.length} achieved)`}
            </h4>
            <Button size="sm" variant="outline" onClick={() => setShowAddKR(!showAddKR)}>
              <Plus className="h-3 w-3 mr-1" />
              Add Key Result
            </Button>
          </div>
          
          {showAddKR && (
            <div className="p-3 mb-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <div className="space-y-2">
                <Input
                  placeholder="Key result description"
                  value={newKRDescription}
                  onChange={(e) => setNewKRDescription(e.target.value)}
                />
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Target value"
                    value={newKRTarget}
                    onChange={(e) => setNewKRTarget(e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    placeholder="Weight"
                    value={newKRWeight}
                    onChange={(e) => setNewKRWeight(e.target.value)}
                    className="w-24"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => setShowAddKR(false)}>Cancel</Button>
                  <Button size="sm" onClick={handleAddKeyResult}>Add</Button>
                </div>
              </div>
            </div>
          )}

          {goal.keyResults && goal.keyResults.length > 0 ? (
            <div className="space-y-1 divide-y divide-slate-200 dark:divide-slate-700">
              {goal.keyResults.map((kr) => (
                <KeyResultItem 
                  key={kr.id} 
                  keyResult={kr} 
                  goalId={goal.id}
                  editable
                  onUpdate={(krId, data) => onUpdateKeyResult?.(goal.id, krId, data)}
                  onDelete={(krId) => onDeleteKeyResult?.(goal.id, krId)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">
              No key results yet. Add key results to turn this into an OKR.
            </p>
          )}
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Metric Type</span>
            <div className="flex items-center gap-2 mt-1 font-medium text-slate-900 dark:text-slate-100">
              {getMetricTypeIcon(goal.metricType)}
              {getMetricTypeLabel(goal.metricType)}
            </div>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Owner</span>
            <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{goal.owner?.name || 'Unknown'}</div>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Start Date</span>
            <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{formatDate(goal.startDate)}</div>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">End Date</span>
            <div className={cn('mt-1 font-medium', isOverdue ? 'text-red-500' : 'text-slate-900 dark:text-slate-100')}>
              {formatDate(goal.endDate)}
              {isOverdue && ' (Overdue)'}
            </div>
          </div>
          {goal.team && (
            <div>
              <span className="text-slate-500 dark:text-slate-400">Team</span>
              <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{goal.team.name}</div>
            </div>
          )}
          {goal.project && (
            <div>
              <span className="text-slate-500 dark:text-slate-400">Project</span>
              <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{goal.project.name}</div>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  )
}


// Create Goal Modal with Template Support
function CreateGoalModal({
  isOpen,
  onClose,
  onSubmit,
  templates,
  teams,
  duplicateFrom,
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: any) => void
  templates: GoalTemplate[]
  teams: Team[]
  duplicateFrom?: GoalWithKeyResults | null
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [metricType, setMetricType] = useState<MetricType>('DQS')
  const [targetValue, setTargetValue] = useState('')
  const [comparisonOp, setComparisonOp] = useState<ComparisonOp>('GTE')
  const [endDate, setEndDate] = useState('')
  const [teamId, setTeamId] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')
  const [copyKeyResults, setCopyKeyResults] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Pre-fill from duplicate
  useEffect(() => {
    if (duplicateFrom) {
      setTitle(`Copy of ${duplicateFrom.title}`)
      setDescription(duplicateFrom.description || '')
      setMetricType(duplicateFrom.metricType)
      setTargetValue(duplicateFrom.targetValue.toString())
      setComparisonOp(duplicateFrom.comparisonOp)
      setTeamId(duplicateFrom.teamId || '')
    }
  }, [duplicateFrom])

  // Apply template
  useEffect(() => {
    if (selectedTemplate) {
      const template = templates.find(t => t.id === selectedTemplate)
      if (template) {
        setMetricType(template.metricType)
        setTargetValue(template.targetValue.toString())
        setComparisonOp(template.operator)
        // Calculate end date from duration
        const end = new Date()
        end.setDate(end.getDate() + template.durationDays)
        setEndDate(end.toISOString().split('T')[0])
      }
    }
  }, [selectedTemplate, templates])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}
    
    if (!title.trim()) newErrors.title = 'Title is required'
    if (!targetValue || isNaN(Number(targetValue))) newErrors.targetValue = 'Valid target value is required'
    if (!endDate) newErrors.endDate = 'End date is required'
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    const data: any = {
      name: title,
      description,
      metricType,
      targetValue: Number(targetValue),
      operator: comparisonOp,
      endDate: new Date(endDate).toISOString(),
      startDate: new Date().toISOString(),
    }

    if (teamId) data.teamId = teamId
    if (selectedTemplate) data.templateId = selectedTemplate

    // Copy key results if duplicating
    if (duplicateFrom && copyKeyResults && duplicateFrom.keyResults?.length) {
      data.keyResults = duplicateFrom.keyResults.map(kr => ({
        description: kr.description,
        targetValue: kr.targetValue,
        weight: kr.weight,
      }))
    }

    onSubmit(data)
    handleClose()
  }

  const handleClose = () => {
    setTitle('')
    setDescription('')
    setMetricType('DQS')
    setTargetValue('')
    setComparisonOp('GTE')
    setEndDate('')
    setTeamId('')
    setSelectedTemplate('')
    setCopyKeyResults(true)
    setErrors({})
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={duplicateFrom ? "Duplicate Goal" : "Create New Goal"} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Template Selection */}
        {!duplicateFrom && templates.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Use Template (Optional)
            </label>
            <select
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-all duration-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
            >
              <option value="">No template</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({getMetricTypeLabel(t.metricType)} {getComparisonLabel(t.operator)} {t.targetValue})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Duplicate key results option */}
        {duplicateFrom && duplicateFrom.keyResults && duplicateFrom.keyResults.length > 0 && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <input
              type="checkbox"
              id="copyKeyResults"
              checked={copyKeyResults}
              onChange={(e) => setCopyKeyResults(e.target.checked)}
              className="rounded border-slate-300"
            />
            <label htmlFor="copyKeyResults" className="text-sm text-slate-700 dark:text-slate-300">
              Copy {duplicateFrom.keyResults.length} key results
            </label>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Title *
          </label>
          <Input
            type="text"
            placeholder="e.g., Improve Team DQS Score"
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (errors.title) setErrors({ ...errors, title: '' }) }}
            error={errors.title}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Description
          </label>
          <textarea
            className="flex min-h-[80px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-all duration-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            placeholder="Describe the goal..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Metric Type *
            </label>
            <select
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-all duration-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              value={metricType}
              onChange={(e) => setMetricType(e.target.value as MetricType)}
            >
              <option value="DQS">Developer Quality Score</option>
              <option value="COVERAGE">Test Coverage</option>
              <option value="COMMIT_COUNT">Commits</option>
              <option value="REVIEW_COUNT">Code Reviews</option>
              <option value="BUG_COUNT">Bugs</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Comparison *
            </label>
            <select
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-all duration-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              value={comparisonOp}
              onChange={(e) => setComparisonOp(e.target.value as ComparisonOp)}
            >
              <option value="GTE">Greater than or equal (≥)</option>
              <option value="LTE">Less than or equal (≤)</option>
              <option value="EQ">Equal to (=)</option>
              <option value="GT">Greater than (&gt;)</option>
              <option value="LT">Less than (&lt;)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Target Value *
            </label>
            <Input
              type="number"
              placeholder="e.g., 85"
              value={targetValue}
              onChange={(e) => { setTargetValue(e.target.value); if (errors.targetValue) setErrors({ ...errors, targetValue: '' }) }}
              error={errors.targetValue}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              End Date *
            </label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); if (errors.endDate) setErrors({ ...errors, endDate: '' }) }}
              error={errors.endDate}
            />
          </div>
        </div>

        {/* Team Selection */}
        {teams.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Team (Optional)
            </label>
            <select
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-all duration-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
            >
              <option value="">Personal Goal</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
          <Button type="submit">
            <Plus className="mr-2 h-4 w-4" />
            {duplicateFrom ? 'Duplicate Goal' : 'Create Goal'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}


// Template Management Modal
function TemplateModal({
  isOpen,
  onClose,
  templates,
  onCreateTemplate,
  onDeleteTemplate,
}: {
  isOpen: boolean
  onClose: () => void
  templates: GoalTemplate[]
  onCreateTemplate: (data: any) => void
  onDeleteTemplate: (id: string) => void
}) {
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [metricType, setMetricType] = useState<MetricType>('DQS')
  const [targetValue, setTargetValue] = useState('')
  const [operator, setOperator] = useState<ComparisonOp>('GTE')
  const [durationDays, setDurationDays] = useState('30')

  const handleCreate = () => {
    if (name && targetValue && durationDays) {
      onCreateTemplate({
        name,
        metricType,
        targetValue: Number(targetValue),
        operator,
        durationDays: Number(durationDays),
      })
      setName('')
      setMetricType('DQS')
      setTargetValue('')
      setOperator('GTE')
      setDurationDays('30')
      setShowCreate(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Goal Templates" size="lg">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Templates help you quickly create goals with pre-defined settings.
          </p>
          <Button size="sm" onClick={() => setShowCreate(!showCreate)}>
            <Plus className="h-4 w-4 mr-1" />
            New Template
          </Button>
        </div>

        {showCreate && (
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
            <h4 className="font-medium mb-3">Create Template</h4>
            <div className="space-y-3">
              <Input
                placeholder="Template name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  value={metricType}
                  onChange={(e) => setMetricType(e.target.value as MetricType)}
                >
                  <option value="DQS">DQS</option>
                  <option value="COVERAGE">Coverage</option>
                  <option value="COMMIT_COUNT">Commits</option>
                  <option value="REVIEW_COUNT">Reviews</option>
                  <option value="BUG_COUNT">Bugs</option>
                </select>
                <select
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  value={operator}
                  onChange={(e) => setOperator(e.target.value as ComparisonOp)}
                >
                  <option value="GTE">≥</option>
                  <option value="LTE">≤</option>
                  <option value="EQ">=</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="number"
                  placeholder="Target value"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                />
                <Input
                  type="number"
                  placeholder="Duration (days)"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button size="sm" onClick={handleCreate}>Create</Button>
              </div>
            </div>
          </div>
        )}

        {templates.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-slate-500 dark:text-slate-400">No templates yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {templates.map((template) => (
              <div
                key={template.id}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{template.name}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    {getMetricTypeLabel(template.metricType)} {getComparisonLabel(template.operator)} {template.targetValue} • {template.durationDays} days
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-500"
                  onClick={() => onDeleteTemplate(template.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  )
}

// History Modal with Snapshots
function HistoryModal({
  isOpen,
  onClose,
  history,
  achievementRate,
  loading,
}: {
  isOpen: boolean
  onClose: () => void
  history: GoalSnapshot[]
  achievementRate: AchievementRateData[]
  loading: boolean
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Goal History & Analytics" size="xl">
      <div className="space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        ) : (
          <>
            {/* Achievement Rate Chart */}
            {achievementRate.length > 0 && (
              <div>
                <h4 className="font-medium mb-3 text-slate-900 dark:text-slate-100">Achievement Rate Over Time</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={achievementRate}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                      <Line type="monotone" dataKey="rate" stroke="#3b82f6" strokeWidth={2} name="Achievement Rate" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Historical Goals */}
            <div>
              <h4 className="font-medium mb-3 text-slate-900 dark:text-slate-100">Completed Goals</h4>
              {history.length === 0 ? (
                <p className="text-center py-8 text-slate-500 dark:text-slate-400">No completed goals yet</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {history.map((snapshot) => (
                    <div
                      key={snapshot.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-3">
                        {snapshot.wasAchieved ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        ) : (
                          <X className="h-5 w-5 text-red-500" />
                        )}
                        <div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">{snapshot.name}</div>
                          <div className="text-sm text-slate-500 dark:text-slate-400">
                            {getMetricTypeLabel(snapshot.metricType)} • {snapshot.finalValue}/{snapshot.targetValue} ({snapshot.progressPercentage.toFixed(0)}%)
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                          snapshot.wasAchieved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        )}>
                          {snapshot.wasAchieved ? 'Achieved' : 'Failed'}
                        </span>
                        <div className="text-xs text-slate-500 mt-1">{formatDate(snapshot.snapshotAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  )
}

// Team Comparison Modal
function TeamComparisonModal({
  isOpen,
  onClose,
  data,
  loading,
}: {
  isOpen: boolean
  onClose: () => void
  data: TeamComparison[]
  loading: boolean
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Team Goal Performance" size="lg">
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        ) : data.length === 0 ? (
          <p className="text-center py-8 text-slate-500 dark:text-slate-400">No team data available</p>
        ) : (
          <>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis type="category" dataKey="teamName" width={100} />
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                  <Bar dataKey="achievementRate" fill="#3b82f6" name="Achievement Rate" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2">
              {data.map((team) => (
                <div
                  key={team.teamId}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-slate-400" />
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">{team.teamName}</div>
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        {team.achievedGoals}/{team.totalGoals} goals achieved
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {team.achievementRate.toFixed(0)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  )
}


// Main GoalsPage component
export function GoalsPage() {
  // State
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'ALL'>('ALL')
  const [metricFilter, setMetricFilter] = useState<MetricType | 'ALL'>('ALL')
  const [teamFilter, setTeamFilter] = useState<string>('ALL')
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL')
  const [sortBy, setSortBy] = useState<SortOption>('endDate-asc')
  const [activeTab, setActiveTab] = useState<'all' | 'at-risk' | 'achieved' | 'history'>('all')
  
  // Modal states
  const [selectedGoal, setSelectedGoal] = useState<GoalWithKeyResults | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [isTeamComparisonModalOpen, setIsTeamComparisonModalOpen] = useState(false)
  const [duplicateGoal, setDuplicateGoal] = useState<GoalWithKeyResults | null>(null)

  // Data states
  const [goals, setGoals] = useState<GoalWithKeyResults[]>([])
  const [templates, setTemplates] = useState<GoalTemplate[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [history, setHistory] = useState<GoalSnapshot[]>([])
  const [achievementRate, setAchievementRate] = useState<AchievementRateData[]>([])
  const [teamComparison, setTeamComparison] = useState<TeamComparison[]>([])
  const [loading, setLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [teamComparisonLoading, setTeamComparisonLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch goals from API
  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await goalsService.getDashboard({
        teamId: teamFilter !== 'ALL' ? teamFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        metricType: metricFilter !== 'ALL' ? metricFilter : undefined,
        ownerId: ownerFilter !== 'ALL' ? ownerFilter : undefined,
      })
      const goalsData = Array.isArray(data) ? data : (data.data || data.goals || [])
      const mappedGoals = goalsData.map(mapGoalFromApi)
      setGoals(mappedGoals)
    } catch (err: any) {
      console.error('Failed to fetch goals:', err)
      setError(err.message || 'Failed to load goals')
    } finally {
      setLoading(false)
    }
  }, [teamFilter, statusFilter, metricFilter, ownerFilter])

  // Fetch templates
  const fetchTemplates = useCallback(async () => {
    try {
      const data = await goalsService.getTemplates()
      setTemplates(Array.isArray(data) ? data : (data.data || []))
    } catch (err) {
      console.error('Failed to fetch templates:', err)
    }
  }, [])

  // Fetch teams
  const fetchTeams = useCallback(async () => {
    try {
      const data = await teamsService.getAll({})
      setTeams(Array.isArray(data) ? data : (data.data || data.teams || []))
    } catch (err) {
      console.error('Failed to fetch teams:', err)
    }
  }, [])

  // Fetch history and analytics
  const fetchHistory = useCallback(async () => {
    try {
      setHistoryLoading(true)
      const [historyData, rateData] = await Promise.all([
        goalsService.getSnapshots({ limit: 50 }),
        goalsService.getAchievementRate(undefined, 12),
      ])
      setHistory(Array.isArray(historyData) ? historyData : (historyData.data || []))
      setAchievementRate(Array.isArray(rateData) ? rateData : (rateData.data || []))
    } catch (err) {
      console.error('Failed to fetch history:', err)
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  // Fetch team comparison
  const fetchTeamComparison = useCallback(async () => {
    try {
      setTeamComparisonLoading(true)
      const data = await goalsService.getTeamComparison()
      setTeamComparison(Array.isArray(data) ? data : (data.data || data.teams || []))
    } catch (err) {
      console.error('Failed to fetch team comparison:', err)
    } finally {
      setTeamComparisonLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchGoals()
    fetchTemplates()
    fetchTeams()
  }, [fetchGoals, fetchTemplates, fetchTeams])

  // Filter and sort goals
  const filteredGoals = useMemo(() => {
    const filtered = goals.filter((goal) => {
      // Tab filter
      if (activeTab === 'at-risk' && goal.status !== 'AT_RISK') return false
      if (activeTab === 'achieved' && goal.status !== 'ACHIEVED') return false

      // Search filter
      const matchesSearch =
        goal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (goal.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)

      return matchesSearch
    })

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'progress-asc':
          return a.progress - b.progress
        case 'progress-desc':
          return b.progress - a.progress
        case 'endDate-asc':
          return new Date(a.endDate).getTime() - new Date(b.endDate).getTime()
        case 'endDate-desc':
          return new Date(b.endDate).getTime() - new Date(a.endDate).getTime()
        case 'createdAt-desc':
          return new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
        case 'status':
          const statusOrder = { 'AT_RISK': 0, 'IN_PROGRESS': 1, 'ACTIVE': 1, 'NOT_STARTED': 2, 'ACHIEVED': 3, 'FAILED': 4 }
          return (statusOrder[a.status] || 5) - (statusOrder[b.status] || 5)
        default:
          return 0
      }
    })

    return filtered
  }, [goals, searchQuery, activeTab, sortBy])

  // Calculate summary stats
  const stats = useMemo(() => {
    const atRisk = goals.filter(g => g.status === 'AT_RISK').length
    const achieved = goals.filter(g => g.status === 'ACHIEVED').length
    const inProgress = goals.filter(g => g.status === 'IN_PROGRESS' || g.status === 'ACTIVE').length
    const avgProgress = goals.length > 0 
      ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
      : 0
    return { total: goals.length, atRisk, achieved, inProgress, avgProgress }
  }, [goals])

  // Handlers
  const handleViewDetails = (goal: GoalWithKeyResults) => {
    setSelectedGoal(goal)
    setIsDetailModalOpen(true)
  }

  const handleCreateGoal = async (data: any) => {
    try {
      const newGoal = await goalsService.create(data)
      const mappedGoal = mapGoalFromApi(newGoal)
      setGoals([mappedGoal, ...goals])
      setDuplicateGoal(null)
    } catch (err: any) {
      console.error('Failed to create goal:', err)
    }
  }

  const handleDuplicateGoal = (goal: GoalWithKeyResults) => {
    setDuplicateGoal(goal)
    setIsCreateModalOpen(true)
  }

  const handleDeleteGoal = async (goalId: string) => {
    if (!confirm('Are you sure you want to delete this goal?')) return
    try {
      await goalsService.delete(goalId)
      setGoals(goals.filter(g => g.id !== goalId))
    } catch (err: any) {
      console.error('Failed to delete goal:', err)
    }
  }

  const handleAddKeyResult = async (goalId: string, data: any) => {
    try {
      const newKR = await goalsService.addKeyResult(goalId, data)
      setGoals(goals.map(g => {
        if (g.id === goalId) {
          return {
            ...g,
            keyResults: [...(g.keyResults || []), { ...newKR, progressPercentage: 0, isAchieved: false }],
            keyResultsCount: (g.keyResultsCount || 0) + 1,
          }
        }
        return g
      }))
      // Update selected goal if open
      if (selectedGoal?.id === goalId) {
        setSelectedGoal({
          ...selectedGoal,
          keyResults: [...(selectedGoal.keyResults || []), { ...newKR, progressPercentage: 0, isAchieved: false }],
          keyResultsCount: (selectedGoal.keyResultsCount || 0) + 1,
        })
      }
    } catch (err: any) {
      console.error('Failed to add key result:', err)
    }
  }

  const handleUpdateKeyResult = async (goalId: string, krId: string, data: any) => {
    try {
      const updated = await goalsService.updateKeyResult(goalId, krId, data)
      const updateGoalKRs = (goal: GoalWithKeyResults) => {
        if (goal.id !== goalId) return goal
        const updatedKRs = goal.keyResults?.map(kr => 
          kr.id === krId ? { ...kr, ...updated } : kr
        )
        const achieved = updatedKRs?.filter(kr => kr.isAchieved).length || 0
        return { ...goal, keyResults: updatedKRs, keyResultsAchieved: achieved }
      }
      setGoals(goals.map(updateGoalKRs))
      if (selectedGoal?.id === goalId) {
        setSelectedGoal(updateGoalKRs(selectedGoal))
      }
    } catch (err: any) {
      console.error('Failed to update key result:', err)
    }
  }

  const handleDeleteKeyResult = async (goalId: string, krId: string) => {
    if (!confirm('Delete this key result?')) return
    try {
      await goalsService.deleteKeyResult(goalId, krId)
      const updateGoalKRs = (goal: GoalWithKeyResults) => {
        if (goal.id !== goalId) return goal
        const updatedKRs = goal.keyResults?.filter(kr => kr.id !== krId)
        return { ...goal, keyResults: updatedKRs, keyResultsCount: updatedKRs?.length || 0 }
      }
      setGoals(goals.map(updateGoalKRs))
      if (selectedGoal?.id === goalId) {
        setSelectedGoal(updateGoalKRs(selectedGoal))
      }
    } catch (err: any) {
      console.error('Failed to delete key result:', err)
    }
  }

  const handleCreateTemplate = async (data: any) => {
    try {
      const newTemplate = await goalsService.createTemplate(data)
      setTemplates([...templates, newTemplate])
    } catch (err: any) {
      console.error('Failed to create template:', err)
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Delete this template?')) return
    try {
      await goalsService.deleteTemplate(id)
      setTemplates(templates.filter(t => t.id !== id))
    } catch (err: any) {
      console.error('Failed to delete template:', err)
    }
  }

  const handleOpenHistory = () => {
    fetchHistory()
    setIsHistoryModalOpen(true)
  }

  const handleOpenTeamComparison = () => {
    fetchTeamComparison()
    setIsTeamComparisonModalOpen(true)
  }

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Title', 'Status', 'Progress', 'Metric', 'Current', 'Target', 'Start Date', 'End Date', 'Owner', 'Team']
    const rows = filteredGoals.map(g => [
      g.title,
      g.status,
      `${g.progress}%`,
      g.metricType,
      g.currentValue,
      g.targetValue,
      formatDate(g.startDate),
      formatDate(g.endDate),
      g.owner?.name || '',
      g.team?.name || '',
    ])
    
    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `goals-export-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading && goals.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <p className="text-red-500">{error}</p>
        <Button className="mt-4" onClick={fetchGoals}>Retry</Button>
      </div>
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Quality Goals</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Track and manage quality objectives and key results
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleOpenHistory}>
            <History className="mr-2 h-4 w-4" />
            History
          </Button>
          <Button variant="outline" onClick={handleOpenTeamComparison}>
            <Users className="mr-2 h-4 w-4" />
            Team Comparison
          </Button>
          <Button variant="outline" onClick={() => setIsTemplateModalOpen(true)}>
            <FileText className="mr-2 h-4 w-4" />
            Templates
          </Button>
          <Button onClick={() => { setDuplicateGoal(null); setIsCreateModalOpen(true) }}>
            <Plus className="mr-2 h-4 w-4" />
            Create Goal
          </Button>
        </div>
      </motion.div>

      {/* At-Risk Alert Banner */}
      {stats.atRisk > 0 && (
        <motion.div variants={itemVariants}>
          <div className="flex items-center gap-3 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <div className="flex-1">
              <span className="font-medium text-red-700 dark:text-red-400">
                {stats.atRisk} goal{stats.atRisk > 1 ? 's' : ''} at risk
              </span>
              <span className="text-red-600 dark:text-red-400 ml-2">
                - Review and take action to get back on track
              </span>
            </div>
            <Button size="sm" variant="outline" className="border-red-300 text-red-700" onClick={() => setActiveTab('at-risk')}>
              View At-Risk Goals
            </Button>
          </div>
        </motion.div>
      )}

      {/* Summary Stats */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.total}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Total Goals</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.inProgress}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">In Progress</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className={cn(stats.atRisk > 0 && 'border-red-200 dark:border-red-800')}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/30">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.atRisk}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">At Risk</div>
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
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.achieved}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Achieved</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
                <BarChart3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.avgProgress}%</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Avg Progress</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={itemVariants} className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4">
          {[
            { id: 'all', label: 'All Goals' },
            { id: 'at-risk', label: 'At Risk', count: stats.atRisk },
            { id: 'achieved', label: 'Achieved', count: stats.achieved },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                'px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2',
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
              )}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={cn(
                  'rounded-full px-2 py-0.5 text-xs',
                  tab.id === 'at-risk' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <Input
            type="text"
            placeholder="Search goals..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="h-4 w-4" />}
            className="max-w-sm"
          />
        </div>
        
        {/* Team Filter */}
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Users className="mr-2 h-4 w-4" />
              Team: {teamFilter === 'ALL' ? 'All' : teams.find(t => t.id === teamFilter)?.name || 'All'}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTeamFilter('ALL')}
          >
            All Teams
          </button>
          {teams.map((team) => (
            <button
              key={team.id}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setTeamFilter(team.id)}
            >
              {team.name}
            </button>
          ))}
        </Dropdown>

        {/* Metric Filter */}
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Metric: {metricFilter === 'ALL' ? 'All' : getMetricTypeLabel(metricFilter)}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setMetricFilter('ALL')}
          >
            All Metrics
          </button>
          {(['DQS', 'COVERAGE', 'COMMIT_COUNT', 'REVIEW_COUNT', 'BUG_COUNT'] as MetricType[]).map((type) => (
            <button
              key={type}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setMetricFilter(type)}
            >
              {getMetricTypeLabel(type)}
            </button>
          ))}
        </Dropdown>

        {/* Sort */}
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <ArrowUpDown className="mr-2 h-4 w-4" />
              Sort
            </Button>
          }
        >
          <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('endDate-asc')}>
            End Date (Nearest)
          </button>
          <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('endDate-desc')}>
            End Date (Furthest)
          </button>
          <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('progress-desc')}>
            Progress (High to Low)
          </button>
          <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('progress-asc')}>
            Progress (Low to High)
          </button>
          <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('status')}>
            Status (At Risk First)
          </button>
          <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('createdAt-desc')}>
            Newest First
          </button>
        </Dropdown>

        {/* Export */}
        <Button variant="outline" size="sm" onClick={handleExportCSV}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </motion.div>

      {/* Goals Grid */}
      <motion.div variants={itemVariants}>
        {filteredGoals.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Target className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">No goals found</h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery || teamFilter !== 'ALL' || metricFilter !== 'ALL'
                  ? 'Try adjusting your filters'
                  : 'Create your first goal to get started'}
              </p>
              {!searchQuery && teamFilter === 'ALL' && metricFilter === 'ALL' && (
                <Button className="mt-4" onClick={() => setIsCreateModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Goal
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredGoals.map((goal) => (
              <GoalCard 
                key={goal.id} 
                goal={goal} 
                onViewDetails={handleViewDetails}
                onDuplicate={handleDuplicateGoal}
                onDelete={handleDeleteGoal}
                onUpdateKeyResult={handleUpdateKeyResult}
                onDeleteKeyResult={handleDeleteKeyResult}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Modals */}
      <GoalDetailModal
        goal={selectedGoal}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onAddKeyResult={handleAddKeyResult}
        onUpdateKeyResult={handleUpdateKeyResult}
        onDeleteKeyResult={handleDeleteKeyResult}
      />
      <CreateGoalModal
        isOpen={isCreateModalOpen}
        onClose={() => { setIsCreateModalOpen(false); setDuplicateGoal(null) }}
        onSubmit={handleCreateGoal}
        templates={templates}
        teams={teams}
        duplicateFrom={duplicateGoal}
      />
      <TemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        templates={templates}
        onCreateTemplate={handleCreateTemplate}
        onDeleteTemplate={handleDeleteTemplate}
      />
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        history={history}
        achievementRate={achievementRate}
        loading={historyLoading}
      />
      <TeamComparisonModal
        isOpen={isTeamComparisonModalOpen}
        onClose={() => setIsTeamComparisonModalOpen(false)}
        data={teamComparison}
        loading={teamComparisonLoading}
      />
    </motion.div>
  )
}
