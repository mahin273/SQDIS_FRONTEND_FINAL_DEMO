import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Bell,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  GitCommit,
  AlertCircle,
  XCircle,
  Shield,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Dropdown, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { Alert, AlertSeverity, AlertStatus, AlertType, Commit } from '@/types'
import { alertsService } from '@/services'

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

// Extended Alert type with additional fields for display
interface AlertWithDetails extends Alert {
  acknowledgedAt?: string
  resolvedAt?: string
  resolutionNotes?: string
}

// Helper function to generate alert title from message or type
function generateAlertTitle(alert: any): string {
  if (alert.title) return alert.title
  
  // Generate title based on alert type and severity
  const typePrefix = {
    ANOMALY: 'Anomaly Detected',
    THRESHOLD: 'Threshold Exceeded',
    SYSTEM: 'System Alert',
  }[alert.type] || 'Alert'
  
  // Try to extract first sentence or first 50 chars from message
  if (alert.message) {
    const firstSentence = alert.message.split(/[.!?]/)[0]
    if (firstSentence && firstSentence.length <= 60) {
      return firstSentence
    }
    return alert.message.substring(0, 50) + (alert.message.length > 50 ? '...' : '')
  }
  
  return `${typePrefix} - ${alert.severity}`
}

// No mock data - using real API data


// Helper functions for severity styling
function getSeverityColor(severity: AlertSeverity) {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'HIGH':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    case 'MEDIUM':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    case 'LOW':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
  }
}

function getSeverityIcon(severity: AlertSeverity) {
  switch (severity) {
    case 'CRITICAL':
      return <XCircle className="h-4 w-4" />
    case 'HIGH':
      return <AlertTriangle className="h-4 w-4" />
    case 'MEDIUM':
      return <AlertCircle className="h-4 w-4" />
    case 'LOW':
      return <Bell className="h-4 w-4" />
  }
}

function getStatusColor(status: AlertStatus) {
  switch (status) {
    case 'OPEN':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'ACKNOWLEDGED':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    case 'RESOLVED':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
  }
}

function getStatusIcon(status: AlertStatus) {
  switch (status) {
    case 'OPEN':
      return <AlertCircle className="h-3 w-3" />
    case 'ACKNOWLEDGED':
      return <Eye className="h-3 w-3" />
    case 'RESOLVED':
      return <CheckCircle2 className="h-3 w-3" />
  }
}

function getTypeIcon(type: AlertType) {
  switch (type) {
    case 'ANOMALY':
      return <AlertTriangle className="h-4 w-4" />
    case 'THRESHOLD':
      return <Shield className="h-4 w-4" />
    case 'SYSTEM':
      return <Bell className="h-4 w-4" />
  }
}

function formatTimeAgo(dateString: string): string {
  const now = Date.now()
  const date = new Date(dateString).getTime()
  const diff = now - date
  
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return '1 day ago'
  return `${days} days ago`
}

function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Alert Card Component
function AlertCard({
  alert,
  onAcknowledge,
  onResolve,
  onViewDetails,
}: {
  alert: AlertWithDetails
  onAcknowledge: (id: string) => void
  onResolve: (id: string) => void
  onViewDetails: (alert: AlertWithDetails) => void
}) {
  const isOpen = alert.status === 'OPEN'
  const isAcknowledged = alert.status === 'ACKNOWLEDGED'
  const isResolved = alert.status === 'RESOLVED'

  return (
    <Card className={cn(
      'transition-all',
      isResolved && 'opacity-60',
      alert.severity === 'CRITICAL' && isOpen && 'border-red-300 dark:border-red-800'
    )}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {/* Severity indicator */}
          <div className={cn(
            'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg',
            alert.severity === 'CRITICAL' ? 'bg-red-100 dark:bg-red-900/30' :
            alert.severity === 'HIGH' ? 'bg-orange-100 dark:bg-orange-900/30' :
            alert.severity === 'MEDIUM' ? 'bg-amber-100 dark:bg-amber-900/30' :
            'bg-blue-100 dark:bg-blue-900/30'
          )}>
            {getSeverityIcon(alert.severity)}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                getSeverityColor(alert.severity)
              )}>
                {alert.severity}
              </span>
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                getStatusColor(alert.status)
              )}>
                {getStatusIcon(alert.status)}
                {alert.status}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                {getTypeIcon(alert.type)}
                {alert.type}
              </span>
            </div>

            <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
              {alert.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              {alert.message}
            </p>

            {/* Commit info if available */}
            {alert.commit && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                <GitCommit className="h-3 w-3" />
                <span className="font-mono">{alert.commit.sha.substring(0, 7)}</span>
                <span>•</span>
                <span>{alert.commit.authorName}</span>
              </div>
            )}

            {/* Timestamps and acknowledgment info */}
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatTimeAgo(alert.createdAt)}
              </span>
              {alert.acknowledgedBy && (
                <span>
                  Acknowledged by {alert.acknowledgedBy.name}
                </span>
              )}
              {alert.resolvedBy && (
                <span>
                  Resolved by {alert.resolvedBy.name}
                </span>
              )}
            </div>

            {/* Resolution notes */}
            {alert.resolutionNotes && (
              <div className="mt-2 p-2 rounded bg-green-50 dark:bg-green-900/20 text-xs text-green-700 dark:text-green-400">
                <strong>Resolution:</strong> {alert.resolutionNotes}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onViewDetails(alert)}
            >
              <FileText className="h-4 w-4" />
            </Button>
            {isOpen && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAcknowledge(alert.id)}
              >
                <Eye className="h-4 w-4" />
              </Button>
            )}
            {(isOpen || isAcknowledged) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onResolve(alert.id)}
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


// Alert Detail Modal
function AlertDetailModal({
  alert,
  isOpen,
  onClose,
}: {
  alert: AlertWithDetails | null
  isOpen: boolean
  onClose: () => void
}) {
  if (!alert) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Alert Details"
      size="lg"
    >
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className={cn(
            'flex h-12 w-12 items-center justify-center rounded-lg',
            alert.severity === 'CRITICAL' ? 'bg-red-100 dark:bg-red-900/30' :
            alert.severity === 'HIGH' ? 'bg-orange-100 dark:bg-orange-900/30' :
            alert.severity === 'MEDIUM' ? 'bg-amber-100 dark:bg-amber-900/30' :
            'bg-blue-100 dark:bg-blue-900/30'
          )}>
            {getSeverityIcon(alert.severity)}
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {alert.title}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                getSeverityColor(alert.severity)
              )}>
                {alert.severity}
              </span>
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                getStatusColor(alert.status)
              )}>
                {getStatusIcon(alert.status)}
                {alert.status}
              </span>
            </div>
          </div>
        </div>

        {/* Message */}
        <div>
          <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Description
          </h4>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {alert.message}
          </p>
        </div>

        {/* Commit details */}
        {alert.commit && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Related Commit
            </h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <GitCommit className="h-4 w-4 text-slate-500" />
                <span className="font-mono text-slate-600 dark:text-slate-400">
                  {alert.commit.sha.substring(0, 7)}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-400">
                {alert.commit.message}
              </p>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span>Author: {alert.commit.authorName}</span>
                <span>+{alert.commit.linesAdded} / -{alert.commit.linesDeleted}</span>
              </div>
            </div>
          </div>
        )}

        {/* Timeline */}
        <div>
          <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Timeline
          </h4>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <AlertCircle className="h-3 w-3 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Alert Created
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatDateTime(alert.createdAt)}
                </p>
              </div>
            </div>
            {alert.acknowledgedAt && alert.acknowledgedBy && (
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                  <Eye className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Acknowledged by {alert.acknowledgedBy.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateTime(alert.acknowledgedAt)}
                  </p>
                </div>
              </div>
            )}
            {alert.resolvedAt && alert.resolvedBy && (
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                  <CheckCircle2 className="h-3 w-3 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Resolved by {alert.resolvedBy.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateTime(alert.resolvedAt)}
                  </p>
                  {alert.resolutionNotes && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {alert.resolutionNotes}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  )
}


// Resolve Alert Modal
function ResolveAlertModal({
  alert,
  isOpen,
  onClose,
  onSubmit,
}: {
  alert: AlertWithDetails | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (id: string, notes: string) => void
}) {
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!notes.trim()) {
      setError('Resolution notes are required')
      return
    }
    if (alert) {
      onSubmit(alert.id, notes)
      setNotes('')
      setError('')
      onClose()
    }
  }

  const handleClose = () => {
    setNotes('')
    setError('')
    onClose()
  }

  if (!alert) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Resolve Alert"
      description="Provide resolution notes to close this alert"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2 mb-1">
            <span className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
              getSeverityColor(alert.severity)
            )}>
              {alert.severity}
            </span>
          </div>
          <h4 className="font-medium text-slate-900 dark:text-slate-100">
            {alert.title}
          </h4>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {alert.message}
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Resolution Notes *
          </label>
          <textarea
            className={cn(
              'flex min-h-[100px] w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
              error
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
              'focus:outline-none focus:ring-2',
              'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            )}
            placeholder="Describe how this alert was resolved..."
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value)
              if (error) setError('')
            }}
          />
          {error && (
            <p className="mt-1 text-sm text-red-500">{error}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit">
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Resolve Alert
          </Button>
        </div>
      </form>
    </Modal>
  )
}


// Main AlertsPage component
export function AlertsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'ALL'>('ALL')
  const [statusFilter, setStatusFilter] = useState<AlertStatus | 'ALL'>('ALL')
  const [typeFilter, setTypeFilter] = useState<AlertType | 'ALL'>('ALL')
  const [activeTab, setActiveTab] = useState<'all' | 'open' | 'history'>('all')
  
  // Modal states
  const [selectedAlert, setSelectedAlert] = useState<AlertWithDetails | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false)
  const [alertToResolve, setAlertToResolve] = useState<AlertWithDetails | null>(null)

  // State for alerts from API
  const [alerts, setAlerts] = useState<AlertWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch alerts from API
  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await alertsService.getAll()
        // Handle both array response and paginated response
        const alertsData = Array.isArray(data) ? data : (data.data || data.alerts || [])
        // Add title field if missing (generate from message or type)
        const alertsWithTitle = alertsData.map((alert: any) => ({
          ...alert,
          title: alert.title || generateAlertTitle(alert),
        }))
        setAlerts(alertsWithTitle)
      } catch (err: any) {
        console.error('Failed to fetch alerts:', err)
        setError(err.message || 'Failed to load alerts')
      } finally {
        setLoading(false)
      }
    }
    fetchAlerts()
  }, [])

  // Filter alerts based on tab and filters
  // Updated to handle missing title/message fields safely
  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      // Tab filter
      if (activeTab === 'open' && alert.status === 'RESOLVED') return false
      if (activeTab === 'history' && alert.status !== 'RESOLVED') return false

      // Search filter
      const matchesSearch =
        (alert.title?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (alert.message?.toLowerCase() || '').includes(searchQuery.toLowerCase())

      // Severity filter
      const matchesSeverity = severityFilter === 'ALL' || alert.severity === severityFilter

      // Status filter
      const matchesStatus = statusFilter === 'ALL' || alert.status === statusFilter

      // Type filter
      const matchesType = typeFilter === 'ALL' || alert.type === typeFilter

      return matchesSearch && matchesSeverity && matchesStatus && matchesType
    }).sort((a, b) => {
      // Sort by severity first (CRITICAL > HIGH > MEDIUM > LOW), then by date
      const severityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
      const severityDiff = severityOrder[a.severity] - severityOrder[b.severity]
      if (severityDiff !== 0) return severityDiff
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [alerts, searchQuery, severityFilter, statusFilter, typeFilter, activeTab])

  // Calculate summary stats
  const stats = useMemo(() => {
    const openAlerts = alerts.filter(a => a.status !== 'RESOLVED')
    return {
      total: alerts.length,
      open: openAlerts.length,
      critical: openAlerts.filter(a => a.severity === 'CRITICAL').length,
      high: openAlerts.filter(a => a.severity === 'HIGH').length,
      medium: openAlerts.filter(a => a.severity === 'MEDIUM').length,
      low: openAlerts.filter(a => a.severity === 'LOW').length,
      acknowledged: alerts.filter(a => a.status === 'ACKNOWLEDGED').length,
      resolved: alerts.filter(a => a.status === 'RESOLVED').length,
    }
  }, [alerts])

  // Handlers
  const handleAcknowledge = async (id: string) => {
    try {
      const updatedAlert = await alertsService.acknowledge(id)
      setAlerts(prev => prev.map(alert => 
        alert.id === id ? { ...alert, ...updatedAlert, status: 'ACKNOWLEDGED' as AlertStatus } : alert
      ))
    } catch (err: any) {
      console.error('Failed to acknowledge alert:', err)
    }
  }

  const handleResolve = async (id: string, notes: string) => {
    try {
      const updatedAlert = await alertsService.resolve(id, notes)
      setAlerts(prev => prev.map(alert => 
        alert.id === id ? { ...alert, ...updatedAlert, status: 'RESOLVED' as AlertStatus, resolutionNotes: notes } : alert
      ))
    } catch (err: any) {
      console.error('Failed to resolve alert:', err)
    }
  }

  const handleViewDetails = (alert: AlertWithDetails) => {
    setSelectedAlert(alert)
    setIsDetailModalOpen(true)
  }

  const handleOpenResolveModal = (id: string) => {
    const alert = alerts.find(a => a.id === id)
    if (alert) {
      setAlertToResolve(alert)
      setIsResolveModalOpen(true)
    }
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Alerts</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Monitor and manage anomaly alerts and notifications
          </p>
        </div>
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                <Bell className="h-5 w-5 text-slate-600 dark:text-slate-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.open}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Open Alerts</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className={cn(stats.critical > 0 && 'border-red-200 dark:border-red-800')}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/30">
                <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {stats.critical}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Critical</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/30">
                <AlertTriangle className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {stats.high}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">High</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <Eye className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.acknowledged}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Acknowledged</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {stats.resolved}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Resolved</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={itemVariants} className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4">
          {[
            { id: 'all', label: 'All Alerts', count: stats.total },
            { id: 'open', label: 'Open', count: stats.open },
            { id: 'history', label: 'History', count: stats.resolved },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                'px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2',
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
              )}
            >
              {tab.label}
              <span className={cn(
                'rounded-full px-2 py-0.5 text-xs',
                activeTab === tab.id
                  ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              )}>
                {tab.count}
              </span>
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <Input
            type="text"
            placeholder="Search alerts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="h-4 w-4" />}
            className="max-w-sm"
          />
        </div>
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Severity: {severityFilter === 'ALL' ? 'All' : severityFilter}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setSeverityFilter('ALL')}
          >
            All Severities
          </button>
          {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as AlertSeverity[]).map((severity) => (
            <button
              key={severity}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setSeverityFilter(severity)}
            >
              {severity}
            </button>
          ))}
        </Dropdown>
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Status: {statusFilter === 'ALL' ? 'All' : statusFilter}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('ALL')}
          >
            All Statuses
          </button>
          {(['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as AlertStatus[]).map((status) => (
            <button
              key={status}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </Dropdown>
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Type: {typeFilter === 'ALL' ? 'All' : typeFilter}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTypeFilter('ALL')}
          >
            All Types
          </button>
          {(['ANOMALY', 'THRESHOLD', 'SYSTEM'] as AlertType[]).map((type) => (
            <button
              key={type}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setTypeFilter(type)}
            >
              {type}
            </button>
          ))}
        </Dropdown>
      </motion.div>

      {/* Alerts List */}
      <motion.div variants={itemVariants} className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                Loading alerts...
              </h3>
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="h-12 w-12 text-red-500" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                Error loading alerts
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{error}</p>
            </CardContent>
          </Card>
        ) : filteredAlerts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Bell className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                No alerts found
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {activeTab === 'open' 
                  ? 'No open alerts at the moment'
                  : activeTab === 'history'
                  ? 'No resolved alerts in history'
                  : 'Try adjusting your filters'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredAlerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onAcknowledge={handleAcknowledge}
              onResolve={handleOpenResolveModal}
              onViewDetails={handleViewDetails}
            />
          ))
        )}
      </motion.div>

      {/* Modals */}
      <AlertDetailModal
        alert={selectedAlert}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false)
          setSelectedAlert(null)
        }}
      />
      <ResolveAlertModal
        alert={alertToResolve}
        isOpen={isResolveModalOpen}
        onClose={() => {
          setIsResolveModalOpen(false)
          setAlertToResolve(null)
        }}
        onSubmit={handleResolve}
      />
    </motion.div>
  )
}
