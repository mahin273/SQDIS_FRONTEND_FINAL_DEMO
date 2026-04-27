import { useEffect, useRef, useCallback, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { getAccessToken, getRefreshToken, setTokens, clearTokens, api } from '@/services/api'
import type { AuditLog } from '@/types'

interface UseRealTimeAuditEventsOptions {
  organizationId: string
  autoConnect?: boolean
  maxEvents?: number
}

interface UseRealTimeAuditEventsResult {
  events: AuditLog[]
  connected: boolean
  error: string | null
  pause: () => void
  resume: () => void
  clearEvents: () => void
}

interface SecurityAlertPayload {
  type: string
  auditEntry: Partial<AuditLog>
  details: any
  timestamp: string
}

/**
 * Check if JWT token is expired
 */
function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    // Add 30 second buffer to avoid edge cases
    return payload.exp * 1000 < Date.now() + 30000
  } catch {
    return true
  }
}

/**
 * Refresh the access token if expired
 */
async function ensureFreshToken(): Promise<string | null> {
  let token = getAccessToken()
  
  if (!token) return null
  
  // Check if token is expired or about to expire
  if (isTokenExpired(token)) {
    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      clearTokens()
      return null
    }
    
    try {
      const response = await api.post('/auth/refresh', { refreshToken })
      const { accessToken: newAccess, refreshToken: newRefresh } = response.data
      setTokens(newAccess, newRefresh)
      token = newAccess
      console.debug('[AuditEvents] Token refreshed successfully')
    } catch (error) {
      console.error('[AuditEvents] Token refresh failed:', error)
      clearTokens()
      return null
    }
  }
  
  return token
}

/**
 * Hook for real-time audit event streaming via WebSocket
 * 
 * Connects to the /audit-events namespace and streams audit events
 * filtered by organization. Supports pause/resume controls and
 * automatic reconnection with token refresh.
 * 
 * Requirements: 13.2, 13.3
 * 
 * @param options - Configuration options
 * @returns Real-time audit events, connection state, and control functions
 */
export function useRealTimeAuditEvents(
  options: UseRealTimeAuditEventsOptions
): UseRealTimeAuditEventsResult {
  const {
    organizationId,
    autoConnect = true,
    maxEvents = 100,
  } = options

  const socketRef = useRef<Socket | null>(null)
  const [events, setEvents] = useState<AuditLog[]>([])
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(paused)

  // Keep pausedRef in sync with paused state
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  /**
   * Connect to the audit events WebSocket
   */
  const connect = useCallback(async () => {
    // Ensure we have a fresh token before connecting
    const token = await ensureFreshToken()
    if (!token) {
      setError('No valid authentication token')
      return
    }

    // Use relative URL to leverage Vite's proxy, or fall back to VITE_WS_URL
    const wsUrl = import.meta.env.VITE_WS_URL || ''

    // Create socket connection to /audit-events namespace
    const socket = io(`${wsUrl}/audit-events`, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      autoConnect: false,
      path: '/socket.io',
    })

    socketRef.current = socket

    // Connection event handlers
    socket.on('connect', () => {
      console.log('[AuditEvents] Connected to audit events stream')
      setConnected(true)
      setError(null)
    })

    socket.on('connected', (data: { message: string; organizationId: string }) => {
      console.log('[AuditEvents] Connection confirmed:', data)
      // Automatically subscribe to audit events
      socket.emit('subscribe')
    })

    socket.on('subscribed', (data: { message: string; organizationId: string }) => {
      console.log('[AuditEvents] Subscribed to audit events:', data)
    })

    socket.on('disconnect', () => {
      console.log('[AuditEvents] Disconnected from audit events stream')
      setConnected(false)
    })

    socket.on('connect_error', async (err: Error) => {
      console.error('[AuditEvents] Connection error:', err.message)
      
      // If auth error, try to refresh token and reconnect
      if (err.message.includes('jwt') || err.message.includes('token') || err.message.includes('auth')) {
        console.debug('[AuditEvents] Auth error, attempting token refresh...')
        const newToken = await ensureFreshToken()
        if (newToken && socketRef.current) {
          socketRef.current.auth = { token: newToken }
          socketRef.current.connect()
          return
        }
      }
      
      setError(err.message)
      setConnected(false)
    })

    socket.on('error', (data: { message: string; code: string }) => {
      console.error('[AuditEvents] Server error:', data)
      setError(data.message)
    })

    // Audit event handlers
    socket.on('audit:created', (auditEvent: AuditLog) => {
      console.log('[AuditEvents] Received audit event:', auditEvent)
      
      if (!pausedRef.current) {
        setEvents((prev) => {
          const newEvents = [auditEvent, ...prev]
          // Limit to maxEvents
          return newEvents.slice(0, maxEvents)
        })
      }
    })

    socket.on('audit:security_alert', (alertPayload: SecurityAlertPayload) => {
      console.warn('[AuditEvents] Security alert:', alertPayload)
      
      if (!pausedRef.current) {
        // Convert security alert to audit log format
        const auditEvent: AuditLog = {
          id: alertPayload.auditEntry.id || '',
          userId: alertPayload.auditEntry.userId || '',
          organizationId: alertPayload.auditEntry.organizationId || organizationId,
          action: alertPayload.auditEntry.action || 'SECURITY_ALERT',
          resourceType: alertPayload.auditEntry.resourceType || 'SecurityAlert',
          resourceId: alertPayload.auditEntry.resourceId,
          timestamp: alertPayload.timestamp,
          severity: 'CRITICAL',
          metadata: {
            alertType: alertPayload.type,
            details: alertPayload.details,
          },
          entryHash: '',
        }
        
        setEvents((prev) => {
          const newEvents = [auditEvent, ...prev]
          return newEvents.slice(0, maxEvents)
        })
      }
    })

    // Connect the socket
    socket.connect()
  }, [organizationId, maxEvents])

  /**
   * Disconnect from the audit events WebSocket
   */
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('unsubscribe')
      socketRef.current.disconnect()
      socketRef.current = null
    }
    setConnected(false)
  }, [])

  /**
   * Pause receiving new events (connection stays active)
   */
  const pause = useCallback(() => {
    console.log('[AuditEvents] Pausing event stream')
    setPaused(true)
  }, [])

  /**
   * Resume receiving new events
   */
  const resume = useCallback(() => {
    console.log('[AuditEvents] Resuming event stream')
    setPaused(false)
  }, [])

  /**
   * Clear all accumulated events
   */
  const clearEvents = useCallback(() => {
    setEvents([])
  }, [])

  // Auto-connect on mount if enabled
  useEffect(() => {
    if (autoConnect) {
      connect()
    }

    return () => {
      disconnect()
    }
  }, [autoConnect, connect, disconnect])

  return {
    events,
    connected,
    error,
    pause,
    resume,
    clearEvents,
  }
}
