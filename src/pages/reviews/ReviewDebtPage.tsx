import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  GitPullRequest,
  Clock,
  AlertTriangle,
  ExternalLink,
  Users,
  TrendingUp,
  Filter,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Card, CardContent, Avatar, Button, Dropdown, Badge, Progress } from '@/components/ui'
import { cn } from '@/lib/utils'
import { reviewsService, teamsService } from '@/services'
import type { User, Team } from '@/types'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

interface PendingReview {
  id: string
  pullRequestTitle: string
  pullRequestUrl: string
  prNumber: number
  repositoryName: string
  authorName: string
  assigneeId: string
  assignee: User
  waitingMinutes: number
  isOverdue: boolean
}

interface AssigneeDebt {
  assignee: User
  pendingCount: number
  overdueCount: number
  totalWaitingMinutes: number
  avgWaitingMinutes: number
  reviews: PendingReview[]
}

function formatWaitingTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`
}

function getAgeIndicator(minutes: number) {
  if (minutes < 240) return { label: 'Fresh', color: 'text-green-600 dark:text-green-400', variant: 'success' as const }
  if (minutes < 1440) return { label: 'Normal', color: 'text-amber-600 dark:text-amber-400', variant: 'warning' as const }
  if (minutes < 2880) return { label: 'Overdue', color: 'text-orange-600 dark:text-orange-400', variant: 'danger' as const }
  return { label: 'Critical', color: 'text-red-600 dark:text-red-400', variant: 'danger' as const }
}

function groupByAssignee(reviews: PendingReview[]): AssigneeDebt[] {
  const grouped = reviews.reduce((acc, review) => {
    const id = review.assigneeId
    if (!acc[id]) {
      acc[id] = { assignee: review.assignee, pendingCount: 0, overdueCount: 0, totalWaitingMinutes: 0, avgWaitingMinutes: 0, reviews: [] }
    }
    acc[id].pendingCount++
    if (review.isOverdue) acc[id].overdueCount++
    acc[id].totalWaitingMinutes += review.waitingMinutes
    acc[id].reviews.push(review)
    return acc
  }, {} as Record<string, AssigneeDebt>)

  return Object.values(grouped).map(d => ({ ...d, avgWaitingMinutes: Math.round(d.totalWaitingMinutes / d.pendingCount) }))
    .sort((a, b) => b.overdueCount - a.overdueCount || b.totalWaitingMinutes - a.totalWaitingMinutes)
}

function AssigneeDebtCard({ debt, isExpanded, onToggle }: { debt: AssigneeDebt; isExpanded: boolean; onToggle: () => void }) {
  return (
    <Card className={cn('transition-all', debt.overdueCount > 0 && 'border-red-200 dark:border-red-900/50')}>
      <CardContent className="p-0">
        <button onClick={onToggle} className="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50">
          <div className="flex items-center gap-4">
            <Avatar src={debt.assignee.avatarUrl} alt={debt.assignee.name} size="md" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{debt.assignee.name}</span>
                {debt.overdueCount > 0 && <Badge variant="danger" className="text-xs"><AlertTriangle className="mr-1 h-3 w-3" />{debt.overdueCount} overdue</Badge>}
              </div>
              <div className="mt-1 text-sm text-slate-500">{debt.pendingCount} pending • Avg: {formatWaitingTime(debt.avgWaitingMinutes)}</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{formatWaitingTime(debt.totalWaitingMinutes)}</div>
              <div className="text-xs text-slate-500">Total wait</div>
            </div>
            {isExpanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
          </div>
        </button>
        {isExpanded && (
          <div className="border-t border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
            {debt.reviews.map((review) => {
              const age = getAgeIndicator(review.waitingMinutes)
              return (
                <div key={review.id} className={cn('flex items-center justify-between px-6 py-4', review.isOverdue && 'bg-red-50/50 dark:bg-red-900/10')}>
                  <div className="flex items-center gap-4">
                    <GitPullRequest className={cn('h-5 w-5', review.isOverdue ? 'text-red-500' : 'text-slate-400')} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900 dark:text-slate-100">{review.pullRequestTitle}</span>
                        <span className="text-sm text-slate-500">#{review.prNumber}</span>
                      </div>
                      <div className="mt-1 text-sm text-slate-500">{review.repositoryName} • by {review.authorName}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <Badge variant={age.variant}><Clock className="mr-1 h-3 w-3" />{formatWaitingTime(review.waitingMinutes)}</Badge>
                      <div className={cn('mt-1 text-xs', age.color)}>{age.label}</div>
                    </div>
                    <a href={review.pullRequestUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-md">
                      View PR<ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function ReviewDebtPage() {
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [selectedTeam, setSelectedTeam] = useState<string | 'ALL'>('ALL')
  const [expandedAssignees, setExpandedAssignees] = useState<Set<string>>(new Set())
  const [sortBy, setSortBy] = useState<'overdue' | 'waiting' | 'count'>('overdue')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        const reviewsData = await reviewsService.getPending()
        if (Array.isArray(reviewsData)) {
          setPendingReviews(reviewsData.map((r: any) => ({
            id: r.id,
            pullRequestTitle: r.pullRequest?.title || r.title || 'Untitled PR',
            pullRequestUrl: r.pullRequest?.url || r.url || '#',
            prNumber: r.pullRequest?.number || r.number || 0,
            repositoryName: r.repository?.name || r.repositoryName || 'Unknown',
            authorName: r.author?.name || r.authorName || 'Unknown',
            assigneeId: r.assignee?.id || r.assigneeId || '',
            assignee: r.assignee || { id: '', name: 'Unknown', email: '', role: 'DEVELOPER', createdAt: '', updatedAt: '' },
            waitingMinutes: r.waitingMinutes || Math.floor((Date.now() - new Date(r.createdAt).getTime()) / 60000),
            isOverdue: r.isOverdue || (r.waitingMinutes || Math.floor((Date.now() - new Date(r.createdAt).getTime()) / 60000)) > 1440,
          })))
        }
        const teamsData = await teamsService.getAll()
        if (Array.isArray(teamsData)) setTeams(teamsData)
      } catch (e) { console.error('Failed to fetch review debt:', e) }
      finally { setIsLoading(false) }
    }
    fetchData()
  }, [])

  const assigneeDebts = useMemo(() => {
    const debts = groupByAssignee(pendingReviews)
    return debts.sort((a, b) => {
      if (sortBy === 'overdue') return b.overdueCount - a.overdueCount || b.totalWaitingMinutes - a.totalWaitingMinutes
      if (sortBy === 'waiting') return b.totalWaitingMinutes - a.totalWaitingMinutes
      return b.pendingCount - a.pendingCount
    })
  }, [pendingReviews, sortBy])

  const stats = useMemo(() => {
    const total = pendingReviews.length
    const overdue = pendingReviews.filter(r => r.isOverdue).length
    const totalWait = pendingReviews.reduce((s, r) => s + r.waitingMinutes, 0)
    return {
      totalPending: total,
      totalOverdue: overdue,
      avgWaitingMinutes: total > 0 ? Math.round(totalWait / total) : 0,
      assigneesWithDebt: assigneeDebts.length,
      assigneesWithOverdue: assigneeDebts.filter(d => d.overdueCount > 0).length,
      overduePercentage: total > 0 ? Math.round((overdue / total) * 100) : 0,
    }
  }, [pendingReviews, assigneeDebts])

  const toggleAssignee = (id: string) => setExpandedAssignees(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const expandAll = () => setExpandedAssignees(new Set(assigneeDebts.map(d => d.assignee.id)))
  const collapseAll = () => setExpandedAssignees(new Set())

  if (isLoading) return <div className="flex h-96 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" /></div>

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Review Debt Dashboard</h1>
            <p className="mt-1 text-slate-500">Track pending code reviews and identify bottlenecks</p>
          </div>
          <Badge variant={stats.totalOverdue > 0 ? 'danger' : 'success'}>{stats.totalOverdue > 0 ? <><AlertTriangle className="mr-1 h-4 w-4" />{stats.totalOverdue} Overdue</> : 'All on track'}</Badge>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30"><GitPullRequest className="h-5 w-5 text-blue-600 dark:text-blue-400" /></div><div><div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.totalPending}</div><div className="text-sm text-slate-500">Pending Reviews</div></div></div></CardContent></Card>
        <Card className={cn(stats.totalOverdue > 0 && 'border-red-200 dark:border-red-900/50')}><CardContent className="p-4"><div className="flex items-center gap-3"><div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', stats.totalOverdue > 0 ? 'bg-red-100 dark:bg-red-900/30' : 'bg-green-100 dark:bg-green-900/30')}><AlertTriangle className={cn('h-5 w-5', stats.totalOverdue > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400')} /></div><div><div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.totalOverdue}</div><div className="text-sm text-slate-500">Overdue (&gt;24h)</div></div></div>{stats.totalPending > 0 && <div className="mt-3"><Progress value={stats.overduePercentage} className={`h-1.5 ${stats.overduePercentage > 30 ? '[&>div]:bg-red-500' : '[&>div]:bg-amber-500'}`} /><div className="mt-1 text-xs text-slate-500">{stats.overduePercentage}% of pending</div></div>}</CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30"><Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" /></div><div><div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{formatWaitingTime(stats.avgWaitingMinutes)}</div><div className="text-sm text-slate-500">Avg Wait Time</div></div></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30"><Users className="h-5 w-5 text-purple-600 dark:text-purple-400" /></div><div><div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.assigneesWithOverdue}/{stats.assigneesWithDebt}</div><div className="text-sm text-slate-500">Reviewers with Overdue</div></div></div></CardContent></Card>
      </motion.div>

      <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Dropdown trigger={<Button variant="outline" size="sm"><Filter className="mr-2 h-4 w-4" />Team: {selectedTeam === 'ALL' ? 'All Teams' : teams.find(t => t.id === selectedTeam)?.name}</Button>}>
            <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSelectedTeam('ALL')}>All Teams</button>
            {teams.map(t => <button key={t.id} className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSelectedTeam(t.id)}>{t.name}</button>)}
          </Dropdown>
          <Dropdown trigger={<Button variant="outline" size="sm"><TrendingUp className="mr-2 h-4 w-4" />Sort: {sortBy === 'overdue' ? 'Most Overdue' : sortBy === 'waiting' ? 'Longest Wait' : 'Most Pending'}</Button>}>
            <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('overdue')}>Most Overdue</button>
            <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('waiting')}>Longest Wait Time</button>
            <button className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setSortBy('count')}>Most Pending</button>
          </Dropdown>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={expandAll}>Expand All</Button>
          <Button variant="ghost" size="sm" onClick={collapseAll}>Collapse All</Button>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Pending Reviews by Assignee</h2>
        {assigneeDebts.length === 0 ? (
          <Card><CardContent className="flex flex-col items-center justify-center py-12"><GitPullRequest className="h-12 w-12 text-green-500" /><h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">No pending reviews!</h3><p className="mt-1 text-sm text-slate-500">All code reviews have been completed</p></CardContent></Card>
        ) : (
          <div className="space-y-3">{assigneeDebts.map(d => <AssigneeDebtCard key={d.assignee.id} debt={d} isExpanded={expandedAssignees.has(d.assignee.id)} onToggle={() => toggleAssignee(d.assignee.id)} />)}</div>
        )}
      </motion.div>

      <motion.div variants={itemVariants}>
        <Card><CardContent className="p-4"><h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Age Indicators</h3><div className="flex flex-wrap gap-6"><div className="flex items-center gap-2"><Badge variant="success">Fresh</Badge><span className="text-sm text-slate-500">&lt; 4 hours</span></div><div className="flex items-center gap-2"><Badge variant="warning">Normal</Badge><span className="text-sm text-slate-500">4-24 hours</span></div><div className="flex items-center gap-2"><Badge variant="danger">Overdue</Badge><span className="text-sm text-slate-500">24-48 hours</span></div><div className="flex items-center gap-2"><Badge variant="danger" className="bg-red-600">Critical</Badge><span className="text-sm text-slate-500">&gt; 48 hours</span></div></div></CardContent></Card>
      </motion.div>
    </motion.div>
  )
}



//this line is to test realtime commit