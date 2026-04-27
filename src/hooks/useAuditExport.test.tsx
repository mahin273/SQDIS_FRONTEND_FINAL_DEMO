import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAuditExport } from './useAuditExport'
import { auditService } from '../services/audit.service'
import type { AuditLogFilters, ExportResult, ExportStatusResponse } from '../types'

// Mock the audit service
vi.mock('../services/audit.service', () => ({
  auditService: {
    requestExport: vi.fn(),
    getExportStatus: vi.fn(),
    getExportDownloadUrl: vi.fn(),
  },
}))

describe('useAuditExport', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
        mutations: {
          retry: false,
        },
      },
    })
    vi.clearAllMocks()
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  const mockFilters: AuditLogFilters = {
    organizationId: 'org-123',
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-01-31T23:59:59Z',
  }

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    expect(result.current.exportStatus).toBeNull()
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
    expect(result.current.downloadUrl).toBeNull()
    expect(result.current.isPolling).toBe(false)
  })

  it('should handle small export with immediate download URL', async () => {
    const mockExportResult: ExportResult = {
      exportId: 'export-123',
      status: 'COMPLETED',
      estimatedRecords: 500,
      downloadUrl: 'https://example.com/download/export-123',
      expiresAt: '2024-01-02T00:00:00Z',
    }

    vi.mocked(auditService.requestExport).mockResolvedValue(mockExportResult)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // Trigger export
    await result.current.exportLogs('CSV')

    await waitFor(() => {
      expect(result.current.downloadUrl).toBe('https://example.com/download/export-123')
      expect(result.current.isPolling).toBe(false)
      expect(result.current.loading).toBe(false)
    })

    expect(auditService.requestExport).toHaveBeenCalledWith(mockFilters, 'CSV')
  })

  it('should start polling for large export', async () => {
    const mockExportResult: ExportResult = {
      exportId: 'export-456',
      status: 'PROCESSING',
      estimatedRecords: 50000,
    }

    const mockStatusResponse: ExportStatusResponse = {
      exportId: 'export-456',
      status: 'PROCESSING',
      progress: 50,
      totalRecords: 50000,
      processedRecords: 25000,
    }

    vi.mocked(auditService.requestExport).mockResolvedValue(mockExportResult)
    vi.mocked(auditService.getExportStatus).mockResolvedValue(mockStatusResponse)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // Trigger export
    await result.current.exportLogs('JSON')

    await waitFor(() => {
      expect(result.current.isPolling).toBe(true)
    })

    expect(auditService.requestExport).toHaveBeenCalledWith(mockFilters, 'JSON')
  })

  it('should stop polling when export completes', async () => {
    const mockExportResult: ExportResult = {
      exportId: 'export-789',
      status: 'PROCESSING',
      estimatedRecords: 50000,
    }

    const mockStatusProcessing: ExportStatusResponse = {
      exportId: 'export-789',
      status: 'PROCESSING',
      progress: 50,
      totalRecords: 50000,
      processedRecords: 25000,
    }

    const mockStatusCompleted: ExportStatusResponse = {
      exportId: 'export-789',
      status: 'COMPLETED',
      progress: 100,
      totalRecords: 50000,
      processedRecords: 50000,
      downloadUrl: 'https://example.com/download/export-789',
      expiresAt: '2024-01-02T00:00:00Z',
    }

    vi.mocked(auditService.requestExport).mockResolvedValue(mockExportResult)
    vi.mocked(auditService.getExportStatus)
      .mockResolvedValueOnce(mockStatusProcessing)
      .mockResolvedValue(mockStatusCompleted)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // Trigger export
    await result.current.exportLogs('CSV')

    await waitFor(() => {
      expect(result.current.isPolling).toBe(true)
    })

    // Wait for polling to complete
    await waitFor(
      () => {
        expect(result.current.isPolling).toBe(false)
        expect(result.current.downloadUrl).toBe('https://example.com/download/export-789')
        expect(result.current.exportStatus?.status).toBe('COMPLETED')
      },
      { timeout: 5000 }
    )
  })

  it('should stop polling when export fails', async () => {
    const mockExportResult: ExportResult = {
      exportId: 'export-fail',
      status: 'PROCESSING',
      estimatedRecords: 50000,
    }

    const mockStatusProcessing: ExportStatusResponse = {
      exportId: 'export-fail',
      status: 'PROCESSING',
      progress: 30,
      totalRecords: 50000,
      processedRecords: 15000,
    }

    const mockStatusFailed: ExportStatusResponse = {
      exportId: 'export-fail',
      status: 'FAILED',
      progress: 30,
      totalRecords: 50000,
      processedRecords: 15000,
      error: 'Export failed due to timeout',
    }

    vi.mocked(auditService.requestExport).mockResolvedValue(mockExportResult)
    vi.mocked(auditService.getExportStatus)
      .mockResolvedValueOnce(mockStatusProcessing)
      .mockResolvedValue(mockStatusFailed)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // Trigger export
    await result.current.exportLogs('JSON')

    await waitFor(() => {
      expect(result.current.isPolling).toBe(true)
    })

    // Wait for polling to stop on failure
    await waitFor(
      () => {
        expect(result.current.isPolling).toBe(false)
        expect(result.current.exportStatus?.status).toBe('FAILED')
        expect(result.current.exportStatus?.error).toBe('Export failed due to timeout')
      },
      { timeout: 5000 }
    )
  })

  it('should handle export request error', async () => {
    const mockError = new Error('Network error')
    vi.mocked(auditService.requestExport).mockRejectedValue(mockError)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // Trigger export
    await expect(result.current.exportLogs('CSV')).rejects.toThrow('Network error')

    await waitFor(() => {
      expect(result.current.error).toBeTruthy()
      expect(result.current.isPolling).toBe(false)
    })
  })

  it('should reset state when triggering new export', async () => {
    const mockExportResult1: ExportResult = {
      exportId: 'export-1',
      status: 'COMPLETED',
      estimatedRecords: 500,
      downloadUrl: 'https://example.com/download/export-1',
      expiresAt: '2024-01-02T00:00:00Z',
    }

    const mockExportResult2: ExportResult = {
      exportId: 'export-2',
      status: 'COMPLETED',
      estimatedRecords: 600,
      downloadUrl: 'https://example.com/download/export-2',
      expiresAt: '2024-01-02T00:00:00Z',
    }

    vi.mocked(auditService.requestExport)
      .mockResolvedValueOnce(mockExportResult1)
      .mockResolvedValueOnce(mockExportResult2)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // First export
    await result.current.exportLogs('CSV')

    await waitFor(() => {
      expect(result.current.downloadUrl).toBe('https://example.com/download/export-1')
    })

    // Second export should reset state
    await result.current.exportLogs('JSON')

    await waitFor(() => {
      expect(result.current.downloadUrl).toBe('https://example.com/download/export-2')
    })
  })

  it('should allow canceling polling', async () => {
    const mockExportResult: ExportResult = {
      exportId: 'export-cancel',
      status: 'PROCESSING',
      estimatedRecords: 50000,
    }

    const mockStatusProcessing: ExportStatusResponse = {
      exportId: 'export-cancel',
      status: 'PROCESSING',
      progress: 50,
      totalRecords: 50000,
      processedRecords: 25000,
    }

    vi.mocked(auditService.requestExport).mockResolvedValue(mockExportResult)
    vi.mocked(auditService.getExportStatus).mockResolvedValue(mockStatusProcessing)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // Trigger export
    await result.current.exportLogs('CSV')

    await waitFor(() => {
      expect(result.current.isPolling).toBe(true)
    })

    // Cancel polling
    result.current.cancelPolling()

    await waitFor(() => {
      expect(result.current.isPolling).toBe(false)
    })
  })

  it('should handle queued status and start polling', async () => {
    const mockExportResult: ExportResult = {
      exportId: 'export-queued',
      status: 'QUEUED',
      estimatedRecords: 100000,
    }

    const mockStatusQueued: ExportStatusResponse = {
      exportId: 'export-queued',
      status: 'QUEUED',
      progress: 0,
      totalRecords: 100000,
      processedRecords: 0,
    }

    vi.mocked(auditService.requestExport).mockResolvedValue(mockExportResult)
    vi.mocked(auditService.getExportStatus).mockResolvedValue(mockStatusQueued)

    const { result } = renderHook(() => useAuditExport(mockFilters), { wrapper })

    // Trigger export
    await result.current.exportLogs('JSON')

    await waitFor(() => {
      expect(result.current.isPolling).toBe(true)
    })

    expect(auditService.requestExport).toHaveBeenCalledWith(mockFilters, 'JSON')
  })
})
