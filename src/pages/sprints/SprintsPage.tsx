import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Calendar,
  Plus,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  PlayCircle,
  Target,
  Bug,
  GitCommit,
  AlertCircle,
  Loader2,
  Activity,
  Users,
  FileText,
  ArrowRight,
  Heart,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Trash2,
  Download,
  BarChart3,
  LineChart,
  PieChart,
  Lightbulb,
  MessageSquare,
  RefreshCw,
} from 'lucide-react'
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  Area,
  AreaChart,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from 'recharts'
import { Card, CardContent, Input, Button, Dropdown, Modal } from '@/components/ui'
import { ProtectedButton } from '@/rbac/components/ProtectedButton'
import { usePermission, useRole } from '@/rbac/hooks'
import { cn, getScoreColor, getScoreLabel } from '@/lib/utils'
import type { Sprint, SprintStatus, Team } from '@/types'
import { sprintsService, teamsService } from '@/services'
import { useAuthStore } from '@/stores/authStore'
import type {
  VelocityTrend,
  BurndownData,
  SprintHealth,
  SprintContributions,
  SprintGoal,
  SprintRetrospective,
  SprintCarryOver,
  SprintTimeline,
} from '@/services/sprints.service'

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

// Tab type
type TabType = 'overview' | 'velocity' | 'timeline' | 'comparison'

// Extended Sprint type
interface SprintWithMetrics extends Sprint {
  totalCommits: number
  featureCommits: number
  bugfixCommits: number
  bugsIntroduced: number
  bugsFixed: number
  avgDqs: number
  avgCoverage: number
  daysRemaining?: number
  progress: number
}

// Helper functions
function getStatusIcon(status: SprintStatus) {
  switch (status) {
    case 'ACTIVE': return <PlayCircle className="h-4 w-4" />
    case 'COMPLETED': return <CheckCircle2 className="h-4 w-4" />
    case 'PLANNED': return <Clock className="h-4 w-4" />
  }
}

function getStatusColor(status: SprintStatus) {
  switch (status) {
    case 'ACTIVE': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'COMPLETED': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'PLANNED': return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
  }
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899']

// ==================== VELOCITY CHART COMPONENT ====================
function VelocityChart({ data }: { data: VelocityTrend | null }) {
  if (!data) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Velocity Trend</h3>
          <div className="flex items-center gap-4">
            <div className="text-sm">
              <span className="text-slate-500">Avg Velocity:</span>
              <span className="ml-2 font-semibold text-slate-900 dark:text-slate-100">{data.avgVelocity}</span>
            </div>
            <div className={cn('flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium',
              data.velocityTrend === 'increasing' ? 'bg-green-100 text-green-700' :
              data.velocityTrend === 'decreasing' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'
            )}>
              {data.velocityTrend === 'increasing' ? <TrendingUp className="h-3 w-3" /> :
               data.velocityTrend === 'decreasing' ? <TrendingDown className="h-3 w-3" /> : <Activity className="h-3 w-3" />}
              {data.velocityTrend}
            </div>
          </div>
        </div>
        <div 
          role="img"
          aria-label={`Sprint velocity chart showing ${data.sprints.length} sprints with total commits and feature commits over time`}
        >
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data.sprints}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis dataKey="sprintName" tick={{ fontSize: 12 }} className="text-slate-600" />
              <YAxis tick={{ fontSize: 12 }} className="text-slate-600" />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
              <Legend />
              <Area type="monotone" dataKey="totalCommits" name="Total Commits" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
              <Area type="monotone" dataKey="featureCommits" name="Features" stroke="#10B981" fill="#10B981" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
          <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
            <Lightbulb className="h-4 w-4" />
            <span>Predicted next sprint velocity: <strong>{data.predictedNextVelocity}</strong> commits</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ==================== BURNDOWN CHART COMPONENT ====================
function BurndownChart({ data }: { data: BurndownData | null }) {
  if (!data) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Burndown</h3>
          <div className={cn('flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium',
            data.isOnTrack ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
          )}>
            {data.isOnTrack ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
            {data.isOnTrack ? 'On Track' : 'Behind Schedule'}
          </div>
        </div>
        <div className="mb-4 grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
            <div className="text-xs text-slate-500">Total Work</div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100">{data.totalWork}</div>
          </div>
          <div className="rounded-lg bg-green-50 p-3 dark:bg-green-900/20">
            <div className="text-xs text-green-600">Completed</div>
            <div className="text-xl font-bold text-green-700 dark:text-green-400">{data.completedWork}</div>
          </div>
          <div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
            <div className="text-xs text-amber-600">Remaining</div>
            <div className="text-xl font-bold text-amber-700 dark:text-amber-400">{data.remainingWork}</div>
          </div>
        </div>
        <div 
          role="img"
          aria-label={`Sprint burndown chart showing ${data.burndownData.length} days of progress. Total work: ${data.totalWork}, Completed: ${data.completedWork}, Remaining: ${data.remainingWork}. Status: ${data.isOnTrack ? 'On Track' : 'Behind Schedule'}`}
        >
          <ResponsiveContainer width="100%" height={250}>
            <RechartsLineChart data={data.burndownData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
              <Legend />
              <Line type="monotone" dataKey="idealRemaining" name="Ideal" stroke="#94a3b8" strokeDasharray="5 5" dot={false} />
              <Line type="monotone" dataKey="actualRemaining" name="Actual" stroke="#3B82F6" strokeWidth={2} />
            </RechartsLineChart>
          </ResponsiveContainer>
        </div>
        {data.projectedCompletion && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Projected completion: <strong className="text-slate-900 dark:text-slate-100">{formatDate(data.projectedCompletion)}</strong>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ==================== HEALTH INDICATORS COMPONENT ====================
function HealthIndicators({ data }: { data: SprintHealth | null }) {
  if (!data) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>

  const getIndicatorColor = (status: 'good' | 'warning' | 'critical') => {
    switch (status) {
      case 'good': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
      case 'warning': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
      case 'critical': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    }
  }

  const indicatorLabels = {
    bugIntroductionRate: { label: 'Bug Introduction Rate', unit: '%' },
    dqsTrend: { label: 'DQS Score', unit: '' },
    reviewTurnaround: { label: 'Review Turnaround', unit: ' min' },
    codeChurn: { label: 'Code Churn', unit: ' lines/commit' },
    commitFrequency: { label: 'Commit Frequency', unit: '/day' },
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Health</h3>
          <div className={cn('flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium',
            data.overallHealth === 'healthy' ? 'bg-green-100 text-green-700' :
            data.overallHealth === 'at_risk' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
          )}>
            <Heart className="h-4 w-4" />
            {data.healthScore}% - {data.overallHealth.replace('_', ' ')}
          </div>
        </div>
        <div className="space-y-3">
          {Object.entries(data.indicators).map(([key, indicator]) => (
            <div key={key} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                {indicatorLabels[key as keyof typeof indicatorLabels].label}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {indicator.value}{indicatorLabels[key as keyof typeof indicatorLabels].unit}
                </span>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', getIndicatorColor(indicator.status))}>
                  {indicator.status}
                </span>
              </div>
            </div>
          ))}
        </div>
        {data.recommendations.length > 0 && (
          <div className="mt-4 space-y-2">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300">Recommendations</h4>
            {data.recommendations.map((rec, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-blue-50 p-2 text-sm text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                <Lightbulb className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{rec}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


// ==================== DEVELOPER CONTRIBUTIONS COMPONENT ====================
function DeveloperContributions({ data }: { data: SprintContributions | null }) {
  if (!data) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Developer Contributions</h3>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <span>{data.totalCommits} commits</span>
            <span>{data.totalReviews} reviews</span>
          </div>
        </div>
        <div className="space-y-3">
          {data.contributions.map((dev, index) => (
            <div key={dev.developerId} className="flex items-center gap-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-medium">
                {dev.avatarUrl ? (
                  <img src={dev.avatarUrl} alt={dev.developerName} className="h-10 w-10 rounded-full" />
                ) : (
                  dev.developerName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1">
                <div className="font-medium text-slate-900 dark:text-slate-100">{dev.developerName}</div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>{dev.totalCommits} commits</span>
                  <span>{dev.featureCommits} features</span>
                  <span>{dev.bugfixCommits} bugfixes</span>
                  <span>{dev.reviewsGiven} reviews</span>
                </div>
              </div>
              <div className="text-right">
                <div className={cn('text-lg font-bold', getScoreColor(dev.avgDQS))}>{dev.avgDQS || '-'}</div>
                <div className="text-xs text-slate-500">DQS</div>
              </div>
              <div className="text-right text-xs text-slate-500">
                <div className="text-green-600">+{dev.linesAdded}</div>
                <div className="text-red-600">-{dev.linesDeleted}</div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ==================== SPRINT GOALS COMPONENT ====================
function SprintGoals({ 
  goals, 
  sprintId,
  sprint,
  onRefresh 
}: { 
  goals: SprintGoal[]
  sprintId: string
  sprint: SprintWithMetrics
  onRefresh: () => void 
}) {
  const [isAdding, setIsAdding] = useState(false)
  const [newGoal, setNewGoal] = useState({ title: '', metricType: 'COMMITS', targetValue: 0 })
  const user = useAuthStore(state => state.user)
  const isAdminOrOwner = useRole('ADMIN')
  
  // Check if user can edit this sprint (ADMIN/OWNER can edit all, TEAM_LEAD can edit own team's sprints)
  const canEdit = isAdminOrOwner || (user?.role === 'TEAM_LEAD' && sprint.team.leadId === user?.id)

  const handleAddGoal = async () => {
    if (!newGoal.title || newGoal.targetValue <= 0) return
    try {
      await sprintsService.createGoal(sprintId, newGoal)
      setNewGoal({ title: '', metricType: 'COMMITS', targetValue: 0 })
      setIsAdding(false)
      onRefresh()
    } catch (err) {
      console.error('Failed to create goal:', err)
    }
  }

  const handleDeleteGoal = async (goalId: string) => {
    try {
      await sprintsService.deleteGoal(goalId)
      onRefresh()
    } catch (err) {
      console.error('Failed to delete goal:', err)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACHIEVED': return 'bg-green-100 text-green-700'
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700'
      case 'FAILED': return 'bg-red-100 text-red-700'
      default: return 'bg-slate-100 text-slate-700'
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Goals</h3>
          {canEdit && (
            <Button size="sm" variant="outline" onClick={() => setIsAdding(true)}>
              <Plus className="mr-1 h-4 w-4" /> Add Goal
            </Button>
          )}
        </div>
        
        {isAdding && (
          <div className="mb-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
            <div className="space-y-3">
              <Input
                placeholder="Goal title"
                value={newGoal.title}
                onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
              />
              <div className="flex gap-3">
                <select
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  value={newGoal.metricType}
                  onChange={(e) => setNewGoal({ ...newGoal, metricType: e.target.value })}
                >
                  <option value="COMMITS">Total Commits</option>
                  <option value="FEATURE_COMMITS">Feature Commits</option>
                  <option value="BUGS_FIXED">Bugs Fixed</option>
                  <option value="DQS">Average DQS</option>
                  <option value="COVERAGE">Coverage %</option>
                </select>
                <Input
                  type="number"
                  placeholder="Target"
                  className="w-24"
                  value={newGoal.targetValue || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, targetValue: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => setIsAdding(false)}>Cancel</Button>
                <Button size="sm" onClick={handleAddGoal}>Save</Button>
              </div>
            </div>
          </div>
        )}

        {goals.length === 0 ? (
          <div className="py-8 text-center text-slate-500">
            <Target className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-2">No goals set for this sprint</p>
          </div>
        ) : (
          <div className="space-y-3">
            {goals.map((goal) => (
              <div key={goal.id} className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">{goal.title}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      {goal.metricType} • Target: {goal.targetValue}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', getStatusColor(goal.status))}>
                      {goal.status.replace('_', ' ')}
                    </span>
                    {canEdit && (
                      <button onClick={() => handleDeleteGoal(goal.id)} className="text-slate-400 hover:text-red-500">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{goal.currentValue} / {goal.targetValue}</span>
                    <span>{goal.progress}%</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={cn('h-full rounded-full transition-all',
                        goal.progress >= 100 ? 'bg-green-500' : goal.progress >= 50 ? 'bg-blue-500' : 'bg-amber-500'
                      )}
                      style={{ width: `${Math.min(goal.progress, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ==================== RETROSPECTIVE COMPONENT ====================
function RetrospectiveSection({ 
  retrospective, 
  sprintId,
  sprint,
  onRefresh 
}: { 
  retrospective: SprintRetrospective | null
  sprintId: string
  sprint: SprintWithMetrics
  onRefresh: () => void 
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    wentWell: retrospective?.wentWell || [],
    needsImprovement: retrospective?.needsImprovement || [],
    actionItems: retrospective?.actionItems || [],
    notes: retrospective?.notes || '',
  })
  const [newItem, setNewItem] = useState({ wentWell: '', needsImprovement: '', actionItems: '' })
  const user = useAuthStore(state => state.user)
  const isAdminOrOwner = useRole('ADMIN')
  
  // Check if user can edit this sprint (ADMIN/OWNER can edit all, TEAM_LEAD can edit own team's sprints)
  const canEdit = isAdminOrOwner || (user?.role === 'TEAM_LEAD' && sprint.team.leadId === user?.id)

  useEffect(() => {
    if (retrospective) {
      setFormData({
        wentWell: retrospective.wentWell || [],
        needsImprovement: retrospective.needsImprovement || [],
        actionItems: retrospective.actionItems || [],
        notes: retrospective.notes || '',
      })
    }
  }, [retrospective])

  const handleSave = async () => {
    try {
      await sprintsService.upsertRetrospective(sprintId, formData)
      setIsEditing(false)
      onRefresh()
    } catch (err) {
      console.error('Failed to save retrospective:', err)
    }
  }

  const addItem = (field: 'wentWell' | 'needsImprovement' | 'actionItems') => {
    if (!newItem[field]) return
    setFormData({ ...formData, [field]: [...formData[field], newItem[field]] })
    setNewItem({ ...newItem, [field]: '' })
  }

  const removeItem = (field: 'wentWell' | 'needsImprovement' | 'actionItems', index: number) => {
    setFormData({ ...formData, [field]: formData[field].filter((_, i) => i !== index) })
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Retrospective</h3>
          {canEdit && (
            <Button size="sm" variant="outline" onClick={() => setIsEditing(!isEditing)}>
              {isEditing ? 'Cancel' : 'Edit'}
            </Button>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-4">
            {/* Went Well */}
            <div>
              <label className="mb-2 block text-sm font-medium text-green-700">What went well?</label>
              <div className="space-y-2">
                {formData.wentWell.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 rounded bg-green-50 p-2 text-sm dark:bg-green-900/20">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="flex-1">{item}</span>
                    <button onClick={() => removeItem('wentWell', i)} className="text-slate-400 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input
                    placeholder="Add item..."
                    value={newItem.wentWell}
                    onChange={(e) => setNewItem({ ...newItem, wentWell: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && addItem('wentWell')}
                  />
                  <Button size="sm" onClick={() => addItem('wentWell')}>Add</Button>
                </div>
              </div>
            </div>

            {/* Needs Improvement */}
            <div>
              <label className="mb-2 block text-sm font-medium text-amber-700">What needs improvement?</label>
              <div className="space-y-2">
                {formData.needsImprovement.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 rounded bg-amber-50 p-2 text-sm dark:bg-amber-900/20">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <span className="flex-1">{item}</span>
                    <button onClick={() => removeItem('needsImprovement', i)} className="text-slate-400 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input
                    placeholder="Add item..."
                    value={newItem.needsImprovement}
                    onChange={(e) => setNewItem({ ...newItem, needsImprovement: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && addItem('needsImprovement')}
                  />
                  <Button size="sm" onClick={() => addItem('needsImprovement')}>Add</Button>
                </div>
              </div>
            </div>

            {/* Action Items */}
            <div>
              <label className="mb-2 block text-sm font-medium text-blue-700">Action Items</label>
              <div className="space-y-2">
                {formData.actionItems.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 rounded bg-blue-50 p-2 text-sm dark:bg-blue-900/20">
                    <Target className="h-4 w-4 text-blue-600" />
                    <span className="flex-1">{item}</span>
                    <button onClick={() => removeItem('actionItems', i)} className="text-slate-400 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input
                    placeholder="Add action item..."
                    value={newItem.actionItems}
                    onChange={(e) => setNewItem({ ...newItem, actionItems: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && addItem('actionItems')}
                  />
                  <Button size="sm" onClick={() => addItem('actionItems')}>Add</Button>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Additional Notes</label>
              <textarea
                className="w-full rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Any additional notes..."
              />
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSave}>Save Retrospective</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {!retrospective ? (
              <div className="py-8 text-center text-slate-500">
                <MessageSquare className="mx-auto h-12 w-12 text-slate-300" />
                <p className="mt-2">No retrospective notes yet</p>
                {canEdit && (
                  <Button size="sm" className="mt-4" onClick={() => setIsEditing(true)}>Add Retrospective</Button>
                )}
              </div>
            ) : (
              <>
                {retrospective.wentWell.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-green-700">What went well</h4>
                    <div className="space-y-1">
                      {retrospective.wentWell.map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {retrospective.needsImprovement.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-amber-700">Needs improvement</h4>
                    <div className="space-y-1">
                      {retrospective.needsImprovement.map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {retrospective.actionItems.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-blue-700">Action items</h4>
                    <div className="space-y-1">
                      {retrospective.actionItems.map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <Target className="h-4 w-4 text-blue-500" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {retrospective.notes && (
                  <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {retrospective.notes}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


// ==================== CARRY-OVER COMPONENT ====================
function CarryOverSection({ 
  carryOvers, 
  sprintId, 
  sprints,
  sprint,
  onRefresh 
}: { 
  carryOvers: { carriedOut: SprintCarryOver[]; carriedIn: SprintCarryOver[] } | null
  sprintId: string
  sprints: SprintWithMetrics[]
  sprint: SprintWithMetrics
  onRefresh: () => void 
}) {
  const [isAdding, setIsAdding] = useState(false)
  const [newCarryOver, setNewCarryOver] = useState({ toSprintId: '', description: '', reason: '' })
  const user = useAuthStore(state => state.user)
  const isAdminOrOwner = useRole('ADMIN')
  
  // Check if user can edit this sprint (ADMIN/OWNER can edit all, TEAM_LEAD can edit own team's sprints)
  const canEdit = isAdminOrOwner || (user?.role === 'TEAM_LEAD' && sprint.team.leadId === user?.id)

  const handleAdd = async () => {
    if (!newCarryOver.toSprintId || !newCarryOver.description) return
    try {
      await sprintsService.createCarryOver(sprintId, newCarryOver)
      setNewCarryOver({ toSprintId: '', description: '', reason: '' })
      setIsAdding(false)
      onRefresh()
    } catch (err) {
      console.error('Failed to create carry-over:', err)
    }
  }

  const handleDelete = async (carryOverId: string) => {
    try {
      await sprintsService.deleteCarryOver(carryOverId)
      onRefresh()
    } catch (err) {
      console.error('Failed to delete carry-over:', err)
    }
  }

  const futureSprints = sprints.filter(s => s.id !== sprintId && new Date(s.startDate) > new Date())

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Carry-Over Tracking</h3>
          {canEdit && (
            <Button size="sm" variant="outline" onClick={() => setIsAdding(true)}>
              <Plus className="mr-1 h-4 w-4" /> Add Carry-Over
            </Button>
          )}
        </div>

        {isAdding && (
          <div className="mb-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
            <div className="space-y-3">
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={newCarryOver.toSprintId}
                onChange={(e) => setNewCarryOver({ ...newCarryOver, toSprintId: e.target.value })}
              >
                <option value="">Select target sprint...</option>
                {futureSprints.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <Input
                placeholder="What is being carried over?"
                value={newCarryOver.description}
                onChange={(e) => setNewCarryOver({ ...newCarryOver, description: e.target.value })}
              />
              <Input
                placeholder="Reason (optional)"
                value={newCarryOver.reason}
                onChange={(e) => setNewCarryOver({ ...newCarryOver, reason: e.target.value })}
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => setIsAdding(false)}>Cancel</Button>
                <Button size="sm" onClick={handleAdd}>Save</Button>
              </div>
            </div>
          </div>
        )}

        {!carryOvers || (carryOvers.carriedIn.length === 0 && carryOvers.carriedOut.length === 0) ? (
          <div className="py-8 text-center text-slate-500">
            <RefreshCw className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-2">No carry-over items</p>
          </div>
        ) : (
          <div className="space-y-4">
            {carryOvers.carriedIn.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-amber-700">Carried In (from previous sprints)</h4>
                <div className="space-y-2">
                  {carryOvers.carriedIn.map((item) => (
                    <div key={item.id} className="flex items-start gap-3 rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
                      <ArrowRight className="mt-0.5 h-4 w-4 text-amber-600" />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.description}</div>
                        <div className="text-xs text-slate-500">From: {item.fromSprintName}</div>
                        {item.reason && <div className="mt-1 text-xs text-slate-500">Reason: {item.reason}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {carryOvers.carriedOut.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-blue-700">Carried Out (to future sprints)</h4>
                <div className="space-y-2">
                  {carryOvers.carriedOut.map((item) => (
                    <div key={item.id} className="flex items-start gap-3 rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
                      <ArrowRight className="mt-0.5 h-4 w-4 text-blue-600" />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.description}</div>
                        <div className="text-xs text-slate-500">To: {item.toSprintName}</div>
                        {item.reason && <div className="mt-1 text-xs text-slate-500">Reason: {item.reason}</div>}
                      </div>
                      {canEdit && (
                        <button onClick={() => handleDelete(item.id)} className="text-slate-400 hover:text-red-500">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ==================== TIMELINE/GANTT VIEW COMPONENT ====================
function TimelineView({ data }: { data: SprintTimeline | null }) {
  if (!data) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>

  const startDate = new Date(data.dateRange.start)
  const endDate = new Date(data.dateRange.end)
  const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))

  const getSprintPosition = (sprint: typeof data.sprints[0]) => {
    const sprintStart = new Date(sprint.startDate)
    const sprintEnd = new Date(sprint.endDate)
    const left = Math.max(0, (sprintStart.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24) / totalDays * 100)
    const width = Math.min(100 - left, (sprintEnd.getTime() - sprintStart.getTime()) / (1000 * 60 * 60 * 24) / totalDays * 100)
    return { left: `${left}%`, width: `${width}%` }
  }

  const getTeamColor = (teamId: string) => {
    const team = data.teams.find(t => t.id === teamId)
    return team?.color || '#3B82F6'
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Timeline</h3>
        
        {/* Team Legend */}
        <div className="mb-4 flex flex-wrap gap-3">
          {data.teams.map(team => (
            <div key={team.id} className="flex items-center gap-2 text-sm">
              <div className="h-3 w-3 rounded" style={{ backgroundColor: team.color }} />
              <span className="text-slate-600 dark:text-slate-400">{team.name}</span>
            </div>
          ))}
        </div>

        {/* Timeline */}
        <div className="relative">
          {/* Month markers */}
          <div className="mb-2 flex justify-between text-xs text-slate-500">
            <span>{formatDate(data.dateRange.start)}</span>
            <span>{formatDate(data.dateRange.end)}</span>
          </div>

          {/* Today marker */}
          <div className="relative h-2 rounded bg-slate-100 dark:bg-slate-800">
            <div 
              className="absolute top-0 h-full w-0.5 bg-red-500"
              style={{ 
                left: `${Math.min(100, Math.max(0, (Date.now() - startDate.getTime()) / (endDate.getTime() - startDate.getTime()) * 100))}%` 
              }}
            />
          </div>

          {/* Sprint bars */}
          <div className="mt-4 space-y-2">
            {data.sprints.map(sprint => {
              const pos = getSprintPosition(sprint)
              return (
                <div key={sprint.id} className="relative h-10">
                  <div
                    className="absolute flex h-full items-center rounded-lg px-2 text-xs font-medium text-white shadow-sm"
                    style={{ 
                      left: pos.left, 
                      width: pos.width, 
                      backgroundColor: getTeamColor(sprint.teamId),
                      minWidth: '80px'
                    }}
                  >
                    <span className="truncate">{sprint.name}</span>
                    {sprint.status === 'active' && (
                      <span className="ml-auto flex h-2 w-2">
                        <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-white opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ==================== SPRINT COMPARISON COMPONENT ====================
function SprintComparison({ sprints }: { sprints: SprintWithMetrics[] }) {
  const [selectedSprints, setSelectedSprints] = useState<string[]>([])
  const [comparisonData, setComparisonData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const handleCompare = async () => {
    if (selectedSprints.length < 2) return
    setLoading(true)
    try {
      const data = await sprintsService.compare(selectedSprints)
      setComparisonData(data)
    } catch (err) {
      console.error('Failed to compare sprints:', err)
    } finally {
      setLoading(false)
    }
  }

  const toggleSprint = (sprintId: string) => {
    if (selectedSprints.includes(sprintId)) {
      setSelectedSprints(selectedSprints.filter(id => id !== sprintId))
    } else if (selectedSprints.length < 5) {
      setSelectedSprints([...selectedSprints, sprintId])
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Comparison</h3>
        
        {/* Sprint Selection */}
        <div className="mb-4">
          <p className="mb-2 text-sm text-slate-500">Select 2-5 sprints to compare</p>
          <div className="flex flex-wrap gap-2">
            {sprints.slice(0, 10).map(sprint => (
              <button
                key={sprint.id}
                onClick={() => toggleSprint(sprint.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-sm transition-colors',
                  selectedSprints.includes(sprint.id)
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                )}
              >
                {sprint.name}
              </button>
            ))}
          </div>
          <Button 
            className="mt-3" 
            size="sm" 
            onClick={handleCompare}
            disabled={selectedSprints.length < 2 || loading}
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BarChart3 className="mr-2 h-4 w-4" />}
            Compare
          </Button>
        </div>

        {/* Comparison Results */}
        {comparisonData && (
          <div className="space-y-4">
            <div 
              role="img"
              aria-label={`Sprint comparison bar chart showing ${comparisonData.sprints.length} sprints with total commits, features, and bugfixes`}
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparisonData.sprints}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="sprintName" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="totalCommits" name="Total Commits" fill="#3B82F6" />
                  <Bar dataKey="featureCommits" name="Features" fill="#10B981" />
                  <Bar dataKey="bugfixCommits" name="Bugfixes" fill="#F59E0B" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {comparisonData.changes && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {Object.entries(comparisonData.changes).map(([key, change]: [string, any]) => (
                  <div key={key} className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <div className="text-xs text-slate-500">{key.replace(/([A-Z])/g, ' $1').trim()}</div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-slate-900 dark:text-slate-100">{change.current}</span>
                      <span className={cn('flex items-center text-xs',
                        change.isPositive ? 'text-green-600' : 'text-red-600'
                      )}>
                        {change.direction === 'up' ? <TrendingUp className="h-3 w-3" /> : 
                         change.direction === 'down' ? <TrendingDown className="h-3 w-3" /> : null}
                        {change.changePercent}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


// ==================== ACTIVE SPRINT CARD ====================
function ActiveSprintCard({ sprint, onSelect }: { sprint: SprintWithMetrics; onSelect: () => void }) {
  return (
    <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-800 dark:from-green-950/30 dark:to-emerald-950/30">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg">
              <PlayCircle className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{sprint.name}</h2>
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', getStatusColor(sprint.status))}>
                  {getStatusIcon(sprint.status)} Active
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {sprint.team.name} • {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onSelect}>View Details</Button>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700 dark:text-slate-300">Sprint Progress</span>
            <span className="text-slate-600 dark:text-slate-400">{sprint.daysRemaining} days remaining</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${sprint.progress}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-green-500 to-emerald-500"
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          <div className="rounded-lg bg-white/60 p-3 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <GitCommit className="h-4 w-4" /><span className="text-xs">Commits</span>
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{sprint.totalCommits}</div>
          </div>
          <div className="rounded-lg bg-white/60 p-3 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <Target className="h-4 w-4" /><span className="text-xs">Features</span>
            </div>
            <div className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">{sprint.featureCommits}</div>
          </div>
          <div className="rounded-lg bg-white/60 p-3 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <Bug className="h-4 w-4" /><span className="text-xs">Bugfixes</span>
            </div>
            <div className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">{sprint.bugfixCommits}</div>
          </div>
          <div className="rounded-lg bg-white/60 p-3 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <AlertCircle className="h-4 w-4" /><span className="text-xs">Bugs Introduced</span>
            </div>
            <div className="mt-1 text-2xl font-bold text-red-600 dark:text-red-400">{sprint.bugsIntroduced}</div>
          </div>
          <div className="rounded-lg bg-white/60 p-3 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <CheckCircle2 className="h-4 w-4" /><span className="text-xs">Bugs Fixed</span>
            </div>
            <div className="mt-1 text-2xl font-bold text-green-600 dark:text-green-400">{sprint.bugsFixed}</div>
          </div>
          <div className="rounded-lg bg-white/60 p-3 dark:bg-slate-800/60">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <TrendingUp className="h-4 w-4" /><span className="text-xs">Avg DQS</span>
            </div>
            <div className={cn('mt-1 text-2xl font-bold', getScoreColor(sprint.avgDqs))}>{sprint.avgDqs}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ==================== SPRINT CARD ====================
function SprintCard({ sprint, onSelect }: { sprint: SprintWithMetrics; onSelect: () => void }) {
  const isActive = sprint.status === 'ACTIVE'
  const isCompleted = sprint.status === 'COMPLETED'

  return (
    <Card hover className="h-full cursor-pointer" onClick={onSelect}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              'flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-lg',
              isActive ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
              isCompleted ? 'bg-gradient-to-br from-blue-500 to-indigo-600' :
              'bg-gradient-to-br from-slate-400 to-slate-500'
            )}>
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">{sprint.name}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{sprint.team.name}</p>
            </div>
          </div>
          <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', getStatusColor(sprint.status))}>
            {getStatusIcon(sprint.status)} {sprint.status}
          </span>
        </div>

        <div className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}
        </div>

        {(isActive || isCompleted) && (
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className={cn('h-full rounded-full transition-all', isActive ? 'bg-green-500' : 'bg-blue-500')} style={{ width: `${sprint.progress}%` }} />
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">{sprint.totalCommits}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Commits</div>
          </div>
          <div className="text-center">
            <div className={cn('text-2xl font-bold', sprint.avgDqs > 0 ? getScoreColor(sprint.avgDqs) : 'text-slate-400')}>
              {sprint.avgDqs > 0 ? sprint.avgDqs : '-'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Avg DQS</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
              {sprint.avgCoverage > 0 ? `${sprint.avgCoverage}%` : '-'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Coverage</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ==================== CREATE SPRINT MODAL ====================
function CreateSprintModal({ isOpen, onClose, onSubmit, teams }: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: { name: string; teamId: string; startDate: string; endDate: string }) => void
  teams: Team[]
}) {
  const today = new Date().toISOString().split('T')[0]
  const [formData, setFormData] = useState({ name: '', teamId: '', startDate: today, endDate: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}
    if (!formData.name.trim()) newErrors.name = 'Sprint name is required'
    if (!formData.teamId) newErrors.teamId = 'Please select a team'
    if (!formData.startDate) newErrors.startDate = 'Start date is required'
    if (!formData.endDate) newErrors.endDate = 'End date is required'
    if (formData.startDate && formData.endDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
      newErrors.endDate = 'End date must be after start date'
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    onSubmit(formData)
    setFormData({ name: '', teamId: '', startDate: today, endDate: '' })
    setErrors({})
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Sprint" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="sprint-name" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Sprint Name *</label>
          <Input 
            id="sprint-name"
            type="text" 
            placeholder="e.g., Sprint 25" 
            value={formData.name} 
            onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
            error={errors.name} 
          />
        </div>
        <div>
          <label htmlFor="sprint-team" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Team *</label>
          <select
            id="sprint-team"
            className={cn('flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm', errors.teamId ? 'border-red-500' : 'border-slate-200', 'dark:border-slate-700 dark:bg-slate-900')}
            value={formData.teamId}
            onChange={(e) => setFormData({ ...formData, teamId: e.target.value })}
            aria-invalid={errors.teamId ? 'true' : 'false'}
            aria-describedby={errors.teamId ? 'sprint-team-error' : undefined}
          >
            <option value="">Select a team</option>
            {teams.map((team) => (<option key={team.id} value={team.id}>{team.name}</option>))}
          </select>
          {errors.teamId && <p id="sprint-team-error" className="mt-1 text-xs text-red-500" role="alert">{errors.teamId}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="sprint-start-date" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Start Date *</label>
            <Input 
              id="sprint-start-date"
              type="date" 
              value={formData.startDate} 
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} 
              error={errors.startDate} 
            />
          </div>
          <div>
            <label htmlFor="sprint-end-date" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">End Date *</label>
            <Input 
              id="sprint-end-date"
              type="date" 
              value={formData.endDate} 
              min={formData.startDate} 
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} 
              error={errors.endDate} 
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit"><Plus className="mr-2 h-4 w-4" />Create Sprint</Button>
        </div>
      </form>
    </Modal>
  )
}


// ==================== SPRINT DETAIL PANEL ====================
function SprintDetailPanel({ 
  sprint, 
  sprints,
  onClose 
}: { 
  sprint: SprintWithMetrics
  sprints: SprintWithMetrics[]
  onClose: () => void 
}) {
  const [activeTab, setActiveTab] = useState<'overview' | 'goals' | 'retro' | 'carryover'>('overview')
  const [burndown, setBurndown] = useState<BurndownData | null>(null)
  const [health, setHealth] = useState<SprintHealth | null>(null)
  const [contributions, setContributions] = useState<SprintContributions | null>(null)
  const [goals, setGoals] = useState<SprintGoal[]>([])
  const [retrospective, setRetrospective] = useState<SprintRetrospective | null>(null)
  const [carryOvers, setCarryOvers] = useState<{ carriedOut: SprintCarryOver[]; carriedIn: SprintCarryOver[] } | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [burndownData, healthData, contribData, goalsData, retroData, carryData] = await Promise.all([
        sprintsService.getBurndown(sprint.id).catch(() => null),
        sprintsService.getHealth(sprint.id).catch(() => null),
        sprintsService.getContributions(sprint.id).catch(() => null),
        sprintsService.getGoals(sprint.id).catch(() => []),
        sprintsService.getRetrospective(sprint.id).catch(() => null),
        sprintsService.getCarryOvers(sprint.id).catch(() => null),
      ])
      setBurndown(burndownData)
      setHealth(healthData)
      setContributions(contribData)
      setGoals(goalsData)
      setRetrospective(retroData)
      setCarryOvers(carryData)
    } catch (err) {
      console.error('Failed to fetch sprint details:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [sprint.id])

  const handleExportPdf = async () => {
    try {
      const blob = await sprintsService.exportPdf(sprint.id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${sprint.name}-report.pdf`
      a.click()
    } catch (err) {
      console.error('Failed to export PDF:', err)
    }
  }

  const handleExportCsv = async () => {
    try {
      const blob = await sprintsService.exportCsv(sprint.id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${sprint.name}-report.csv`
      a.click()
    } catch (err) {
      console.error('Failed to export CSV:', err)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="absolute right-0 top-0 h-full w-full max-w-4xl overflow-y-auto bg-white shadow-xl dark:bg-slate-900"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{sprint.name}</h2>
              <p className="text-sm text-slate-500">{sprint.team.name} • {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Dropdown
                trigger={
                  <Button variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" /> Export
                  </Button>
                }
              >
                <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={handleExportPdf}>
                  Export as PDF
                </button>
                <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={handleExportCsv}>
                  Export as CSV
                </button>
              </Dropdown>
              <Button variant="outline" size="sm" onClick={onClose}>Close</Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-4 flex gap-2">
            {[
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'goals', label: 'Goals', icon: Target },
              { id: 'retro', label: 'Retrospective', icon: MessageSquare },
              { id: 'carryover', label: 'Carry-Over', icon: RefreshCw },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                  activeTab === tab.id
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <BurndownChart data={burndown} />
                    <HealthIndicators data={health} />
                  </div>
                  <DeveloperContributions data={contributions} />
                </div>
              )}
              {activeTab === 'goals' && (
                <SprintGoals goals={goals} sprintId={sprint.id} sprint={sprint} onRefresh={fetchData} />
              )}
              {activeTab === 'retro' && (
                <RetrospectiveSection retrospective={retrospective} sprintId={sprint.id} sprint={sprint} onRefresh={fetchData} />
              )}
              {activeTab === 'carryover' && (
                <CarryOverSection carryOvers={carryOvers} sprintId={sprint.id} sprints={sprints} sprint={sprint} onRefresh={fetchData} />
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}

// ==================== MAIN SPRINTS PAGE ====================
export function SprintsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<SprintStatus | 'ALL'>('ALL')
  const [teamFilter, setTeamFilter] = useState<string>('ALL')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedSprint, setSelectedSprint] = useState<SprintWithMetrics | null>(null)
  const [sprints, setSprints] = useState<SprintWithMetrics[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [velocityData, setVelocityData] = useState<VelocityTrend | null>(null)
  const [timelineData, setTimelineData] = useState<SprintTimeline | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      setLoading(true)
      const [sprintsData, teamsData] = await Promise.all([
        sprintsService.getAll(),
        teamsService.getAll(),
      ])
      const sprintsArr = Array.isArray(sprintsData) ? sprintsData : (sprintsData.data || [])
      const teamsArr = Array.isArray(teamsData) ? teamsData : (teamsData.data || [])
      
      const now = new Date()
      const processedSprints = sprintsArr.map((s: any) => {
        const startDate = new Date(s.startDate)
        const endDate = new Date(s.endDate)
        const isActive = startDate <= now && endDate >= now
        const isCompleted = endDate < now
        const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
        const elapsedDays = Math.ceil((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
        const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
        const progress = isCompleted ? 100 : isActive ? Math.min(100, Math.round((elapsedDays / totalDays) * 100)) : 0
        const report = s.reports?.[0]
        
        return {
          ...s,
          totalCommits: report?.totalCommits || 0,
          featureCommits: report?.featureCommits || 0,
          bugfixCommits: report?.bugfixCommits || 0,
          bugsIntroduced: report?.bugsIntroduced || 0,
          bugsFixed: report?.bugsFixed || 0,
          avgDqs: report?.avgDQS || 0,
          avgCoverage: report?.coveragePct || 0,
          daysRemaining,
          progress,
          status: isActive ? 'ACTIVE' : isCompleted ? 'COMPLETED' : 'PLANNED',
        }
      })
      
      setSprints(processedSprints)
      setTeams(teamsArr)
    } catch (err) {
      console.error('Failed to fetch sprints:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchAnalytics = async () => {
    try {
      const [velocity, timeline] = await Promise.all([
        sprintsService.getVelocityTrend(teamFilter !== 'ALL' ? teamFilter : undefined).catch(() => null),
        sprintsService.getTimeline().catch(() => null),
      ])
      setVelocityData(velocity)
      setTimelineData(timeline)
    } catch (err) {
      console.error('Failed to fetch analytics:', err)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (activeTab === 'velocity' || activeTab === 'timeline') {
      fetchAnalytics()
    }
  }, [activeTab, teamFilter])

  const activeSprint = useMemo(() => sprints.find(s => s.status === 'ACTIVE'), [sprints])

  const filteredSprints = useMemo(() => {
    return sprints
      .filter((sprint) => {
        if (sprint.status === 'ACTIVE') return false
        const matchesSearch = sprint.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          sprint.team.name.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesStatus = statusFilter === 'ALL' || sprint.status === statusFilter
        const matchesTeam = teamFilter === 'ALL' || sprint.teamId === teamFilter
        return matchesSearch && matchesStatus && matchesTeam
      })
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
  }, [sprints, searchQuery, statusFilter, teamFilter])

  const handleCreateSprint = async (data: { name: string; teamId: string; startDate: string; endDate: string }) => {
    try {
      await sprintsService.create(data)
      fetchData()
    } catch (err) {
      console.error('Failed to create sprint:', err)
    }
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    )
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Sprints</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">Plan and track your team's sprint progress</p>
        </div>
        <ProtectedButton permission="sprint:create" onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Create Sprint
        </ProtectedButton>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={itemVariants} className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
        {[
          { id: 'overview', label: 'Overview', icon: Calendar },
          { id: 'velocity', label: 'Velocity', icon: LineChart },
          { id: 'timeline', label: 'Timeline', icon: BarChart3 },
          { id: 'comparison', label: 'Compare', icon: PieChart },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={cn(
              'flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
              activeTab === tab.id
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </motion.div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <>
          {/* Active Sprint */}
          {activeSprint && (
            <motion.div variants={itemVariants}>
              <ActiveSprintCard sprint={activeSprint} onSelect={() => setSelectedSprint(activeSprint)} />
            </motion.div>
          )}

          {/* Filters */}
          <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Search sprints..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="h-4 w-4" />}
                className="max-w-sm"
              />
            </div>
            <Dropdown trigger={<Button variant="outline" size="sm"><Filter className="mr-2 h-4 w-4" />Status: {statusFilter === 'ALL' ? 'All' : statusFilter}</Button>}>
              <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setStatusFilter('ALL')}>All</button>
              <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setStatusFilter('PLANNED')}>Planned</button>
              <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setStatusFilter('COMPLETED')}>Completed</button>
            </Dropdown>
            <Dropdown trigger={<Button variant="outline" size="sm"><Filter className="mr-2 h-4 w-4" />Team: {teamFilter === 'ALL' ? 'All' : teams.find(t => t.id === teamFilter)?.name}</Button>}>
              <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setTeamFilter('ALL')}>All Teams</button>
              {teams.map((team) => (
                <button key={team.id} className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setTeamFilter(team.id)}>{team.name}</button>
              ))}
            </Dropdown>
          </motion.div>

          {/* Sprint Grid */}
          <motion.div variants={itemVariants}>
            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {statusFilter === 'ALL' ? 'All Sprints' : `${statusFilter} Sprints`}
            </h2>
            {filteredSprints.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Calendar className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">No sprints found</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {searchQuery || statusFilter !== 'ALL' || teamFilter !== 'ALL' ? 'Try adjusting your filters' : 'Create your first sprint to get started'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSprints.map((sprint) => (
                  <SprintCard key={sprint.id} sprint={sprint} onSelect={() => setSelectedSprint(sprint)} />
                ))}
              </div>
            )}
          </motion.div>
        </>
      )}

      {activeTab === 'velocity' && (
        <motion.div variants={itemVariants}>
          <VelocityChart data={velocityData} />
        </motion.div>
      )}

      {activeTab === 'timeline' && (
        <motion.div variants={itemVariants}>
          <TimelineView data={timelineData} />
        </motion.div>
      )}

      {activeTab === 'comparison' && (
        <motion.div variants={itemVariants}>
          <SprintComparison sprints={sprints} />
        </motion.div>
      )}

      {/* Create Sprint Modal */}
      <CreateSprintModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateSprint}
        teams={teams}
      />

      {/* Sprint Detail Panel */}
      {selectedSprint && (
        <SprintDetailPanel
          sprint={selectedSprint}
          sprints={sprints}
          onClose={() => setSelectedSprint(null)}
        />
      )}
    </motion.div>
  )
}
