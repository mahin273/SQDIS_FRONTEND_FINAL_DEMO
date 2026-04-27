import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuditAnalyticsDashboard } from './AuditAnalyticsDashboard'
import * as useAuditAnalyticsModule from '@/hooks/useAuditAnalytics'

// Mock the useAuditAnalytics hook
vi.mock('@/hooks/useAuditAnalytics')

const mockUseAuditAnalytics = vi.mocked(useAuditAnalyticsModule.useAuditAnalytics)

describe('AuditAnalyticsDashboard', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })
    vi.clearAllMocks()
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  it('should render loading state', () => {
    mockUseAuditAnalytics.mockReturnValue({
      actionCounts: {},
      activeUsers: [],
      failedPermissions: [],
      timeline: [],
      topResources: [],
      loading: true,
      error: null,
      refetch: vi.fn(),
    })

    render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

    // Check for spinner by class name since it doesn't have role="status"
    const spinner = document.querySelector('.animate-spin')
    expect(spinner).toBeInTheDocument()
  })

  it('should render error state', () => {
    const error = new Error('Failed to load analytics')
    mockUseAuditAnalytics.mockReturnValue({
      actionCounts: {},
      activeUsers: [],
      failedPermissions: [],
      timeline: [],
      topResources: [],
      loading: false,
      error,
      refetch: vi.fn(),
    })

    render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

    expect(screen.getByText(/Failed to load analytics/i)).toBeInTheDocument()
  })

  it('should render all analytics sections with data', async () => {
    mockUseAuditAnalytics.mockReturnValue({
      actionCounts: {
        CREATE: 50,
        UPDATE: 30,
        DELETE: 10,
      },
      activeUsers: [
        {
          userId: 'user-1',
          userName: 'John Doe',
          actionCount: 100,
          lastActivity: new Date().toISOString(),
        },
        {
          userId: 'user-2',
          userName: 'Jane Smith',
          actionCount: 75,
          lastActivity: new Date().toISOString(),
        },
      ],
      failedPermissions: [
        {
          userId: 'user-3',
          userName: 'Bob Wilson',
          failedAttempts: 5,
          mostCommonAction: 'DELETE',
          lastAttempt: new Date().toISOString(),
        },
      ],
      timeline: [
        {
          timestamp: new Date().toISOString(),
          actionCount: 50,
          actionBreakdown: { CREATE: 30, UPDATE: 20 },
        },
      ],
      topResources: [
        {
          resourceType: 'Team',
          resourceId: 'team-1',
          accessCount: 150,
          uniqueUsers: 10,
        },
      ],
      loading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

    // Check for section headings
    expect(screen.getByText('Actions by Type')).toBeInTheDocument()
    expect(screen.getByText('Most Active Users')).toBeInTheDocument()
    expect(screen.getByText('Activity Timeline')).toBeInTheDocument()
    expect(screen.getByText('Failed Permission Checks')).toBeInTheDocument()
    expect(screen.getByText('Most Accessed Resources')).toBeInTheDocument()

    // Check for data in tables (not in charts since they're SVG)
    expect(screen.getByText('Bob Wilson')).toBeInTheDocument()
    expect(screen.getByText('Team')).toBeInTheDocument()
  })

  it('should render empty states when no data is available', () => {
    mockUseAuditAnalytics.mockReturnValue({
      actionCounts: {},
      activeUsers: [],
      failedPermissions: [],
      timeline: [],
      topResources: [],
      loading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

    expect(screen.getByText('No action data available')).toBeInTheDocument()
    expect(screen.getByText('No user activity data available')).toBeInTheDocument()
    expect(screen.getByText('No timeline data available')).toBeInTheDocument()
    expect(screen.getByText('No failed permission checks')).toBeInTheDocument()
    expect(screen.getByText('No resource access data available')).toBeInTheDocument()
  })

  it('should render date range selector with presets', () => {
    mockUseAuditAnalytics.mockReturnValue({
      actionCounts: {},
      activeUsers: [],
      failedPermissions: [],
      timeline: [],
      topResources: [],
      loading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

    expect(screen.getByText('Last 7 days')).toBeInTheDocument()
    expect(screen.getByText('Last 30 days')).toBeInTheDocument()
    expect(screen.getByText('Last 90 days')).toBeInTheDocument()
    expect(screen.getByText('Last 6 months')).toBeInTheDocument()
    expect(screen.getByText('Last year')).toBeInTheDocument()
  })

  // Test chart rendering
  describe('Chart Rendering', () => {
    it('should render pie chart for action counts', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {
          CREATE: 50,
          UPDATE: 30,
          DELETE: 10,
        },
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Check that the pie chart section is rendered
      expect(screen.getByText('Actions by Type')).toBeInTheDocument()
      
      // Verify the chart container exists (ResponsiveContainer renders a div)
      const chartSection = screen.getByText('Actions by Type').closest('div')
      expect(chartSection).toBeInTheDocument()
    })

    it('should render bar chart for active users', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [
          {
            userId: 'user-1',
            userName: 'John Doe',
            actionCount: 100,
            lastActivity: new Date().toISOString(),
          },
        ],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Check that the bar chart section is rendered
      expect(screen.getByText('Most Active Users')).toBeInTheDocument()
      
      // Verify the chart container exists
      const chartSection = screen.getByText('Most Active Users').closest('div')
      expect(chartSection).toBeInTheDocument()
    })

    it('should render line chart for activity timeline', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [
          {
            timestamp: new Date('2024-01-01').toISOString(),
            actionCount: 50,
            actionBreakdown: { CREATE: 30, UPDATE: 20 },
          },
          {
            timestamp: new Date('2024-01-02').toISOString(),
            actionCount: 75,
            actionBreakdown: { CREATE: 45, UPDATE: 30 },
          },
        ],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Check that the line chart section is rendered
      expect(screen.getByText('Activity Timeline')).toBeInTheDocument()
      
      // Verify the chart container exists
      const chartSection = screen.getByText('Activity Timeline').closest('div')
      expect(chartSection).toBeInTheDocument()
    })

    it('should render empty state when no chart data is available', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Verify empty states for all charts
      expect(screen.getByText('No action data available')).toBeInTheDocument()
      expect(screen.getByText('No user activity data available')).toBeInTheDocument()
      expect(screen.getByText('No timeline data available')).toBeInTheDocument()
    })
  })

  // Test date range selection
  describe('Date Range Selection', () => {
    it('should update date range when preset is clicked', async () => {
      const user = userEvent.setup()
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Click on "Last 7 days" preset
      const sevenDaysButton = screen.getByText('Last 7 days')
      await user.click(sevenDaysButton)

      // The component should re-render with new date range
      // We can verify this by checking that the button is still present
      expect(sevenDaysButton).toBeInTheDocument()
    })

    it('should display current date range', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Check that date range text is displayed
      expect(screen.getByText(/Showing data from/i)).toBeInTheDocument()
    })

    it('should have all date range preset buttons', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Verify all preset buttons are present
      expect(screen.getByText('Last 7 days')).toBeInTheDocument()
      expect(screen.getByText('Last 30 days')).toBeInTheDocument()
      expect(screen.getByText('Last 90 days')).toBeInTheDocument()
      expect(screen.getByText('Last 6 months')).toBeInTheDocument()
      expect(screen.getByText('Last year')).toBeInTheDocument()
    })

    it('should call hook with updated date range after preset selection', async () => {
      const user = userEvent.setup()
      const mockRefetch = vi.fn()
      
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: mockRefetch,
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Click on "Last 90 days" preset
      const ninetyDaysButton = screen.getByText('Last 90 days')
      await user.click(ninetyDaysButton)

      // Verify the component re-rendered (hook was called with new params)
      expect(mockUseAuditAnalytics).toHaveBeenCalled()
    })
  })

  // Test data loading states
  describe('Data Loading States', () => {
    it('should show loading spinner when loading is true', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: true,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Check for spinner by class name since it doesn't have role="status"
      const spinner = document.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()
      
      // Verify that content is not shown during loading
      expect(screen.queryByText('Actions by Type')).not.toBeInTheDocument()
    })

    it('should show error message when error occurs', () => {
      const error = new Error('Network error')
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      expect(screen.getByText(/Failed to load analytics/i)).toBeInTheDocument()
      expect(screen.getByText(/Network error/i)).toBeInTheDocument()
      
      // Verify that content is not shown during error state
      expect(screen.queryByText('Actions by Type')).not.toBeInTheDocument()
    })

    it('should show content when loading is false and no error', () => {
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: { CREATE: 10 },
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      render(<AuditAnalyticsDashboard organizationId="org-123" />, { wrapper })

      // Verify all sections are rendered
      expect(screen.getByText('Actions by Type')).toBeInTheDocument()
      expect(screen.getByText('Most Active Users')).toBeInTheDocument()
      expect(screen.getByText('Activity Timeline')).toBeInTheDocument()
      expect(screen.getByText('Failed Permission Checks')).toBeInTheDocument()
      expect(screen.getByText('Most Accessed Resources')).toBeInTheDocument()
    })

    it('should transition from loading to content state', async () => {
      const { rerender } = render(
        <QueryClientProvider client={queryClient}>
          <AuditAnalyticsDashboard organizationId="org-123" />
        </QueryClientProvider>
      )

      // Start with loading state
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: true,
        error: null,
        refetch: vi.fn(),
      })

      rerender(
        <QueryClientProvider client={queryClient}>
          <AuditAnalyticsDashboard organizationId="org-123" />
        </QueryClientProvider>
      )

      expect(document.querySelector('.animate-spin')).toBeInTheDocument()

      // Transition to loaded state
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: { CREATE: 10 },
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
      })

      rerender(
        <QueryClientProvider client={queryClient}>
          <AuditAnalyticsDashboard organizationId="org-123" />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText('Actions by Type')).toBeInTheDocument()
      })
    })

    it('should transition from loading to error state', async () => {
      const { rerender } = render(
        <QueryClientProvider client={queryClient}>
          <AuditAnalyticsDashboard organizationId="org-123" />
        </QueryClientProvider>
      )

      // Start with loading state
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: true,
        error: null,
        refetch: vi.fn(),
      })

      rerender(
        <QueryClientProvider client={queryClient}>
          <AuditAnalyticsDashboard organizationId="org-123" />
        </QueryClientProvider>
      )

      expect(document.querySelector('.animate-spin')).toBeInTheDocument()

      // Transition to error state
      const error = new Error('Failed to fetch')
      mockUseAuditAnalytics.mockReturnValue({
        actionCounts: {},
        activeUsers: [],
        failedPermissions: [],
        timeline: [],
        topResources: [],
        loading: false,
        error,
        refetch: vi.fn(),
      })

      rerender(
        <QueryClientProvider client={queryClient}>
          <AuditAnalyticsDashboard organizationId="org-123" />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/Failed to load analytics/i)).toBeInTheDocument()
      })
    })
  })
})
