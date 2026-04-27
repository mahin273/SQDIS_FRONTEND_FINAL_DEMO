import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  PieChart,
  Pie,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from 'recharts'
import { Calendar, TrendingUp, Users, Shield, Database, AlertTriangle } from 'lucide-react'
import { Card, CardContent, Button, Spinner } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useAuditAnalytics } from '@/hooks/useAuditAnalytics'
import type { AuditAnalyticsOptions } from '@/hooks/useAuditAnalytics'

interface AuditAnalyticsDashboardProps {
  organizationId: string
}

const CHART_COLORS = [
  '#3b82f6', // blue
  '#22c55e', // green
  '#f59e0b', // amber
  '#a855f7', // purple
  '#ef4444', // red
  '#06b6d4', // cyan
  '#ec4899', // pink
  '#84cc16', // lime
]

const DATE_RANGE_PRESETS = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 90 days', days: 90 },
  { label: 'Last 6 months', days: 180 },
  { label: 'Last year', days: 365 },
]

/**
 * AuditAnalyticsDashboard component
 * 
 * Displays comprehensive analytics for audit logs including:
 * - Action counts by type (pie chart)
 * - Most active users (bar chart)
 * - Failed permission checks (table)
 * - Action timeline (line chart)
 * - Most accessed resources (table)
 * 
 * Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */
export function AuditAnalyticsDashboard({ organizationId }: AuditAnalyticsDashboardProps) {
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - 30) // Default to last 30 days
    return { start, end }
  })

  const analyticsOptions: AuditAnalyticsOptions = {
    startDate: dateRange.start,
    endDate: dateRange.end,
    activeUsersLimit: 10,
    topResourcesLimit: 10,
    timelineGranularity: 'day',
  }

  const { actionCounts, activeUsers, failedPermissions, timeline, topResources, loading, error } =
    useAuditAnalytics(analyticsOptions)

  const handlePresetSelect = (days: number) => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - days)
    setDateRange({ start, end })
  }

  // Transform action counts for pie chart
  const actionCountsData = Object.entries(actionCounts).map(([action, count]) => ({
    name: action,
    value: count,
  }))

  // Transform timeline data for line chart
  const timelineData = timeline.map((point) => ({
    date: new Date(point.timestamp).toLocaleDateString(),
    count: point.actionCount,
  }))

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          <p className="text-sm text-red-800 dark:text-red-200">
            Failed to load analytics: {error.message}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-slate-500" />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Date Range
              </span>
            </div>
            <div className="flex gap-2">
              {DATE_RANGE_PRESETS.map((preset) => (
                <Button
                  key={preset.days}
                  variant="outline"
                  size="sm"
                  onClick={() => handlePresetSelect(preset.days)}
                  className={cn(
                    'text-xs',
                    dateRange.start.getTime() ===
                      new Date(Date.now() - preset.days * 24 * 60 * 60 * 1000).getTime() &&
                      'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900/30 dark:border-blue-700 dark:text-blue-300'
                  )}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Showing data from {dateRange.start.toLocaleDateString()} to{' '}
            {dateRange.end.toLocaleDateString()}
          </div>
        </CardContent>
      </Card>

      {/* Action Counts Pie Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Actions by Type
            </h3>
          </div>
          {actionCountsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={actionCountsData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {actionCountsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem',
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-slate-500">
              No action data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Most Active Users Bar Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-green-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Most Active Users
            </h3>
          </div>
          {activeUsers.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={activeUsers} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-700"
                />
                <XAxis
                  dataKey="userName"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-slate-500"
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-slate-500"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem',
                  }}
                />
                <Bar dataKey="actionCount" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-slate-500">
              No user activity data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Timeline Line Chart */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-purple-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Activity Timeline
            </h3>
          </div>
          {timelineData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={timelineData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-700"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-slate-500"
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-slate-500"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#a855f7"
                  strokeWidth={2}
                  dot={{ fill: '#a855f7', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-slate-500">
              No timeline data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Failed Permission Checks Table */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Shield className="h-5 w-5 text-red-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Failed Permission Checks
            </h3>
          </div>
          {failedPermissions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      User
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      Failed Attempts
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      Most Common Action
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      Last Attempt
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {failedPermissions.map((permission, index) => (
                    <motion.tr
                      key={permission.userId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <td className="py-3 text-sm text-slate-900 dark:text-slate-100">
                        {permission.userName}
                      </td>
                      <td className="py-3 text-sm">
                        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/30 dark:text-red-400">
                          {permission.failedAttempts}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-slate-700 dark:text-slate-300">
                        {permission.mostCommonAction}
                      </td>
                      <td className="py-3 text-sm text-slate-500 dark:text-slate-400">
                        {new Date(permission.lastAttempt).toLocaleString()}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center justify-center py-8 text-slate-500">
              <div className="text-center">
                <Shield className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-sm">No failed permission checks</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Most Accessed Resources Table */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Database className="h-5 w-5 text-amber-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Most Accessed Resources
            </h3>
          </div>
          {topResources.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      Resource Type
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      Resource ID
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      Access Count
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                      Unique Users
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {topResources.map((resource, index) => (
                    <motion.tr
                      key={`${resource.resourceType}-${resource.resourceId}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <td className="py-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                        {resource.resourceType}
                      </td>
                      <td className="py-3 text-sm text-slate-700 dark:text-slate-300">
                        <span className="truncate max-w-xs block">{resource.resourceId}</span>
                      </td>
                      <td className="py-3 text-sm">
                        <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                          {resource.accessCount}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-slate-500 dark:text-slate-400">
                        {resource.uniqueUsers}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center justify-center py-8 text-slate-500">
              <div className="text-center">
                <Database className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-sm">No resource access data available</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
