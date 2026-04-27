import { useQuery } from '@tanstack/react-query'
import { auditService } from '../services/audit.service'
import type {
  ActionCountsByType,
  UserActivitySummary,
  FailedPermissionSummary,
  TimelineDataPoint,
  ResourceAccessSummary,
} from '../types'

export interface UseAuditAnalyticsResult {
  actionCounts: ActionCountsByType
  activeUsers: UserActivitySummary[]
  failedPermissions: FailedPermissionSummary[]
  timeline: TimelineDataPoint[]
  topResources: ResourceAccessSummary[]
  loading: boolean
  error: Error | null
  refetch: () => void
}

export interface AuditAnalyticsOptions {
  startDate: Date
  endDate: Date
  activeUsersLimit?: number
  topResourcesLimit?: number
  timelineGranularity?: 'hour' | 'day' | 'week'
}

/**
 * Hook for fetching audit analytics data
 * 
 * Fetches all analytics data for the specified date range:
 * - Action counts by type
 * - Most active users
 * - Failed permission checks
 * - Action timeline
 * - Most accessed resources
 * 
 * @param options - Analytics options including date range and limits
 * @returns Analytics data, loading state, error, and refetch function
 * 
 * Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */
export function useAuditAnalytics(
  options: AuditAnalyticsOptions
): UseAuditAnalyticsResult {
  const {
    startDate,
    endDate,
    activeUsersLimit = 10,
    topResourcesLimit = 10,
    timelineGranularity = 'day',
  } = options

  // Fetch action counts
  const {
    data: actionCounts,
    isLoading: actionCountsLoading,
    error: actionCountsError,
    refetch: refetchActionCounts,
  } = useQuery({
    queryKey: ['auditAnalytics', 'actionCounts', startDate, endDate],
    queryFn: () => auditService.getActionCounts(startDate, endDate),
  })

  // Fetch active users
  const {
    data: activeUsers,
    isLoading: activeUsersLoading,
    error: activeUsersError,
    refetch: refetchActiveUsers,
  } = useQuery({
    queryKey: ['auditAnalytics', 'activeUsers', startDate, endDate, activeUsersLimit],
    queryFn: () => auditService.getActiveUsers(startDate, endDate, activeUsersLimit),
  })

  // Fetch failed permissions
  const {
    data: failedPermissions,
    isLoading: failedPermissionsLoading,
    error: failedPermissionsError,
    refetch: refetchFailedPermissions,
  } = useQuery({
    queryKey: ['auditAnalytics', 'failedPermissions', startDate, endDate],
    queryFn: () => auditService.getFailedPermissions(startDate, endDate),
  })

  // Fetch timeline
  const {
    data: timeline,
    isLoading: timelineLoading,
    error: timelineError,
    refetch: refetchTimeline,
  } = useQuery({
    queryKey: ['auditAnalytics', 'timeline', startDate, endDate, timelineGranularity],
    queryFn: () => auditService.getActionTimeline(startDate, endDate, timelineGranularity),
  })

  // Fetch top resources
  const {
    data: topResources,
    isLoading: topResourcesLoading,
    error: topResourcesError,
    refetch: refetchTopResources,
  } = useQuery({
    queryKey: ['auditAnalytics', 'topResources', startDate, endDate, topResourcesLimit],
    queryFn: () => auditService.getTopResources(startDate, endDate, topResourcesLimit),
  })

  // Combine loading states
  const loading =
    actionCountsLoading ||
    activeUsersLoading ||
    failedPermissionsLoading ||
    timelineLoading ||
    topResourcesLoading

  // Combine errors (return first error encountered)
  const error =
    (actionCountsError as Error | null) ||
    (activeUsersError as Error | null) ||
    (failedPermissionsError as Error | null) ||
    (timelineError as Error | null) ||
    (topResourcesError as Error | null)

  // Refetch all analytics data
  const refetch = () => {
    refetchActionCounts()
    refetchActiveUsers()
    refetchFailedPermissions()
    refetchTimeline()
    refetchTopResources()
  }

  return {
    actionCounts: actionCounts ?? {},
    activeUsers: activeUsers ?? [],
    failedPermissions: failedPermissions ?? [],
    timeline: timeline ?? [],
    topResources: topResources ?? [],
    loading,
    error,
    refetch,
  }
}
