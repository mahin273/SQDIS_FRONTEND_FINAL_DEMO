import { useQuery } from '@tanstack/react-query'
import { auditService } from '../services/audit.service'
import type { AuditLog, AuditLogFilters, PaginationOptions } from '../types'

export interface UseAuditLogsResult {
  logs: AuditLog[]
  total: number
  totalPages: number
  loading: boolean
  error: Error | null
  refetch: () => void
}

/**
 * Hook for querying audit logs with filters and pagination
 * 
 * @param filters - Filter criteria for audit logs
 * @param pagination - Pagination options
 * @returns Audit logs data, loading state, error, and refetch function
 */
export function useAuditLogs(
  filters: AuditLogFilters,
  pagination: PaginationOptions
): UseAuditLogsResult {
  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['auditLogs', filters, pagination],
    queryFn: () => auditService.queryLogs(filters, pagination),
    // Keep previous data while fetching new data
    placeholderData: (previousData) => previousData,
  })

  return {
    logs: data?.data ?? [],
    total: data?.total ?? 0,
    totalPages: data?.totalPages ?? 0,
    loading: isLoading,
    error: error as Error | null,
    refetch,
  }
}
