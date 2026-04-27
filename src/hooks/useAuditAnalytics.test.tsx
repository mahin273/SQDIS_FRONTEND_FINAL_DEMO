import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAuditAnalytics } from './useAuditAnalytics'
import { auditService } from '../services/audit.service'

// Mock the audit service
vi.mock('../services/audit.service', () => ({
  auditService: {
    getActionCounts: vi.fn(),
    getActiveUsers: vi.fn(),
    getFailedPermissions: vi.fn(),
    getActionTimeline: vi.fn(),
    getTopResources: vi.fn(),
  },
}))

describe('useAuditAnalytics', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    })
    vi.clearAllMocks()
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  it('should fetch all analytics data for the specified date range', async () => {
    const startDate = new Date('2024-01-01')
    const endDate = new Date('2024-01-31')

    const mockActionCounts = { CREATE: 10, UPDATE: 5, DELETE: 2 }
    const mockActiveUsers = [
      { userId: 'user-1', userName: 'John Doe', actionCount: 15, lastActivity: '2024-01-31T12:00:00Z' },
    ]
    const mockFailedPermissions = [
      { userId: 'user-2', userName: 'Jane Smith', failedAttempts: 3, mostCommonAction: 'DELETE', lastAttempt: '2024-01-30T10:00:00Z' },
    ]
    const mockTimeline = [
      { timestamp: '2024-01-01T00:00:00Z', actionCount: 10, actionBreakdown: { CREATE: 5, UPDATE: 5 } },
    ]
    const mockTopResources = [
      { resourceType: 'Team', resourceId: 'team-1', accessCount: 20, uniqueUsers: 5 },
    ]

    vi.mocked(auditService.getActionCounts).mockResolvedValue(mockActionCounts)
    vi.mocked(auditService.getActiveUsers).mockResolvedValue(mockActiveUsers)
    vi.mocked(auditService.getFailedPermissions).mockResolvedValue(mockFailedPermissions)
    vi.mocked(auditService.getActionTimeline).mockResolvedValue(mockTimeline)
    vi.mocked(auditService.getTopResources).mockResolvedValue(mockTopResources)

    const { result } = renderHook(
      () => useAuditAnalytics({ startDate, endDate }),
      { wrapper }
    )

    // Initially loading
    expect(result.current.loading).toBe(true)

    // Wait for data to load
    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    // Verify all data is fetched
    expect(result.current.actionCounts).toEqual(mockActionCounts)
    expect(result.current.activeUsers).toEqual(mockActiveUsers)
    expect(result.current.failedPermissions).toEqual(mockFailedPermissions)
    expect(result.current.timeline).toEqual(mockTimeline)
    expect(result.current.topResources).toEqual(mockTopResources)
    expect(result.current.error).toBeNull()

    // Verify service methods were called with correct parameters
    expect(auditService.getActionCounts).toHaveBeenCalledWith(startDate, endDate)
    expect(auditService.getActiveUsers).toHaveBeenCalledWith(startDate, endDate, 10)
    expect(auditService.getFailedPermissions).toHaveBeenCalledWith(startDate, endDate)
    expect(auditService.getActionTimeline).toHaveBeenCalledWith(startDate, endDate, 'day')
    expect(auditService.getTopResources).toHaveBeenCalledWith(startDate, endDate, 10)
  })

  it('should handle loading state correctly', async () => {
    const startDate = new Date('2024-01-01')
    const endDate = new Date('2024-01-31')

    // Mock delayed responses
    vi.mocked(auditService.getActionCounts).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({}), 100))
    )
    vi.mocked(auditService.getActiveUsers).mockResolvedValue([])
    vi.mocked(auditService.getFailedPermissions).mockResolvedValue([])
    vi.mocked(auditService.getActionTimeline).mockResolvedValue([])
    vi.mocked(auditService.getTopResources).mockResolvedValue([])

    const { result } = renderHook(
      () => useAuditAnalytics({ startDate, endDate }),
      { wrapper }
    )

    // Should be loading initially
    expect(result.current.loading).toBe(true)

    // Wait for loading to complete
    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })
  })

  it('should handle errors correctly', async () => {
    const startDate = new Date('2024-01-01')
    const endDate = new Date('2024-01-31')

    const mockError = new Error('Failed to fetch analytics')

    vi.mocked(auditService.getActionCounts).mockRejectedValue(mockError)
    vi.mocked(auditService.getActiveUsers).mockResolvedValue([])
    vi.mocked(auditService.getFailedPermissions).mockResolvedValue([])
    vi.mocked(auditService.getActionTimeline).mockResolvedValue([])
    vi.mocked(auditService.getTopResources).mockResolvedValue([])

    const { result } = renderHook(
      () => useAuditAnalytics({ startDate, endDate }),
      { wrapper }
    )

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.error).toEqual(mockError)
  })

  it('should use custom limits and granularity when provided', async () => {
    const startDate = new Date('2024-01-01')
    const endDate = new Date('2024-01-31')

    vi.mocked(auditService.getActionCounts).mockResolvedValue({})
    vi.mocked(auditService.getActiveUsers).mockResolvedValue([])
    vi.mocked(auditService.getFailedPermissions).mockResolvedValue([])
    vi.mocked(auditService.getActionTimeline).mockResolvedValue([])
    vi.mocked(auditService.getTopResources).mockResolvedValue([])

    renderHook(
      () =>
        useAuditAnalytics({
          startDate,
          endDate,
          activeUsersLimit: 20,
          topResourcesLimit: 15,
          timelineGranularity: 'week',
        }),
      { wrapper }
    )

    await waitFor(() => {
      expect(auditService.getActiveUsers).toHaveBeenCalledWith(startDate, endDate, 20)
      expect(auditService.getTopResources).toHaveBeenCalledWith(startDate, endDate, 15)
      expect(auditService.getActionTimeline).toHaveBeenCalledWith(startDate, endDate, 'week')
    })
  })

  it('should provide a refetch function that refetches all data', async () => {
    const startDate = new Date('2024-01-01')
    const endDate = new Date('2024-01-31')

    vi.mocked(auditService.getActionCounts).mockResolvedValue({})
    vi.mocked(auditService.getActiveUsers).mockResolvedValue([])
    vi.mocked(auditService.getFailedPermissions).mockResolvedValue([])
    vi.mocked(auditService.getActionTimeline).mockResolvedValue([])
    vi.mocked(auditService.getTopResources).mockResolvedValue([])

    const { result } = renderHook(
      () => useAuditAnalytics({ startDate, endDate }),
      { wrapper }
    )

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    // Clear mock call history
    vi.clearAllMocks()

    // Call refetch
    result.current.refetch()

    // Wait for refetch to complete
    await waitFor(() => {
      expect(auditService.getActionCounts).toHaveBeenCalledTimes(1)
      expect(auditService.getActiveUsers).toHaveBeenCalledTimes(1)
      expect(auditService.getFailedPermissions).toHaveBeenCalledTimes(1)
      expect(auditService.getActionTimeline).toHaveBeenCalledTimes(1)
      expect(auditService.getTopResources).toHaveBeenCalledTimes(1)
    })
  })

  it('should return empty defaults when data is not yet loaded', () => {
    const startDate = new Date('2024-01-01')
    const endDate = new Date('2024-01-31')

    vi.mocked(auditService.getActionCounts).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    )
    vi.mocked(auditService.getActiveUsers).mockImplementation(
      () => new Promise(() => {})
    )
    vi.mocked(auditService.getFailedPermissions).mockImplementation(
      () => new Promise(() => {})
    )
    vi.mocked(auditService.getActionTimeline).mockImplementation(
      () => new Promise(() => {})
    )
    vi.mocked(auditService.getTopResources).mockImplementation(
      () => new Promise(() => {})
    )

    const { result } = renderHook(
      () => useAuditAnalytics({ startDate, endDate }),
      { wrapper }
    )

    expect(result.current.actionCounts).toEqual({})
    expect(result.current.activeUsers).toEqual([])
    expect(result.current.failedPermissions).toEqual([])
    expect(result.current.timeline).toEqual([])
    expect(result.current.topResources).toEqual([])
    expect(result.current.loading).toBe(true)
    expect(result.current.error).toBeNull()
  })
})
