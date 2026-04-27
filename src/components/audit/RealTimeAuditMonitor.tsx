import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  Pause,
  Play,
  Trash2,
  AlertTriangle,
  Shield,
  Bell,
  BellOff,
  Filter,
  CheckCircle,
  XCircle,
  User,
  FileText,
  Clock,
} from 'lucide-react'
import { Card, CardContent, Button, Badge, Spinner } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useRealTimeAuditEvents } from '@/hooks/useRealTimeAuditEvents'
import type { AuditLog, AuditAction, AuditSeverity } from '@/types'

interface RealTimeAuditMonitorProps {
  organizationId: string
  filterBySecurityEvents?: boolean
}

function getSeverityColor(severity?: AuditSeverity): string {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-300 dark:border-red-700'
    case 'HIGH':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-300 dark:border-orange-700'
    case 'MEDIUM':
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-300 dark:border-yellow-700'
    case 'LOW':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-300 dark:border-blue-700'
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400 border-slate-300 dark:border-slate-700'
  }
}

function getActionIcon(action: AuditAction) {
  switch (action) {
    case 'CREATE':
      return <CheckCircle className="h-4 w-4" />
    case 'DELETE':
      return <XCircle className="h-4 w-4" />
    case 'UPDATE':
      return <FileText className="h-4 w-4" />
    case 'PERMISSION_CHECK':
      return <Shield className="h-4 w-4" />
    case 'ROLE_CHANGE':
      return <User className="h-4 w-4" />
    case 'LOGIN':
    case 'LOGOUT':
      return <User className="h-4 w-4" />
    default:
      return <FileText className="h-4 w-4" />
  }
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function isSecurityEvent(log: AuditLog): boolean {
  const securityActions: AuditAction[] = [
    'PERMISSION_CHECK',
    'ROLE_CHANGE',
    'LOGIN',
    'LOGOUT',
    'SESSION_EXPIRED',
    'SESSION_REVOKED',
  ]
  
  return (
    securityActions.includes(log.action) ||
    log.severity === 'HIGH' ||
    log.severity === 'CRITICAL' ||
    log.action === 'SECURITY_ALERT'
  )
}

function AuditEventItem({ log }: { log: AuditLog }) {
  const isSecurity = isSecurityEvent(log)
  const isCritical = log.severity === 'CRITICAL' || log.severity === 'HIGH'

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'flex items-start gap-3 p-3 rounded-lg border',
        isSecurity
          ? getSeverityColor(log.severity || 'MEDIUM')
          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
      )}
    >
      <div className="flex-shrink-0 mt-0.5">
        {isSecurity ? (
          <AlertTriangle className={cn('h-5 w-5', isCritical && 'animate-pulse')} />
        ) : (
          getActionIcon(log.action)
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-sm">
            {log.action}
          </span>
          {log.severity && (
            <Badge variant="outline" className="text-xs">
              {log.severity}
            </Badge>
          )}
          <span className="text-xs text-slate-500 dark:text-slate-400 ml-auto">
            <Clock className="h-3 w-3 inline mr-1" />
            {formatTimestamp(log.timestamp)}
          </span>
        </div>

        <div className="text-sm text-slate-600 dark:text-slate-300">
          <span className="font-medium">{log.resourceType}</span>
          {log.resourceId && (
            <span className="text-slate-500 dark:text-slate-400">
              {' '}
              · {log.resourceId.substring(0, 8)}
            </span>
          )}
        </div>

        {log.metadata && (
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {log.metadata.alertType && (
              <span className="font-medium">Alert: {log.metadata.alertType}</span>
            )}
            {log.metadata.details && typeof log.metadata.details === 'string' && (
              <span className="ml-2">{log.metadata.details}</span>
            )}
          </div>
        )}

        {log.ipAddress && (
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            IP: {log.ipAddress}
          </div>
        )}
      </div>
    </motion.div>
  )
}

/**
 * Real-Time Audit Monitor Component
 * 
 * Displays a live feed of audit events with auto-scroll, security event highlighting,
 * and sound/visual notifications for critical events.
 * 
 * Requirements: 13.1, 13.2, 13.3
 */
export function RealTimeAuditMonitor({
  organizationId,
  filterBySecurityEvents = false,
}: RealTimeAuditMonitorProps) {
  const { events, connected, error, pause, resume, clearEvents } = useRealTimeAuditEvents({
    organizationId,
    autoConnect: true,
    maxEvents: 100,
  })

  const [isPaused, setIsPaused] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [securityFilter, setSecurityFilter] = useState(filterBySecurityEvents)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Initialize audio for notifications
  useEffect(() => {
    // Create a simple beep sound using Web Audio API
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    
    const createBeep = () => {
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.2)
    }

    audioRef.current = { play: createBeep } as any
  }, [])

  // Play sound for critical events
  useEffect(() => {
    if (events.length > 0 && soundEnabled) {
      const latestEvent = events[0]
      if (latestEvent.severity === 'CRITICAL' || latestEvent.severity === 'HIGH') {
        audioRef.current?.play?.()
      }
    }
  }, [events, soundEnabled])

  // Auto-scroll to top when new events arrive (if not paused)
  useEffect(() => {
    if (!isPaused && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0
    }
  }, [events, isPaused])

  const handlePauseToggle = () => {
    if (isPaused) {
      resume()
      setIsPaused(false)
    } else {
      pause()
      setIsPaused(true)
    }
  }

  const handleClearEvents = () => {
    clearEvents()
  }

  const handleSoundToggle = () => {
    setSoundEnabled(!soundEnabled)
  }

  const handleSecurityFilterToggle = () => {
    setSecurityFilter(!securityFilter)
  }

  // Filter events based on security filter
  const filteredEvents = securityFilter
    ? events.filter(isSecurityEvent)
    : events

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Real-Time Audit Monitor
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Live stream of audit events
              </p>
            </div>
          </div>

          {/* Connection Status */}
          <div className="flex items-center gap-2">
            {connected ? (
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700">
                <span className="h-2 w-2 bg-green-500 rounded-full mr-2 animate-pulse" />
                Connected
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700">
                <span className="h-2 w-2 bg-red-500 rounded-full mr-2" />
                Disconnected
              </Badge>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePauseToggle}
            className="gap-2"
          >
            {isPaused ? (
              <>
                <Play className="h-4 w-4" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleClearEvents}
            className="gap-2"
          >
            <Trash2 className="h-4 w-4" />
            Clear
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSoundToggle}
            className="gap-2"
          >
            {soundEnabled ? (
              <>
                <Bell className="h-4 w-4" />
                Sound On
              </>
            ) : (
              <>
                <BellOff className="h-4 w-4" />
                Sound Off
              </>
            )}
          </Button>

          <Button
            variant={securityFilter ? 'default' : 'outline'}
            size="sm"
            onClick={handleSecurityFilterToggle}
            className="gap-2"
          >
            <Filter className="h-4 w-4" />
            Security Events Only
          </Button>

          <div className="ml-auto text-sm text-slate-500 dark:text-slate-400">
            {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-medium">Connection Error</span>
            </div>
            <p className="text-sm text-red-600 dark:text-red-300 mt-1">{error}</p>
          </div>
        )}

        {/* Event Feed */}
        <div
          ref={scrollContainerRef}
          className="space-y-2 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600 scrollbar-track-transparent"
        >
          {!connected && !error && (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500 dark:text-slate-400">
              <Spinner className="h-8 w-8 mb-3" />
              <p className="text-sm">Connecting to audit event stream...</p>
            </div>
          )}

          {connected && filteredEvents.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500 dark:text-slate-400">
              <Activity className="h-12 w-12 mb-3 opacity-50" />
              <p className="text-sm">Waiting for audit events...</p>
              {securityFilter && (
                <p className="text-xs mt-1">Filtering by security events only</p>
              )}
            </div>
          )}

          <AnimatePresence initial={false}>
            {filteredEvents.map((event) => (
              <AuditEventItem key={event.id || event.timestamp} log={event} />
            ))}
          </AnimatePresence>
        </div>

        {/* Paused Indicator */}
        {isPaused && (
          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-700 dark:text-yellow-400">
              <Pause className="h-4 w-4" />
              <span className="text-sm font-medium">Stream Paused</span>
            </div>
            <p className="text-sm text-yellow-600 dark:text-yellow-300 mt-1">
              New events are not being displayed. Click Resume to continue.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
