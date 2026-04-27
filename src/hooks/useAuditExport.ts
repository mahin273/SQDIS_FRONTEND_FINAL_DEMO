import { useState, useCallback, useEffect, useRef } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { auditService } from '../services/audit.service'
import type { AuditLogFilters, ExportStatusResponse } from '../types'

export interface UseAuditExportResult {
  exportLogs: (format: 'CSV' | 'JSON') => Promise<void>
  exportStatus: ExportStatusResponse | null
  loading: boolean
  error: Error | null
  downloadUrl: string | null
  isPolling: boolean
  cancelPolling: () => void
}

/**
 * Hook for exporting audit logs with automatic status polling
 * 
 * Features:
 * - Trigger export request for CSV or JSON format
 * - Automatically poll export status for large exports
 * - Handle download URL when export is complete
 * - Support both synchronous and asynchronous exports
 * 
 * @param filters - Filter criteria for audit logs to export
 * @returns Export functions, status, loading state, and download URL
 * 
 * Validates: Requirements 5.1, 5.2, 5.6, 5.7
 */
export function useAuditExport(filters: AuditLogFilters): UseAuditExportResult {
  const [exportId, setExportId] = useState<string | null>(null)
  const [isPolling, setIsPolling] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Mutation for requesting export
  const exportMutation = useMutation({
    mutationFn: async (format: 'CSV' | 'JSON') => {
      const result = await auditService.requestExport(filters, format)
      return result
    },
    onSuccess: (result) => {
      setExportId(result.exportId)
      
      // If export is already completed (small export), set download URL immediately
      if (result.status === 'COMPLETED' && result.downloadUrl) {
        setDownloadUrl(result.downloadUrl)
        setIsPolling(false)
      } else if (result.status === 'PROCESSING' || result.status === 'QUEUED') {
        // Start polling for large exports
        setIsPolling(true)
      }
    },
    onError: () => {
      setIsPolling(false)
    },
  })

  // Query for polling export status
  const { data: statusData, error: statusError } = useQuery({
    queryKey: ['auditExportStatus', exportId],
    queryFn: () => auditService.getExportStatus(exportId!),
    enabled: isPolling && exportId !== null,
    refetchInterval: 2000, // Poll every 2 seconds
    refetchIntervalInBackground: false,
  })

  // Update state when status changes
  useEffect(() => {
    if (statusData) {
      if (statusData.status === 'COMPLETED' && statusData.downloadUrl) {
        setDownloadUrl(statusData.downloadUrl)
        setIsPolling(false)
      } else if (statusData.status === 'FAILED') {
        setIsPolling(false)
      }
      // Keep polling for PROCESSING and QUEUED statuses
    }
  }, [statusData])

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
      }
    }
  }, [])

  // Function to trigger export
  const exportLogs = useCallback(
    async (format: 'CSV' | 'JSON') => {
      // Reset state
      setDownloadUrl(null)
      setExportId(null)
      setIsPolling(false)
      
      // Trigger export
      await exportMutation.mutateAsync(format)
    },
    [exportMutation]
  )

  // Function to cancel polling
  const cancelPolling = useCallback(() => {
    setIsPolling(false)
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
    }
  }, [])

  return {
    exportLogs,
    exportStatus: statusData ?? null,
    loading: exportMutation.isPending,
    error: (exportMutation.error as Error | null) || (statusError as Error | null),
    downloadUrl,
    isPolling,
    cancelPolling,
  }
}
