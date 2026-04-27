import { useEffect, useRef, useCallback, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { getAccessToken, getRefreshToken, setTokens, clearTokens, api } from '@/services/api'

interface UseWebSocketOptions {
  autoConnect?: boolean
  reconnectionAttempts?: number
  reconnectionDelay?: number
  orgId?: string
  teamId?: string
  developerId?: string
}

interface WebSocketState {
  isConnected: boolean
  isConnecting: boolean
  error: string | null
}

interface WebSocketMessage {
  type: string
  data: unknown
  timestamp: number
}

// Singleton socket instance
let globalSocket: Socket | null = null
let connectionCount = 0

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
      console.debug('[WebSocket] Token refreshed successfully')
    } catch (error) {
      console.error('[WebSocket] Token refresh failed:', error)
      clearTokens()
      return null
    }
  }
  
  return token
}

function getOrCreateSocket(reconnectionAttempts: number, reconnectionDelay: number, token: string | null): Socket {
  if (!globalSocket) {
    // Use relative URL to leverage Vite's proxy, or fall back to VITE_WS_URL
    // In development, the proxy handles /socket.io requests
    // In production, VITE_WS_URL should point to the backend
    const wsUrl = import.meta.env.VITE_WS_URL || ''

    globalSocket = io(wsUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts,
      reconnectionDelay,
      reconnectionDelayMax: 5000,
      autoConnect: false,
      // Use path for socket.io endpoint
      path: '/socket.io',
    })
  } else if (token) {
    // Update auth token on existing socket
    globalSocket.auth = { token }
  }
  return globalSocket
}

export function useWebSocket(channel?: string, options: UseWebSocketOptions = {}) {
  const {
    autoConnect = true,
    reconnectionAttempts = 5,
    reconnectionDelay = 1000,
    orgId,
    teamId,
    developerId,
  } = options

  const socketRef = useRef<Socket | null>(null)
  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    isConnecting: false,
    error: null,
  })
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)

  // Helper to subscribe to a channel with proper event name and data
  const subscribeToChannel = useCallback((socket: Socket, channelName?: string) => {
    if (!channelName) return

    // Map channel names to proper subscription events
    if (channelName === 'dashboard' && orgId) {
      console.log(`[WebSocket] Subscribing to dashboard for org: ${orgId}`)
      socket.emit('subscribe:dashboard', { orgId })
    } else if (channelName === 'team' && teamId) {
      console.log(`[WebSocket] Subscribing to team: ${teamId}`)
      socket.emit('subscribe:team', { teamId })
    } else if (channelName === 'developer' && developerId) {
      console.log(`[WebSocket] Subscribing to developer: ${developerId}`)
      socket.emit('subscribe:developer', { developerId })
    } else if (channelName === 'notifications') {
      // Notifications don't need a specific subscription - they're sent directly to user
      // The backend sends notifications to all sockets for a specific userId
    } else {
      // For backward compatibility, emit generic subscribe
      socket.emit('subscribe', channelName)
    }
  }, [orgId, teamId, developerId])

  const connect = useCallback(async () => {
    // Ensure we have a fresh token before connecting
    const token = await ensureFreshToken()
    if (!token) {
      setState({ isConnected: false, isConnecting: false, error: 'No valid authentication token' })
      return () => {}
    }

    const socket = getOrCreateSocket(reconnectionAttempts, reconnectionDelay, token)
    socketRef.current = socket

    if (!socket.connected) {
      setState((prev) => ({ ...prev, isConnecting: true, error: null }))
      socket.connect()
    }

    connectionCount++

    const handleConnect = () => {
      console.log('[WebSocket] Connected successfully')
      setState({ isConnected: true, isConnecting: false, error: null })
      // Subscribe to channel if specified
      subscribeToChannel(socket, channel)
      
      // Debug: Log ALL incoming events
      socket.onAny((eventName, ...args) => {
        console.log(`[WebSocket] ANY EVENT: ${eventName}`, args)
      })
      
      // Listen for subscription confirmation
      socket.on('subscribed', (data) => {
        console.log('[WebSocket] Subscription confirmed:', data)
      })
    }

    const handleDisconnect = () => {
      console.log('[WebSocket] Disconnected')
      setState((prev) => ({ ...prev, isConnected: false }))
    }

    const handleConnectError = async (error: Error) => {
      // If auth error, try to refresh token and reconnect
      if (error.message.includes('jwt') || error.message.includes('token') || error.message.includes('auth')) {
        console.debug('[WebSocket] Auth error, attempting token refresh...')
        const newToken = await ensureFreshToken()
        if (newToken && globalSocket) {
          globalSocket.auth = { token: newToken }
          globalSocket.connect()
          return
        }
      }
      setState({ isConnected: false, isConnecting: false, error: error.message })
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)

    // If already connected, subscribe immediately
    if (socket.connected) {
      subscribeToChannel(socket, channel)
    }

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
    }
  }, [channel, reconnectionAttempts, reconnectionDelay, subscribeToChannel])

  const disconnect = useCallback(() => {
    if (socketRef.current && channel) {
      socketRef.current.emit('unsubscribe', channel)
    }
    
    connectionCount--
    
    // Only disconnect if no more connections
    if (connectionCount <= 0 && globalSocket) {
      globalSocket.disconnect()
      globalSocket = null
      connectionCount = 0
    }
    
    setState({ isConnected: false, isConnecting: false, error: null })
  }, [channel])

  const subscribe = useCallback((newChannel: string, data?: { orgId?: string; teamId?: string; developerId?: string }) => {
    if (socketRef.current?.connected) {
      if (newChannel === 'dashboard' && data?.orgId) {
        socketRef.current.emit('subscribe:dashboard', { orgId: data.orgId })
      } else if (newChannel === 'team' && data?.teamId) {
        socketRef.current.emit('subscribe:team', { teamId: data.teamId })
      } else if (newChannel === 'developer' && data?.developerId) {
        socketRef.current.emit('subscribe:developer', { developerId: data.developerId })
      } else {
        socketRef.current.emit('subscribe', newChannel)
      }
    }
  }, [])

  const unsubscribe = useCallback((channelToUnsubscribe: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('unsubscribe', channelToUnsubscribe)
    }
  }, [])

  const on = useCallback(<T>(event: string, callback: (data: T) => void) => {
    // Use globalSocket directly - it's the singleton that persists
    const socket = globalSocket
    console.log(`[WebSocket] Registering listener for event: ${event}, socket exists: ${!!socket}, connected: ${socket?.connected}`)
    
    if (!socket) {
      console.warn(`[WebSocket] Cannot register listener for ${event} - socket not available`)
      return () => {}
    }
    
    // Create a stable wrapper that calls the current callback
    const wrappedCallback = (data: T) => {
      console.log(`[WebSocket] CALLBACK TRIGGERED for event: ${event}`, data)
      callback(data)
    }
    
    // Add the listener (don't remove existing ones - they might be from other components)
    socket.on(event, wrappedCallback)
    
    // Verify listener was added
    const listenerCount = socket.listeners(event).length
    console.log(`[WebSocket] Listener registered for ${event}, total listeners: ${listenerCount}`)
    
    return () => {
      console.log(`[WebSocket] Removing listener for ${event}`)
      socket.off(event, wrappedCallback)
    }
  }, []) // No dependencies - socket is a singleton

  const emit = useCallback((event: string, data?: unknown) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data)
    }
  }, [])

  // Setup event listeners for common events
  useEffect(() => {
    if (!socketRef.current) return

    const socket = socketRef.current

    // Common event handlers
    const events = [
      'commit:new',
      'score:updated',
      'alert:new',
      'notification:new',
      'review:new',
      'goal:achieved',
    ]

    const handlers = events.map((event) => {
      const handler = (data: unknown) => {
        setLastMessage({
          type: event,
          data,
          timestamp: Date.now(),
        })
      }
      socket.on(event, handler)
      return { event, handler }
    })

    return () => {
      handlers.forEach(({ event, handler }) => {
        socket.off(event, handler)
      })
    }
  }, [state.isConnected])

  useEffect(() => {
    let cleanup: (() => void) | undefined
    let mounted = true

    if (autoConnect) {
      connect().then((cleanupFn) => {
        if (mounted) {
          cleanup = cleanupFn
        }
      })
    }

    return () => {
      mounted = false
      cleanup?.()
      disconnect()
    }
  }, [autoConnect, connect, disconnect])

  return {
    ...state,
    socket: socketRef.current,
    lastMessage,
    connect,
    disconnect,
    subscribe,
    unsubscribe,
    on,
    emit,
  }
}
