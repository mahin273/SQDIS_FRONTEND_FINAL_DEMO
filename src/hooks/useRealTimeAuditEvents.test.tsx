import { renderHook, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useRealTimeAuditEvents } from './useRealTimeAuditEvents'
import type { AuditLog } from '@/types'

// Mock socket.io-client
const mockSocket = {
  on: vi.fn(),
  emit: vi.fn(),
  connect: vi.fn(),
  disconnect: vi.fn(),
  auth: {},
}

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket),
}))

// Mock API service
vi.mock('@/services/api', () => ({
  getAccessToken: vi.fn(() => {
    // Return a valid JWT token that won't expire
    const payload = {
      sub: 'user-123',
      email: 'test@example.com',
      exp: Math.floor(Date.now() / 1000) + 3600, // Expires in 1 hour
    }
    const encodedPayload = btoa(JSON.stringify(payload))
    return `header.${encodedPayload}.signature`
  }),
  getRefreshToken: vi.fn(() => 'mock-refresh-token'),
  setTokens: vi.fn(),
  clearTokens: vi.fn(),
  api: {
    post: vi.fn(),
  },
}))

describe('useRealTimeAuditEvents', () => {
  const mockOrganizationId = 'org-123'

  beforeEach(() => {
    vi.clearAllMocks()
    // Reset socket event handlers
    mockSocket.on.mockClear()
    mockSocket.emit.mockClear()
    mockSocket.connect.mockClear()
    mockSocket.disconnect.mockClear()
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  it('should initialize with default state', () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: false,
      })
    )

    expect(result.current.events).toEqual([])
    expect(result.current.connected).toBe(false)
    expect(result.current.error).toBe(null)
  })

  it('should connect to WebSocket on mount when autoConnect is true', async () => {
    renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    await waitFor(() => {
      expect(mockSocket.connect).toHaveBeenCalled()
    })
  })

  it('should not connect to WebSocket when autoConnect is false', () => {
    renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: false,
      })
    )

    expect(mockSocket.connect).not.toHaveBeenCalled()
  })

  it('should register event handlers on connection', async () => {
    renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    await waitFor(() => {
      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('connected', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('subscribed', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('connect_error', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('error', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('audit:created', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('audit:security_alert', expect.any(Function))
    })
  })

  it('should update connected state when socket connects', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    // Find and call the 'connect' event handler
    await waitFor(() => {
      const connectHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'connect'
      )?.[1]
      expect(connectHandler).toBeDefined()
      
      act(() => {
        connectHandler()
      })
    })

    expect(result.current.connected).toBe(true)
    expect(result.current.error).toBe(null)
  })

  it('should emit subscribe message after connection confirmation', async () => {
    renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    await waitFor(() => {
      const connectedHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'connected'
      )?.[1]
      expect(connectedHandler).toBeDefined()
      
      act(() => {
        connectedHandler({ message: 'Connected', organizationId: mockOrganizationId })
      })
    })

    expect(mockSocket.emit).toHaveBeenCalledWith('subscribe')
  })

  it('should add new audit events to the events array', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    const mockAuditEvent: AuditLog = {
      id: 'audit-1',
      userId: 'user-1',
      organizationId: mockOrganizationId,
      action: 'CREATE',
      resourceType: 'Team',
      resourceId: 'team-1',
      timestamp: new Date().toISOString(),
      entryHash: 'hash-1',
    }

    await waitFor(() => {
      const auditCreatedHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'audit:created'
      )?.[1]
      expect(auditCreatedHandler).toBeDefined()
      
      act(() => {
        auditCreatedHandler(mockAuditEvent)
      })
    })

    expect(result.current.events).toHaveLength(1)
    expect(result.current.events[0]).toEqual(mockAuditEvent)
  })

  it('should add security alerts to the events array', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    const mockSecurityAlert = {
      type: 'ROLE_ELEVATION',
      auditEntry: {
        id: 'audit-2',
        userId: 'user-2',
        organizationId: mockOrganizationId,
        action: 'ROLE_CHANGE',
        resourceType: 'User',
        resourceId: 'user-2',
      },
      details: { oldRole: 'DEVELOPER', newRole: 'ADMIN' },
      timestamp: new Date().toISOString(),
    }

    await waitFor(() => {
      const securityAlertHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'audit:security_alert'
      )?.[1]
      expect(securityAlertHandler).toBeDefined()
      
      act(() => {
        securityAlertHandler(mockSecurityAlert)
      })
    })

    expect(result.current.events).toHaveLength(1)
    expect(result.current.events[0].severity).toBe('CRITICAL')
    expect(result.current.events[0].metadata?.alertType).toBe('ROLE_ELEVATION')
  })

  it('should limit events to maxEvents', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
        maxEvents: 3,
      })
    )

    await waitFor(() => {
      const auditCreatedHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'audit:created'
      )?.[1]
      expect(auditCreatedHandler).toBeDefined()
      
      // Add 5 events
      act(() => {
        for (let i = 0; i < 5; i++) {
          auditCreatedHandler({
            id: `audit-${i}`,
            userId: 'user-1',
            organizationId: mockOrganizationId,
            action: 'CREATE',
            resourceType: 'Team',
            timestamp: new Date().toISOString(),
            entryHash: `hash-${i}`,
          })
        }
      })
    })

    // Should only keep the last 3 events
    expect(result.current.events).toHaveLength(3)
  })

  it('should pause and resume event streaming', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    const mockAuditEvent: AuditLog = {
      id: 'audit-1',
      userId: 'user-1',
      organizationId: mockOrganizationId,
      action: 'CREATE',
      resourceType: 'Team',
      timestamp: new Date().toISOString(),
      entryHash: 'hash-1',
    }

    // Pause the stream
    act(() => {
      result.current.pause()
    })

    await waitFor(() => {
      const auditCreatedHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'audit:created'
      )?.[1]
      
      // Try to add event while paused
      act(() => {
        auditCreatedHandler(mockAuditEvent)
      })
    })

    // Event should not be added while paused
    expect(result.current.events).toHaveLength(0)

    // Resume the stream
    act(() => {
      result.current.resume()
    })

    await waitFor(() => {
      const auditCreatedHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'audit:created'
      )?.[1]
      
      // Add event after resuming
      act(() => {
        auditCreatedHandler(mockAuditEvent)
      })
    })

    // Event should be added after resuming
    expect(result.current.events).toHaveLength(1)
  })

  it('should clear events', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    const mockAuditEvent: AuditLog = {
      id: 'audit-1',
      userId: 'user-1',
      organizationId: mockOrganizationId,
      action: 'CREATE',
      resourceType: 'Team',
      timestamp: new Date().toISOString(),
      entryHash: 'hash-1',
    }

    await waitFor(() => {
      const auditCreatedHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'audit:created'
      )?.[1]
      
      act(() => {
        auditCreatedHandler(mockAuditEvent)
      })
    })

    expect(result.current.events).toHaveLength(1)

    // Clear events
    act(() => {
      result.current.clearEvents()
    })

    expect(result.current.events).toHaveLength(0)
  })

  it('should disconnect on unmount', async () => {
    const { unmount } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    await waitFor(() => {
      expect(mockSocket.connect).toHaveBeenCalled()
    })

    unmount()

    expect(mockSocket.emit).toHaveBeenCalledWith('unsubscribe')
    expect(mockSocket.disconnect).toHaveBeenCalled()
  })

  it('should handle connection errors', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    await waitFor(() => {
      const errorHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'connect_error'
      )?.[1]
      expect(errorHandler).toBeDefined()
      
      act(() => {
        errorHandler(new Error('Connection failed'))
      })
    })

    expect(result.current.error).toBe('Connection failed')
    expect(result.current.connected).toBe(false)
  })

  it('should handle server errors', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    await waitFor(() => {
      const errorHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'error'
      )?.[1]
      expect(errorHandler).toBeDefined()
      
      act(() => {
        errorHandler({ message: 'Insufficient permissions', code: 'INSUFFICIENT_PERMISSIONS' })
      })
    })

    expect(result.current.error).toBe('Insufficient permissions')
  })

  it('should update connected state on disconnect', async () => {
    const { result } = renderHook(() =>
      useRealTimeAuditEvents({
        organizationId: mockOrganizationId,
        autoConnect: true,
      })
    )

    // First connect
    await waitFor(() => {
      const connectHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'connect'
      )?.[1]
      
      act(() => {
        connectHandler()
      })
    })

    expect(result.current.connected).toBe(true)

    // Then disconnect
    await waitFor(() => {
      const disconnectHandler = mockSocket.on.mock.calls.find(
        (call) => call[0] === 'disconnect'
      )?.[1]
      
      act(() => {
        disconnectHandler()
      })
    })

    expect(result.current.connected).toBe(false)
  })
})
