import * as React from 'react'
import { Modal } from '@/components/ui/modal'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ExportButton } from './ExportButton'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface Developer {
  id: string
  name: string
  dqs: number
  totalCommits: number
  reviewsCompleted: number
  bugsFixes?: number
}

interface Team {
  id: string
  name: string
  avgDqs: number
  memberCount: number
}

export interface ComparisonModalProps {
  isOpen: boolean
  onClose: () => void
  entities: (Developer | Team)[]
  type: 'developer' | 'team'
}

interface ComparisonMetrics {
  dqs: number[]
  commits: number[]
  reviews: number[]
  velocity?: number[]
}

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7']

/**
 * ComparisonModal component for side-by-side comparison of developers or teams
 * 
 * Features:
 * - Side-by-side comparison layout for 2-4 entities
 * - Comparison charts for key metrics (DQS, commits, reviews)
 * - Export functionality for comparison data
 * - Responsive design with proper spacing
 */
export function ComparisonModal({
  isOpen,
  onClose,
  entities,
  type,
}: ComparisonModalProps) {
  // Extract metrics from entities
  const metrics = React.useMemo(() => {
    if (type === 'developer') {
      const developers = entities as Developer[]
      return {
        dqs: developers.map((d) => d.dqs),
        commits: developers.map((d) => d.totalCommits),
        reviews: developers.map((d) => d.reviewsCompleted),
      }
    } else {
      const teams = entities as Team[]
      return {
        dqs: teams.map((t) => t.avgDqs),
        commits: teams.map(() => 0), // Teams don't have direct commit count
        reviews: teams.map(() => 0), // Teams don't have direct review count
        velocity: teams.map((t) => t.memberCount),
      }
    }
  }, [entities, type])

  // Prepare data for bar chart
  const barChartData = React.useMemo(() => {
    const data: any[] = []
    
    if (type === 'developer') {
      const developers = entities as Developer[]
      
      // DQS comparison
      data.push({
        metric: 'DQS',
        ...developers.reduce((acc, dev, idx) => {
          acc[dev.name] = dev.dqs
          return acc
        }, {} as Record<string, number>),
      })
      
      // Commits comparison
      data.push({
        metric: 'Commits',
        ...developers.reduce((acc, dev, idx) => {
          acc[dev.name] = dev.totalCommits
          return acc
        }, {} as Record<string, number>),
      })
      
      // Reviews comparison
      data.push({
        metric: 'Reviews',
        ...developers.reduce((acc, dev, idx) => {
          acc[dev.name] = dev.reviewsCompleted
          return acc
        }, {} as Record<string, number>),
      })
    } else {
      const teams = entities as Team[]
      
      // Average DQS comparison
      data.push({
        metric: 'Avg DQS',
        ...teams.reduce((acc, team, idx) => {
          acc[team.name] = team.avgDqs
          return acc
        }, {} as Record<string, number>),
      })
      
      // Member count comparison
      data.push({
        metric: 'Members',
        ...teams.reduce((acc, team, idx) => {
          acc[team.name] = team.memberCount
          return acc
        }, {} as Record<string, number>),
      })
    }
    
    return data
  }, [entities, type])

  // Prepare data for radar chart
  const radarChartData = React.useMemo(() => {
    if (type === 'developer') {
      const developers = entities as Developer[]
      
      // Normalize metrics to 0-100 scale for radar chart
      const maxDqs = Math.max(...developers.map((d) => d.dqs))
      const maxCommits = Math.max(...developers.map((d) => d.totalCommits))
      const maxReviews = Math.max(...developers.map((d) => d.reviewsCompleted))
      
      return [
        {
          metric: 'DQS',
          ...developers.reduce((acc, dev, idx) => {
            acc[dev.name] = maxDqs > 0 ? (dev.dqs / maxDqs) * 100 : 0
            return acc
          }, {} as Record<string, number>),
        },
        {
          metric: 'Commits',
          ...developers.reduce((acc, dev, idx) => {
            acc[dev.name] = maxCommits > 0 ? (dev.totalCommits / maxCommits) * 100 : 0
            return acc
          }, {} as Record<string, number>),
        },
        {
          metric: 'Reviews',
          ...developers.reduce((acc, dev, idx) => {
            acc[dev.name] = maxReviews > 0 ? (dev.reviewsCompleted / maxReviews) * 100 : 0
            return acc
          }, {} as Record<string, number>),
        },
      ]
    } else {
      const teams = entities as Team[]
      
      const maxDqs = Math.max(...teams.map((t) => t.avgDqs))
      const maxMembers = Math.max(...teams.map((t) => t.memberCount))
      
      return [
        {
          metric: 'Avg DQS',
          ...teams.reduce((acc, team, idx) => {
            acc[team.name] = maxDqs > 0 ? (team.avgDqs / maxDqs) * 100 : 0
            return acc
          }, {} as Record<string, number>),
        },
        {
          metric: 'Members',
          ...teams.reduce((acc, team, idx) => {
            acc[team.name] = maxMembers > 0 ? (team.memberCount / maxMembers) * 100 : 0
            return acc
          }, {} as Record<string, number>),
        },
      ]
    }
  }, [entities, type])

  // Prepare export data
  const exportData = React.useMemo(() => {
    if (type === 'developer') {
      const developers = entities as Developer[]
      return developers.map((dev) => ({
        name: dev.name,
        dqs: dev.dqs,
        commits: dev.totalCommits,
        reviews: dev.reviewsCompleted,
        bugFixes: dev.bugsFixes || 0,
      }))
    } else {
      const teams = entities as Team[]
      return teams.map((team) => ({
        name: team.name,
        avgDqs: team.avgDqs,
        memberCount: team.memberCount,
      }))
    }
  }, [entities, type])

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <p className="mb-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {label}
          </p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-slate-600 dark:text-slate-400">
                  {entry.name}
                </span>
              </div>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
              </span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  // Calculate comparison insights
  const insights = React.useMemo(() => {
    if (entities.length < 2) return []
    
    const results: { label: string; winner: string; icon: React.ReactNode }[] = []
    
    if (type === 'developer') {
      const developers = entities as Developer[]
      
      // DQS comparison
      const maxDqs = Math.max(...developers.map((d) => d.dqs))
      const dqsWinner = developers.find((d) => d.dqs === maxDqs)
      if (dqsWinner) {
        results.push({
          label: 'Highest DQS',
          winner: `${dqsWinner.name} (${dqsWinner.dqs.toFixed(1)})`,
          icon: <TrendingUp className="h-4 w-4 text-green-500" />,
        })
      }
      
      // Commits comparison
      const maxCommits = Math.max(...developers.map((d) => d.totalCommits))
      const commitsWinner = developers.find((d) => d.totalCommits === maxCommits)
      if (commitsWinner) {
        results.push({
          label: 'Most Commits',
          winner: `${commitsWinner.name} (${commitsWinner.totalCommits})`,
          icon: <TrendingUp className="h-4 w-4 text-blue-500" />,
        })
      }
      
      // Reviews comparison
      const maxReviews = Math.max(...developers.map((d) => d.reviewsCompleted))
      const reviewsWinner = developers.find((d) => d.reviewsCompleted === maxReviews)
      if (reviewsWinner) {
        results.push({
          label: 'Most Reviews',
          winner: `${reviewsWinner.name} (${reviewsWinner.reviewsCompleted})`,
          icon: <TrendingUp className="h-4 w-4 text-purple-500" />,
        })
      }
    } else {
      const teams = entities as Team[]
      
      // Average DQS comparison
      const maxDqs = Math.max(...teams.map((t) => t.avgDqs))
      const dqsWinner = teams.find((t) => t.avgDqs === maxDqs)
      if (dqsWinner) {
        results.push({
          label: 'Highest Avg DQS',
          winner: `${dqsWinner.name} (${dqsWinner.avgDqs.toFixed(1)})`,
          icon: <TrendingUp className="h-4 w-4 text-green-500" />,
        })
      }
      
      // Member count comparison
      const maxMembers = Math.max(...teams.map((t) => t.memberCount))
      const membersWinner = teams.find((t) => t.memberCount === maxMembers)
      if (membersWinner) {
        results.push({
          label: 'Largest Team',
          winner: `${membersWinner.name} (${membersWinner.memberCount} members)`,
          icon: <TrendingUp className="h-4 w-4 text-blue-500" />,
        })
      }
    }
    
    return results
  }, [entities, type])

  if (entities.length === 0) {
    return null
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${type === 'developer' ? 'Developer' : 'Team'} Comparison`}
      description={`Comparing ${entities.length} ${type === 'developer' ? 'developers' : 'teams'}`}
      size="full"
    >
      <div className="space-y-6">
        {/* Insights Section */}
        {insights.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Key Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {insights.map((insight, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-4"
                  >
                    {insight.icon}
                    <div>
                      <p className="text-xs text-slate-400">{insight.label}</p>
                      <p className="text-sm font-medium text-white">{insight.winner}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bar Chart Comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Metrics Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barChartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="currentColor"
                  className="text-slate-700"
                />
                <XAxis
                  dataKey="metric"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-slate-400"
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-slate-400"
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {entities.map((entity, idx) => (
                  <Bar
                    key={entity.id}
                    dataKey={entity.name}
                    fill={COLORS[idx % COLORS.length]}
                    radius={[4, 4, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Radar Chart for Overall Comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Overall Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarChartData}>
                <PolarGrid stroke="currentColor" className="text-slate-700" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fontSize: 12 }}
                  className="text-slate-400"
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fontSize: 10 }}
                  className="text-slate-400"
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {entities.map((entity, idx) => (
                  <Radar
                    key={entity.id}
                    name={entity.name}
                    dataKey={entity.name}
                    stroke={COLORS[idx % COLORS.length]}
                    fill={COLORS[idx % COLORS.length]}
                    fillOpacity={0.3}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Export Button */}
        <div className="flex justify-end">
          <ExportButton
            data={exportData}
            filename={`${type}-comparison-${new Date().toISOString().split('T')[0]}`}
            format="csv"
            variant="outline"
          />
        </div>
      </div>
    </Modal>
  )
}
