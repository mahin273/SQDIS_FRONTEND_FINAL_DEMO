import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, GitCommit, Activity, TrendingUp, Bug } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/ui'
import { TrendChart } from '@/components/charts'
import { cn, getScoreColor } from '@/lib/utils'
import type { Sprint, CommitClassification } from '@/types'

/**
 * Props for the SprintMetricsCard component
 */
interface SprintMetricsCardProps {
  /**
   * Sprint data to display
   */
  sprint: Sprint
  /**
   * ID of the parent release
   */
  releaseId: string
}

interface CommitBreakdown {
  classification: CommitClassification
  count: number
  percentage: number
}

// Helper to get classification color
function getClassificationColor(classification: CommitClassification): string {
  switch (classification) {
    case 'FEATURE':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'BUGFIX':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    case 'REFACTOR':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'TEST':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
    case 'DOCUMENTATION':
      return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400'
    case 'CHORE':
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
    case 'STYLE':
      return 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400'
    case 'PERFORMANCE':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
  }
}

// Helper to format classification name
function formatClassification(classification: CommitClassification): string {
  return classification.charAt(0) + classification.slice(1).toLowerCase()
}

// Helper to calculate velocity (commits per day)
function calculateVelocity(sprint: Sprint): number {
  if (!sprint.report) return 0
  const start = new Date(sprint.startDate)
  const end = new Date(sprint.endDate)
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
  return sprint.report.totalCommits / days
}

// Generate mock DQS trend data for sprint duration
// In a real implementation, this would come from the API
function generateDQSTrendData(sprint: Sprint): Array<{ date: string; value: number }> {
  if (!sprint.report) return []
  
  const start = new Date(sprint.startDate)
  const end = new Date(sprint.endDate)
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  const avgDqs = sprint.report.avgDqs
  
  // Generate 5-7 data points across the sprint
  const numPoints = Math.min(7, Math.max(3, Math.floor(days / 2)))
  const data: Array<{ date: string; value: number }> = []
  
  for (let i = 0; i < numPoints; i++) {
    const date = new Date(start)
    date.setDate(date.getDate() + Math.floor((i * days) / (numPoints - 1)))
    
    // Add some variance around the average
    const variance = (Math.random() - 0.5) * 10
    const value = Math.max(0, Math.min(100, avgDqs + variance))
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: Math.round(value * 10) / 10,
    })
  }
  
  return data
}

// Calculate commit breakdown by classification
function calculateCommitBreakdown(sprint: Sprint): CommitBreakdown[] {
  if (!sprint.report) return []
  
  const { totalCommits, featureCommits, bugfixCommits } = sprint.report
  
  // Calculate other commits (total - feature - bugfix)
  const otherCommits = Math.max(0, totalCommits - featureCommits - bugfixCommits)
  
  const breakdown: CommitBreakdown[] = []
  
  if (featureCommits > 0) {
    breakdown.push({
      classification: 'FEATURE',
      count: featureCommits,
      percentage: (featureCommits / totalCommits) * 100,
    })
  }
  
  if (bugfixCommits > 0) {
    breakdown.push({
      classification: 'BUGFIX',
      count: bugfixCommits,
      percentage: (bugfixCommits / totalCommits) * 100,
    })
  }
  
  if (otherCommits > 0) {
    breakdown.push({
      classification: 'REFACTOR',
      count: otherCommits,
      percentage: (otherCommits / totalCommits) * 100,
    })
  }
  
  return breakdown.sort((a, b) => b.count - a.count)
}

/**
 * SprintMetricsCard component displays detailed metrics for a sprint within a release
 * 
 * Features:
 * - Sprint-specific metrics (DQS, commits, velocity)
 * - DQS trend chart for sprint duration
 * - Commit breakdown by classification
 * - Bug metrics (introduced vs fixed)
 * - Link to sprint detail page
 * - Responsive design with animations
 * 
 * @example
 * ```tsx
 * <SprintMetricsCard 
 *   sprint={sprintData}
 *   releaseId="release-123"
 * />
 * ```
 */
export function SprintMetricsCard({ sprint }: SprintMetricsCardProps) {
  const velocity = calculateVelocity(sprint)
  const dqsTrendData = generateDQSTrendData(sprint)
  const commitBreakdown = calculateCommitBreakdown(sprint)
  
  const avgDqs = sprint.report?.avgDqs || 0
  const totalCommits = sprint.report?.totalCommits || 0
  const bugsIntroduced = sprint.report?.bugsIntroduced || 0
  const bugsFixed = sprint.report?.bugsFixed || 0
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-lg">{sprint.name}</CardTitle>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {new Date(sprint.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} -{' '}
                {new Date(sprint.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
            <Badge variant="outline" className="ml-2">
              {sprint.status}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-1.5 mb-1">
                <Activity className="h-4 w-4 text-slate-500" />
                <span className="text-xs text-slate-500 dark:text-slate-400">Avg DQS</span>
              </div>
              <span className={cn('text-xl font-bold', getScoreColor(avgDqs))}>
                {avgDqs.toFixed(1)}
              </span>
            </div>
            
            <div className="flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-1.5 mb-1">
                <GitCommit className="h-4 w-4 text-slate-500" />
                <span className="text-xs text-slate-500 dark:text-slate-400">Commits</span>
              </div>
              <span className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {totalCommits}
              </span>
            </div>
            
            <div className="flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="h-4 w-4 text-slate-500" />
                <span className="text-xs text-slate-500 dark:text-slate-400">Velocity</span>
              </div>
              <span className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {velocity.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">per day</span>
            </div>
          </div>
          
          {/* DQS Trend Chart */}
          {dqsTrendData.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                DQS Trend
              </h4>
              <div className="bg-white dark:bg-slate-900 rounded-lg p-2 border border-slate-200 dark:border-slate-700">
                <TrendChart
                  data={dqsTrendData}
                  height={120}
                  showGrid={false}
                  showArea={true}
                  color="blue"
                  valueFormatter={(v) => v.toFixed(1)}
                />
              </div>
            </div>
          )}
          
          {/* Commit Breakdown */}
          {commitBreakdown.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Commit Breakdown
              </h4>
              <div className="space-y-2">
                {commitBreakdown.map((item) => (
                  <div key={item.classification} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1">
                      <Badge
                        variant="outline"
                        className={cn('text-xs', getClassificationColor(item.classification))}
                      >
                        {formatClassification(item.classification)}
                      </Badge>
                      <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full transition-all',
                            item.classification === 'FEATURE' && 'bg-green-500',
                            item.classification === 'BUGFIX' && 'bg-amber-500',
                            item.classification === 'REFACTOR' && 'bg-blue-500'
                          )}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 ml-2">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Bug Metrics */}
          {(bugsIntroduced > 0 || bugsFixed > 0) && (
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Bug className="h-4 w-4 text-red-500" />
                <span className="text-sm text-slate-600 dark:text-slate-400">Bugs</span>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div>
                  <span className="text-slate-500">Introduced: </span>
                  <span className="font-medium text-red-600 dark:text-red-400">{bugsIntroduced}</span>
                </div>
                <div>
                  <span className="text-slate-500">Fixed: </span>
                  <span className="font-medium text-green-600 dark:text-green-400">{bugsFixed}</span>
                </div>
              </div>
            </div>
          )}
          
          {/* Link to Sprint Detail */}
          <Link
            to={`/sprints/${sprint.id}`}
            className="flex items-center justify-center gap-2 w-full py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
          >
            View Sprint Details
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardContent>
      </Card>
    </motion.div>
  )
}
