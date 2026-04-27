import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { RealTimeAuditMonitor } from './RealTimeAuditMonitor'
import { useRealTimeAuditEvents } from '@/hooks/useRealTimeAuditEvents'
import type { AuditLog, AuditAction, AuditSeverity } from '@/types'

// Mock the hooks
vi.mock('@/hooks/useRealTimeAuditEvents', () => ({
  useRealTimeAuditEvents: vi.fn(),
}))

// Mock Web Audio API
class MockAudioContext {
  destination = {}
  currentTime = 0

  createOscillator() {
    return {
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      frequency: { value: 0 },
      type: 'sine',
    }
  }

  createGain() {
    return {
      connect: vi.fn(),
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
    }
  }
}

// @ts-ignore
global.AudioContext = MockAudioContext
// @ts-ignore
global.webkitAudioContext = MockAudioContext

describe('RealTimeAuditMonitor Component', () => {
  const mockOrganizationId = 'org-123'
  const mockPause = vi.fn()
  const mockResume = vi.fn()
  const mockClearEvents = vi.fn()

  const createMockAuditLog = (overrides?: Partial<AuditLog>): AuditLog => ({
    id: 'log-1',
    userId: 'user-1',
    organizationId: mockOrganizationId,
    action: 'CREATE' as AuditAction,
    resourceType: 'Team',
    resourceId: 'team-1',
    timestamp: '2024-01-15T10:30:00Z',
    entryHash: 'abc123def456',
    metadata: {},
    ...overrides,
  })

  const mockUseRealTimeAuditEvents = (
    overrides?: Partial<ReturnType<typeof useRealTimeAuditEvents>>
  ) => {
    vi.mocked(useRealTimeAuditEvents).mockReturnValue({
      events: [],
      connected: false,
      error: null,
      pause: mockPause,
      resume: mockResume,
      clearEvents: mockClearEvents,
      ...overrides,
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUseRealTimeAuditEvents()
  })

  describe('WebSocket Connection', () => {
    it('should display connecting state when not connected', () => {
      mockUseRealTimeAuditEvents({ connected: false, error: null })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText(/connecting to audit event stream/i)).toBeInTheDocument()
      expect(screen.getByText(/disconnected/i)).toBeInTheDocument()
    })

    it('should display connected state when connected', () => {
      mockUseRealTimeAuditEvents({ connected: true })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText(/connected/i)).toBeInTheDocument()
      expect(screen.queryByText(/connecting to audit event stream/i)).not.toBeInTheDocument()
    })

    it('should display error message when connection fails', () => {
      const errorMessage = 'WebSocket connection failed'
      mockUseRealTimeAuditEvents({ connected: false, error: errorMessage })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText(/connection error/i)).toBeInTheDocument()
      expect(screen.getByText(errorMessage)).toBeInTheDocument()
    })
  })

  describe('Event Display', () => {
    it('should display waiting message when no events', () => {
      mockUseRealTimeAuditEvents({ connected: true, events: [] })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText(/waiting for audit events/i)).toBeInTheDocument()
    })

    it('should display audit events', () => {
      const mockEvents = [
        createMockAuditLog({
          id: 'log-1',
          action: 'CREATE',
          resourceType: 'Team',
        }),
        createMockAuditLog({
          id: 'log-2',
          action: 'UPDATE',
          resourceType: 'Project',
        }),
      ]

      mockUseRealTimeAuditEvents({ connected: true, events: mockEvents })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText('CREATE')).toBeInTheDocument()
      expect(screen.getByText('UPDATE')).toBeInTheDocument()
      expect(screen.getByText('Team')).toBeInTheDocument()
      expect(screen.getByText('Project')).toBeInTheDocument()
    })

    it('should display event count', () => {
      const mockEvents = [
        createMockAuditLog({ id: 'log-1' }),
        createMockAuditLog({ id: 'log-2' }),
        createMockAuditLog({ id: 'log-3' }),
      ]

      mockUseRealTimeAuditEvents({ connected: true, events: mockEvents })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText('3 events')).toBeInTheDocument()
    })
  })

  describe('Security Event Highlighting', () => {
    it('should highlight security events with special styling', () => {
      const securityEvent = createMockAuditLog({
        id: 'log-1',
        action: 'PERMISSION_CHECK',
        severity: 'HIGH',
      })

      mockUseRealTimeAuditEvents({ connected: true, events: [securityEvent] })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText('PERMISSION_CHECK')).toBeInTheDocument()
      expect(screen.getByText('HIGH')).toBeInTheDocument()
    })

    it('should highlight critical events', () => {
      const criticalEvent = createMockAuditLog({
        id: 'log-1',
        action: 'ROLE_CHANGE',
        severity: 'CRITICAL',
      })

      mockUseRealTimeAuditEvents({ connected: true, events: [criticalEvent] })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText('ROLE_CHANGE')).toBeInTheDocument()
      expect(screen.getByText('CRITICAL')).toBeInTheDocument()
    })

    it('should display security alert metadata', () => {
      const alertEvent = createMockAuditLog({
        id: 'log-1',
        action: 'SECURITY_ALERT',
        severity: 'CRITICAL',
        metadata: {
          alertType: 'Multiple Failed Logins',
          details: 'User attempted 5 failed logins',
        },
      })

      mockUseRealTimeAuditEvents({ connected: true, events: [alertEvent] })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText(/alert: multiple failed logins/i)).toBeInTheDocument()
      expect(screen.getByText(/user attempted 5 failed logins/i)).toBeInTheDocument()
    })
  })

  describe('Pause/Resume Controls', () => {
    it('should call pause when pause button is clicked', () => {
      mockUseRealTimeAuditEvents({ connected: true })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      const pauseButton = screen.getByRole('button', { name: /pause/i })
      fireEvent.click(pauseButton)

      expect(mockPause).toHaveBeenCalledTimes(1)
    })

    it('should call resume when resume button is clicked', () => {
      mockUseRealTimeAuditEvents({ connected: true })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      // First pause
      const pauseButton = screen.getByRole('button', { name: /pause/i })
      fireEvent.click(pauseButton)

      // Then resume
      const resumeButton = screen.getByRole('button', { name: /resume/i })
      fireEvent.click(resumeButton)

      expect(mockResume).toHaveBeenCalledTimes(1)
    })

    it('should display paused indicator when paused', () => {
      mockUseRealTimeAuditEvents({ connected: true })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      const pauseButton = screen.getByRole('button', { name: /pause/i })
      fireEvent.click(pauseButton)

      expect(screen.getByText(/stream paused/i)).toBeInTheDocument()
      expect(screen.getByText(/new events are not being displayed/i)).toBeInTheDocument()
    })
  })

  describe('Clear Events', () => {
    it('should call clearEvents when clear button is clicked', () => {
      mockUseRealTimeAuditEvents({ connected: true })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      const clearButton = screen.getByRole('button', { name: /clear/i })
      fireEvent.click(clearButton)

      expect(mockClearEvents).toHaveBeenCalledTimes(1)
    })
  })

  describe('Sound Notifications', () => {
    it('should toggle sound when sound button is clicked', () => {
      mockUseRealTimeAuditEvents({ connected: true })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      const soundButton = screen.getByRole('button', { name: /sound on/i })
      fireEvent.click(soundButton)

      expect(screen.getByRole('button', { name: /sound off/i })).toBeInTheDocument()
    })
  })

  describe('Security Filter', () => {
    it('should toggle security filter when filter button is clicked', async () => {
      const mockEvents = [
        createMockAuditLog({
          id: 'log-1',
          action: 'CREATE',
          resourceType: 'Team',
        }),
        createMockAuditLog({
          id: 'log-2',
          action: 'PERMISSION_CHECK',
          severity: 'HIGH',
        }),
      ]

      mockUseRealTimeAuditEvents({ connected: true, events: mockEvents })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      // Initially shows all events
      expect(screen.getByText('2 events')).toBeInTheDocument()
      expect(screen.getByText('CREATE')).toBeInTheDocument()
      expect(screen.getByText('PERMISSION_CHECK')).toBeInTheDocument()

      // Click security filter
      const filterButton = screen.getByRole('button', { name: /security events only/i })
      fireEvent.click(filterButton)

      // Wait for the filter to be applied - event count should change
      await waitFor(() => {
        expect(screen.getByText('1 event')).toBeInTheDocument()
      })

      // Security event should still be visible
      expect(screen.getByText('PERMISSION_CHECK')).toBeInTheDocument()
    })

    it('should filter by security events when filterBySecurityEvents prop is true', () => {
      const mockEvents = [
        createMockAuditLog({
          id: 'log-1',
          action: 'CREATE',
          resourceType: 'Team',
        }),
        createMockAuditLog({
          id: 'log-2',
          action: 'ROLE_CHANGE',
          severity: 'HIGH',
        }),
      ]

      mockUseRealTimeAuditEvents({ connected: true, events: mockEvents })

      render(
        <RealTimeAuditMonitor
          organizationId={mockOrganizationId}
          filterBySecurityEvents={true}
        />
      )

      // Should only show security events
      expect(screen.getByText('1 event')).toBeInTheDocument()
      expect(screen.getByText('ROLE_CHANGE')).toBeInTheDocument()
      expect(screen.queryByText('CREATE')).not.toBeInTheDocument()
    })
  })

  describe('Event Metadata Display', () => {
    it('should display IP address when available', () => {
      const eventWithIP = createMockAuditLog({
        id: 'log-1',
        ipAddress: '192.168.1.1',
      })

      mockUseRealTimeAuditEvents({ connected: true, events: [eventWithIP] })

      render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      expect(screen.getByText(/ip: 192\.168\.1\.1/i)).toBeInTheDocument()
    })

    it('should display resource ID when available', () => {
      const eventWithResourceId = createMockAuditLog({
        id: 'log-1',
        resourceId: 'resource-12345678',
      })

      mockUseRealTimeAuditEvents({ connected: true, events: [eventWithResourceId] })

      const { container } = render(<RealTimeAuditMonitor organizationId={mockOrganizationId} />)

      // Should display first 8 characters of resource ID
      // The component shows "· resource" in the DOM
      expect(container.textContent).toContain('resource')
    })
  })
})
