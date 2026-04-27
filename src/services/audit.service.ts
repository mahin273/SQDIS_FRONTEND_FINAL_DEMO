import api from './api'
import type {
  AuditLog,
  AuditLogFilters,
  PaginationOptions,
  PaginatedAuditLogs,
  ActionCountsByType,
  UserActivitySummary,
  FailedPermissionSummary,
  TimelineDataPoint,
  ResourceAccessSummary,
  ExportResult,
  ExportStatusResponse,
} from '../types'

export const auditService = {
  /**
   * Query audit logs with filters and pagination
   */
  async queryLogs(
    filters: AuditLogFilters,
    pagination: PaginationOptions
  ): Promise<PaginatedAuditLogs> {
    const params = new URLSearchParams()

    // Add filters
    if (filters.userId) params.append('userId', filters.userId)
    if (filters.organizationId) params.append('organizationId', filters.organizationId)
    if (filters.action) {
      if (Array.isArray(filters.action)) {
        filters.action.forEach((a) => params.append('action', a))
      } else {
        params.append('action', filters.action)
      }
    }
    if (filters.resourceType) params.append('resourceType', filters.resourceType)
    if (filters.resourceId) params.append('resourceId', filters.resourceId)
    if (filters.startDate) params.append('startDate', filters.startDate)
    if (filters.endDate) params.append('endDate', filters.endDate)
    if (filters.severity) params.append('severity', filters.severity)
    if (filters.searchText) params.append('searchText', filters.searchText)

    // Add pagination
    params.append('page', pagination.page.toString())
    params.append('pageSize', pagination.pageSize.toString())
    if (pagination.sortBy) params.append('sortBy', pagination.sortBy)
    if (pagination.sortOrder) params.append('sortOrder', pagination.sortOrder)

    const response = await api.get<PaginatedAuditLogs>(`/audit-logs?${params.toString()}`)
    return response.data
  },

  /**
   * Get a single audit log entry by ID
   */
  async getLogById(id: string): Promise<AuditLog> {
    const response = await api.get<AuditLog>(`/audit-logs/${id}`)
    return response.data
  },

  /**
   * Get action counts by type for analytics
   */
  async getActionCounts(startDate: Date, endDate: Date): Promise<ActionCountsByType> {
    const params = new URLSearchParams()
    params.append('startDate', startDate.toISOString())
    params.append('endDate', endDate.toISOString())

    const response = await api.get<ActionCountsByType>(`/audit-logs/analytics/action-counts?${params.toString()}`)
    return response.data
  },

  /**
   * Get most active users for analytics
   */
  async getActiveUsers(startDate: Date, endDate: Date, limit: number = 10): Promise<UserActivitySummary[]> {
    const params = new URLSearchParams()
    params.append('startDate', startDate.toISOString())
    params.append('endDate', endDate.toISOString())
    params.append('limit', limit.toString())

    const response = await api.get<UserActivitySummary[]>(`/audit-logs/analytics/active-users?${params.toString()}`)
    return response.data
  },

  /**
   * Get failed permission checks for analytics
   */
  async getFailedPermissions(startDate: Date, endDate: Date): Promise<FailedPermissionSummary[]> {
    const params = new URLSearchParams()
    params.append('startDate', startDate.toISOString())
    params.append('endDate', endDate.toISOString())

    const response = await api.get<FailedPermissionSummary[]>(`/audit-logs/analytics/failed-permissions?${params.toString()}`)
    return response.data
  },

  /**
   * Get action timeline for analytics
   */
  async getActionTimeline(
    startDate: Date,
    endDate: Date,
    granularity: 'hour' | 'day' | 'week' = 'day'
  ): Promise<TimelineDataPoint[]> {
    const params = new URLSearchParams()
    params.append('startDate', startDate.toISOString())
    params.append('endDate', endDate.toISOString())
    params.append('granularity', granularity)

    const response = await api.get<TimelineDataPoint[]>(`/audit-logs/analytics/timeline?${params.toString()}`)
    return response.data
  },

  /**
   * Get most accessed resources for analytics
   */
  async getTopResources(startDate: Date, endDate: Date, limit: number = 10): Promise<ResourceAccessSummary[]> {
    const params = new URLSearchParams()
    params.append('startDate', startDate.toISOString())
    params.append('endDate', endDate.toISOString())
    params.append('limit', limit.toString())

    const response = await api.get<ResourceAccessSummary[]>(`/audit-logs/analytics/top-resources?${params.toString()}`)
    return response.data
  },

  /**
   * Request an audit log export
   */
  async requestExport(
    filters: AuditLogFilters,
    format: 'CSV' | 'JSON'
  ): Promise<ExportResult> {
    const response = await api.post<ExportResult>('/audit-logs/export', {
      filters,
      format,
    })
    return response.data
  },

  /**
   * Get export status by ID
   */
  async getExportStatus(exportId: string): Promise<ExportStatusResponse> {
    const response = await api.get<ExportStatusResponse>(`/audit-logs/export/${exportId}`)
    return response.data
  },

  /**
   * Get download URL for completed export
   */
  async getExportDownloadUrl(exportId: string): Promise<string> {
    const response = await api.get<{ downloadUrl: string }>(`/audit-logs/export/${exportId}/download`)
    return response.data.downloadUrl
  },
}
