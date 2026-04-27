import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import {
  ArrowLeft,
  Calendar,
  Clock,
  GitCommit,
  Bug,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Users,
  Target,
  FileCode,
  Download,
  RefreshCw,
  PlayCircle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react'
import { Card, CardContent, Button, Progress, Dropdown } from '@/components/ui'
import { cn, getScoreColor } from '@/lib/utils'
import { sprintsService } from '@/services'
import type { SprintStatus } from '@/types'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

const COMMIT_COLORS = {
  feature: '#22c55e',
  bugfix: '#f59e0b',
  refactor: '#3b82f6',
  docs: '#a855f7',
  test: '#06b6d4',
  other: '#64748b',
}


interface SprintWithMetrics {
  id: string
  name: string
  teamId: string
  team: { id: string; name: string }
  startDate: string
  endDate: string
  status: SprintStatus
  totalCommits: number
  featureCommits: number
  bugfixCommits: number
  refactorCommits: number
  docsCommits: number
  testCommits: number
  otherCommits: number
  bugsIntroduced: number
  bugsFixed: number
  avgDqs: number
  avgCoverage: number
  daysRemaining?: number
  progress: number
  linesAdded: number
  linesDeleted: number
}

interface DeveloperContribution {
  id: string
  name: string
  commits: number
  linesAdded: number
  linesDeleted: number
  reviews: number
  dqs: number
  bugsIntroduced: number
  bugsFixed: number
}

interface SprintComparisonData {
  id: string
  name: string
  totalCommits: number
  avgDqs: number
  avgCoverage: number
  bugsIntroduced: number
  bugsFixed: number
}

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

function getPercentageChange(current: number, previous: number): string {
  if (previous === 0) return current > 0 ? '+100%' : '0%'
  const change = ((current - previous) / previous) * 100
  return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`
}

function MetricCard({ title, value, icon: Icon, trend, trendLabel, color = 'slate' }: {
  title: string; value: string | number; icon: React.ElementType
  trend?: 'up' | 'down' | 'neutral'; trendLabel?: string
  color?: 'green' | 'blue' | 'amber' | 'red' | 'purple' | 'slate'
}) {
  const colorClasses = {
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  }

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className={cn('rounded-lg p-2', colorClasses[color])}><Icon className="h-5 w-5" /></div>
          {trend && (
            <div className="flex items-center gap-1 text-sm">
              {trend === 'up' && <TrendingUp className="h-4 w-4 text-green-500" />}
              {trend === 'down' && <TrendingDown className="h-4 w-4 text-red-500" />}
              {trend === 'neutral' && <Minus className="h-4 w-4 text-slate-400" />}
              {trendLabel && <span className={cn('text-xs font-medium', trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-slate-500')}>{trendLabel}</span>}
            </div>
          )}
        </div>
        <div className="mt-3">
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
        </div>
      </CardContent>
    </Card>
  )
}


function CommitBreakdownChart({ sprint }: { sprint: SprintWithMetrics }) {
  const data = [
    { name: 'Feature', value: sprint.featureCommits, color: COMMIT_COLORS.feature },
    { name: 'Bugfix', value: sprint.bugfixCommits, color: COMMIT_COLORS.bugfix },
    { name: 'Refactor', value: sprint.refactorCommits, color: COMMIT_COLORS.refactor },
    { name: 'Docs', value: sprint.docsCommits, color: COMMIT_COLORS.docs },
    { name: 'Test', value: sprint.testCommits, color: COMMIT_COLORS.test },
    { name: 'Other', value: sprint.otherCommits, color: COMMIT_COLORS.other },
  ].filter(d => d.value > 0)

  const renderTooltip = (props: { active?: boolean; payload?: Array<{ value: number; name: string; payload: { color: string } }> }) => {
    const { active, payload } = props
    if (active && payload && payload.length) {
      const item = payload[0]
      const percentage = ((item.value / sprint.totalCommits) * 100).toFixed(1)
      return (
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: item.payload.color }} />
            <span className="font-medium text-slate-900 dark:text-slate-100">{item.name}</span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.value} commits ({percentage}%)</p>
        </div>
      )
    }
    return null
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">Commit Breakdown</h3>
        <div className="flex items-center gap-6">
          <div 
            className="h-[200px] w-[200px]"
            role="img"
            aria-label={`Pie chart showing commit breakdown: ${data.map(d => `${d.name} ${d.value}`).join(', ')}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                  {data.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <Tooltip content={renderTooltip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 space-y-2">
            {data.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: item.color }} />
                  <span className="text-sm text-slate-600 dark:text-slate-400">{item.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.value}</span>
                  <span className="text-xs text-slate-500">({((item.value / sprint.totalCommits) * 100).toFixed(0)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function BugMetricsChart({ sprint }: { sprint: SprintWithMetrics }) {
  const bugDebt = sprint.bugsIntroduced - sprint.bugsFixed
  const isPositive = bugDebt <= 0

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">Bug Metrics</h3>
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <span className="text-sm text-slate-600 dark:text-slate-400">Bugs Introduced</span>
              </div>
              <span className="text-lg font-bold text-red-600 dark:text-red-400">+{sprint.bugsIntroduced}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-red-500" style={{ width: `${(sprint.bugsIntroduced / Math.max(sprint.bugsIntroduced, sprint.bugsFixed)) * 100}%` }} />
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <span className="text-sm text-slate-600 dark:text-slate-400">Bugs Fixed</span>
              </div>
              <span className="text-lg font-bold text-green-600 dark:text-green-400">-{sprint.bugsFixed}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-green-500" style={{ width: `${(sprint.bugsFixed / Math.max(sprint.bugsIntroduced, sprint.bugsFixed)) * 100}%` }} />
            </div>
          </div>
          <div className={cn('rounded-lg p-4', isPositive ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20')}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Net Bug Debt</span>
              <div className="flex items-center gap-2">
                {isPositive ? <TrendingDown className="h-5 w-5 text-green-500" /> : <TrendingUp className="h-5 w-5 text-red-500" />}
                <span className={cn('text-xl font-bold', isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400')}>{bugDebt > 0 ? `+${bugDebt}` : bugDebt}</span>
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isPositive ? 'Great! More bugs fixed than introduced' : 'Warning: Bug debt is accumulating'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


function DeveloperContributionsTable({ contributions }: { contributions: DeveloperContribution[] }) {
  const teamAvgCommits = contributions.length > 0 ? contributions.reduce((sum, c) => sum + c.commits, 0) / contributions.length : 0
  const teamAvgDqs = contributions.length > 0 ? contributions.reduce((sum, c) => sum + c.dqs, 0) / contributions.length : 0

  if (contributions.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Developer Contributions</h3>
          <p className="mt-4 text-center text-sm text-slate-500">No contributions data available</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Developer Contributions</h3>
          <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
            <span>Team Avg: {teamAvgCommits.toFixed(0)} commits</span>
            <span>•</span>
            <span>Avg DQS: {teamAvgDqs.toFixed(0)}</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="pb-3 text-left text-sm font-medium text-slate-500 dark:text-slate-400">Developer</th>
                <th className="pb-3 text-right text-sm font-medium text-slate-500 dark:text-slate-400">Commits</th>
                <th className="pb-3 text-right text-sm font-medium text-slate-500 dark:text-slate-400">Lines +/-</th>
                <th className="pb-3 text-right text-sm font-medium text-slate-500 dark:text-slate-400">Reviews</th>
                <th className="pb-3 text-right text-sm font-medium text-slate-500 dark:text-slate-400">Bugs +/-</th>
                <th className="pb-3 text-right text-sm font-medium text-slate-500 dark:text-slate-400">DQS</th>
                <th className="pb-3 text-right text-sm font-medium text-slate-500 dark:text-slate-400">vs Team</th>
              </tr>
            </thead>
            <tbody>
              {contributions.map((dev) => {
                const vsTeam = dev.commits - teamAvgCommits
                return (
                  <tr key={dev.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-3">
                      <Link to={`/developers/${dev.id}`} className="flex items-center gap-3 hover:text-blue-600">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-medium text-white">{dev.name.charAt(0)}</div>
                        <span className="font-medium text-slate-900 dark:text-slate-100">{dev.name}</span>
                      </Link>
                    </td>
                    <td className="py-3 text-right"><span className="font-medium text-slate-900 dark:text-slate-100">{dev.commits}</span></td>
                    <td className="py-3 text-right">
                      <span className="text-green-600 dark:text-green-400">+{dev.linesAdded}</span>
                      <span className="text-slate-400 dark:text-slate-500"> / </span>
                      <span className="text-red-600 dark:text-red-400">-{dev.linesDeleted}</span>
                    </td>
                    <td className="py-3 text-right text-slate-700 dark:text-slate-300">{dev.reviews}</td>
                    <td className="py-3 text-right">
                      <span className="text-red-600 dark:text-red-400">+{dev.bugsIntroduced}</span>
                      <span className="text-slate-400 dark:text-slate-500"> / </span>
                      <span className="text-green-600 dark:text-green-400">-{dev.bugsFixed}</span>
                    </td>
                    <td className="py-3 text-right"><span className={cn('font-medium', getScoreColor(dev.dqs))}>{dev.dqs}</span></td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {vsTeam > 0 ? <ArrowUpRight className="h-4 w-4 text-green-500" /> : vsTeam < 0 ? <ArrowDownRight className="h-4 w-4 text-red-500" /> : <Minus className="h-4 w-4 text-slate-400" />}
                        <span className={cn('text-sm', vsTeam > 0 ? 'text-green-600' : vsTeam < 0 ? 'text-red-600' : 'text-slate-500')}>{vsTeam > 0 ? '+' : ''}{vsTeam.toFixed(0)}</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}


function SprintComparison({ sprints, selectedSprintIds, onSelectionChange }: {
  sprints: SprintComparisonData[]
  selectedSprintIds: string[]
  onSelectionChange: (ids: string[]) => void
}) {
  const selectedSprints = sprints.filter(s => selectedSprintIds.includes(s.id))
  const comparisonData = selectedSprints.map(sprint => ({
    name: sprint.name,
    commits: sprint.totalCommits,
    dqs: sprint.avgDqs,
    coverage: sprint.avgCoverage,
  }))

  const handleToggleSprint = (sprintId: string) => {
    if (selectedSprintIds.includes(sprintId)) {
      onSelectionChange(selectedSprintIds.filter(id => id !== sprintId))
    } else if (selectedSprintIds.length < 4) {
      onSelectionChange([...selectedSprintIds, sprintId])
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sprint Comparison</h3>
          <Dropdown trigger={<Button variant="outline" size="sm">Select Sprints ({selectedSprintIds.length}/4)</Button>}>
            {sprints.map((sprint) => (
              <button
                key={sprint.id}
                className={cn('flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700', selectedSprintIds.includes(sprint.id) && 'bg-blue-50 dark:bg-blue-900/20')}
                onClick={() => handleToggleSprint(sprint.id)}
              >
                <span>{sprint.name}</span>
                {selectedSprintIds.includes(sprint.id) && <CheckCircle2 className="h-4 w-4 text-blue-500" />}
              </button>
            ))}
          </Dropdown>
        </div>

        {selectedSprints.length > 1 ? (
          <div className="space-y-6">
            <div 
              className="h-[300px]"
              role="img"
              aria-label={`Sprint comparison bar chart showing ${selectedSprints.length} sprints comparing commits, average DQS, and coverage percentage`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="text-slate-200 dark:text-slate-700" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px' }} />
                  <Legend />
                  <Bar dataKey="commits" name="Commits" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="dqs" name="Avg DQS" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="coverage" name="Coverage %" fill="#a855f7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="pb-3 text-left text-sm font-medium text-slate-500">Metric</th>
                    {selectedSprints.map(sprint => <th key={sprint.id} className="pb-3 text-right text-sm font-medium text-slate-500">{sprint.name}</th>)}
                    <th className="pb-3 text-right text-sm font-medium text-slate-500">Change</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-3 text-sm text-slate-600 dark:text-slate-400">Total Commits</td>
                    {selectedSprints.map(sprint => <td key={sprint.id} className="py-3 text-right font-medium text-slate-900 dark:text-slate-100">{sprint.totalCommits}</td>)}
                    <td className="py-3 text-right">{selectedSprints.length >= 2 && <span className={cn('text-sm font-medium', selectedSprints[0].totalCommits >= selectedSprints[1].totalCommits ? 'text-green-600' : 'text-red-600')}>{getPercentageChange(selectedSprints[0].totalCommits, selectedSprints[1].totalCommits)}</span>}</td>
                  </tr>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-3 text-sm text-slate-600 dark:text-slate-400">Avg DQS</td>
                    {selectedSprints.map(sprint => <td key={sprint.id} className={cn('py-3 text-right font-medium', getScoreColor(sprint.avgDqs))}>{sprint.avgDqs}</td>)}
                    <td className="py-3 text-right">{selectedSprints.length >= 2 && <span className={cn('text-sm font-medium', selectedSprints[0].avgDqs >= selectedSprints[1].avgDqs ? 'text-green-600' : 'text-red-600')}>{getPercentageChange(selectedSprints[0].avgDqs, selectedSprints[1].avgDqs)}</span>}</td>
                  </tr>
                  <tr>
                    <td className="py-3 text-sm text-slate-600 dark:text-slate-400">Coverage</td>
                    {selectedSprints.map(sprint => <td key={sprint.id} className="py-3 text-right font-medium text-slate-900 dark:text-slate-100">{sprint.avgCoverage}%</td>)}
                    <td className="py-3 text-right">{selectedSprints.length >= 2 && <span className={cn('text-sm font-medium', selectedSprints[0].avgCoverage >= selectedSprints[1].avgCoverage ? 'text-green-600' : 'text-red-600')}>{getPercentageChange(selectedSprints[0].avgCoverage, selectedSprints[1].avgCoverage)}</span>}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Target className="h-12 w-12 text-slate-300 dark:text-slate-600" />
            <p className="mt-4 text-slate-500 dark:text-slate-400">Select at least 2 sprints to compare</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}


export function SprintDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [sprint, setSprint] = useState<SprintWithMetrics | null>(null)
  const [contributions, setContributions] = useState<DeveloperContribution[]>([])
  const [comparisonSprints, setComparisonSprints] = useState<SprintComparisonData[]>([])
  const [selectedComparisonSprints, setSelectedComparisonSprints] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!id) return

    const fetchData = async () => {
      setIsLoading(true)
      try {
        // Fetch sprint report
        const reportData = await sprintsService.getReport(id)
        
        setSprint({
          id: reportData.id || id,
          name: reportData.name || 'Sprint',
          teamId: reportData.teamId || '',
          team: reportData.team || { id: '', name: 'Unknown Team' },
          startDate: reportData.startDate,
          endDate: reportData.endDate,
          status: reportData.status || 'ACTIVE',
          totalCommits: reportData.totalCommits || 0,
          featureCommits: reportData.featureCommits || reportData.commitsByType?.FEATURE || 0,
          bugfixCommits: reportData.bugfixCommits || reportData.commitsByType?.BUGFIX || 0,
          refactorCommits: reportData.refactorCommits || reportData.commitsByType?.REFACTOR || 0,
          docsCommits: reportData.docsCommits || reportData.commitsByType?.DOCUMENTATION || 0,
          testCommits: reportData.testCommits || reportData.commitsByType?.TEST || 0,
          otherCommits: reportData.otherCommits || reportData.commitsByType?.OTHER || 0,
          bugsIntroduced: reportData.bugsIntroduced || 0,
          bugsFixed: reportData.bugsFixed || 0,
          avgDqs: reportData.avgDqs || 0,
          avgCoverage: reportData.avgCoverage || 0,
          daysRemaining: reportData.daysRemaining,
          progress: reportData.progress || 0,
          linesAdded: reportData.linesAdded || 0,
          linesDeleted: reportData.linesDeleted || 0,
        })

        // Set contributions if available
        if (reportData.contributions && Array.isArray(reportData.contributions)) {
          setContributions(reportData.contributions.map((c: any) => ({
            id: c.developerId || c.id,
            name: c.developerName || c.name || 'Unknown',
            commits: c.commits || 0,
            linesAdded: c.linesAdded || 0,
            linesDeleted: c.linesDeleted || 0,
            reviews: c.reviews || 0,
            dqs: c.dqs || 0,
            bugsIntroduced: c.bugsIntroduced || 0,
            bugsFixed: c.bugsFixed || 0,
          })))
        }

        // Fetch all sprints for comparison
        try {
          const allSprints = await sprintsService.getAll()
          if (Array.isArray(allSprints)) {
            const compData = allSprints.slice(0, 5).map((s: any) => ({
              id: s.id,
              name: s.name + (s.id === id ? ' (Current)' : ''),
              totalCommits: s.totalCommits || 0,
              avgDqs: s.avgDqs || 0,
              avgCoverage: s.avgCoverage || 0,
              bugsIntroduced: s.bugsIntroduced || 0,
              bugsFixed: s.bugsFixed || 0,
            }))
            setComparisonSprints(compData)
            if (compData.length >= 2) {
              setSelectedComparisonSprints([compData[0].id, compData[1].id])
            }
          }
        } catch {
          // Comparison sprints not available
        }
      } catch (error) {
        console.error('Failed to fetch sprint:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [id])

  if (isLoading) {
    return <div className="flex h-96 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" /></div>
  }

  if (!sprint) {
    return (
      <div className="space-y-6">
        <Link to="/sprints" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"><ArrowLeft className="h-4 w-4" />Back to Sprints</Link>
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><Calendar className="h-12 w-12 text-slate-300" /><h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">Sprint not found</h3></CardContent></Card>
      </div>
    )
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <motion.div variants={itemVariants}>
        <Link to="/sprints" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"><ArrowLeft className="h-4 w-4" />Back to Sprints</Link>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className={cn('flex h-14 w-14 items-center justify-center rounded-xl text-white shadow-lg', sprint.status === 'ACTIVE' ? 'bg-gradient-to-br from-green-500 to-emerald-600' : sprint.status === 'COMPLETED' ? 'bg-gradient-to-br from-blue-500 to-indigo-600' : 'bg-gradient-to-br from-slate-400 to-slate-500')}>
              <Calendar className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{sprint.name}</h1>
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', getStatusColor(sprint.status))}>{getStatusIcon(sprint.status)}{sprint.status}</span>
              </div>
              <p className="mt-1 text-slate-500 dark:text-slate-400">{sprint.team.name} • {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm"><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
            <Dropdown trigger={<Button variant="outline" size="sm"><Download className="mr-2 h-4 w-4" />Export</Button>}>
              <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700">Export as PDF</button>
              <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700">Export as CSV</button>
            </Dropdown>
          </div>
        </div>
      </motion.div>

      {sprint.status === 'ACTIVE' && sprint.daysRemaining !== undefined && (
        <motion.div variants={itemVariants}>
          <Card><CardContent className="p-4"><div className="flex items-center justify-between text-sm"><span className="font-medium text-slate-700 dark:text-slate-300">Sprint Progress</span><span className="text-slate-500 dark:text-slate-400">{sprint.daysRemaining} days remaining</span></div><div className="mt-2"><Progress value={sprint.progress} className="h-3" /></div></CardContent></Card>
        </motion.div>
      )}

      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <MetricCard title="Total Commits" value={sprint.totalCommits} icon={GitCommit} color="blue" />
        <MetricCard title="Features" value={sprint.featureCommits} icon={Target} color="green" />
        <MetricCard title="Bugfixes" value={sprint.bugfixCommits} icon={Bug} color="amber" />
        <MetricCard title="Avg DQS" value={sprint.avgDqs} icon={TrendingUp} color="purple" />
        <MetricCard title="Coverage" value={`${sprint.avgCoverage}%`} icon={FileCode} color="blue" />
        <MetricCard title="Contributors" value={contributions.length} icon={Users} color="slate" />
      </motion.div>

      <motion.div variants={itemVariants} className="grid gap-6 lg:grid-cols-2">
        <CommitBreakdownChart sprint={sprint} />
        <BugMetricsChart sprint={sprint} />
      </motion.div>

      <motion.div variants={itemVariants}><DeveloperContributionsTable contributions={contributions} /></motion.div>

      {comparisonSprints.length > 1 && (
        <motion.div variants={itemVariants}>
          <SprintComparison sprints={comparisonSprints} selectedSprintIds={selectedComparisonSprints} onSelectionChange={setSelectedComparisonSprints} />
        </motion.div>
      )}
    </motion.div>
  )
}
