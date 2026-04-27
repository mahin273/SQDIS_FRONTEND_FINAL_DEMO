import { useEffect, useCallback, useRef } from 'react'
import { useWebSocket } from './useWebSocket'
import { useOrganizationStore } from '@/stores/organizationStore'

interface CommitNewEvent {
  commitId: string
  repoId: string
  author: string
  classification: string
  message: string
  timestamp: string
}

interface ScoreUpdatedEvent {
  entityType: 'developer' | 'project'
  entityId: string
  oldScore: number
  newScore: number
  scoreType: 'dqs' | 'sqs'
}

interface AlertNewEvent {
  alertId: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  message: string
  type: string
  commitId?: string
}

interface DashboardRealtimeCallbacks {
  onCommitNew?: (event: CommitNewEvent) => void
  onScoreUpdated?: (event: ScoreUpdatedEvent) => void
  onAlertNew?: (event: AlertNewEvent) => void
}

/**
 * Hook for subscribing to real-time dashboard updates
 * Automatically subscribes to the dashboard channel for the current organization
 */
export function useDashboardRealtime(callbacks: DashboardRealtimeCallbacks = {}) {
  const currentOrganization = useOrganizationStore((s) => s.currentOrganization)
  const orgId = currentOrganization?.id

  // Store callbacks in refs to avoid re-registering listeners when callbacks change
  const callbacksRef = useRef(callbacks)
  callbacksRef.current = callbacks

  const { isConnected, on, lastMessage, subscribe } = useWebSocket('dashboard', {
    orgId,
    autoConnect: !!orgId,
  })

  // Re-subscribe when organization changes
  useEffect(() => {
    if (isConnected && orgId) {
      subscribe('dashboard', { orgId })
    }
  }, [isConnected, orgId, subscribe])

  // Handle commit:new events - register once and use ref for callback
  useEffect(() => {
    console.log('[useDashboardRealtime] Setting up commit:new listener, isConnected:', isConnected)
    const cleanup = on<CommitNewEvent>('commit:new', (event) => {
      console.log('[useDashboardRealtime] commit:new received:', event)
      callbacksRef.current.onCommitNew?.(event)
    })
    return cleanup
  }, [on, isConnected])

  // Handle score:updated events
  useEffect(() => {
    console.log('[useDashboardRealtime] Setting up score:updated listener, isConnected:', isConnected)
    const cleanup = on<ScoreUpdatedEvent>('score:updated', (event) => {
      console.log('[useDashboardRealtime] score:updated received:', event)
      callbacksRef.current.onScoreUpdated?.(event)
    })
    return cleanup
  }, [on, isConnected])

  // Handle alert:new events
  useEffect(() => {
    console.log('[useDashboardRealtime] Setting up alert:new listener, isConnected:', isConnected)
    const cleanup = on<AlertNewEvent>('alert:new', (event) => {
      console.log('[useDashboardRealtime] alert:new received:', event)
      callbacksRef.current.onAlertNew?.(event)
    })
    return cleanup
  }, [on, isConnected])

  return {
    isConnected,
    lastMessage,
    orgId,
  }
}
