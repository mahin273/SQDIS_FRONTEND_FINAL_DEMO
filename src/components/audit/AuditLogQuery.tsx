import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Calendar,
  User,
  FileText,
  Download,
  FileJson,
  FileSpreadsheet,
  X,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Badge, Spinner } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useAuditLogs } from '@/hooks/useAuditLogs'
import { useAuditExport } from '@/hooks/useAuditExport'
import { useDebounce } from '@/hooks/useDebounce'
import type { AuditLogFilters, PaginationOptions, AuditLog, AuditAction, AuditSeverity } from '@/types'

interface AuditLogQueryProps {
  organizationId: string
}

const ACTION_OPTIONS: AuditAction[] = [
  'CREATE',
  'READ',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'PERMISSION_CHECK',
  'ROLE_CHANGE',
  'EXPORT',
  'SESSION_EXPIRED',
  'SESSION_REVOKED',
]

const SEVERITY_OPTIONS: AuditSeverity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

function getSeverityColor(severity?: AuditSeverity): string {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'HIGH':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    case 'MEDIUM':
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
    case 'LOW':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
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

function AuditLogRow({ log }: { log: AuditLog }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="border-b border-slate-200 dark:border-slate-700 last:border-0">
      <div
        className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-shrink-0">
          {getActionIcon(log.action)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {log.action}
            </span>
            <span className="text-slate-500 dark:text-slate-400">on</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {log.resourceType}
            </span>
            {log.resourceId && (
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                ({log.resourceId.slice(0, 8)}...)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 text-sm text-slate-500 dark:text-slate-400">
            <User className="h-3 w-3" />
            <span>{log.user?.name || log.userId.slice(0, 8)}</span>
            <span>•</span>
            <Calendar className="h-3 w-3" />
            <span>{new Date(log.timestamp).toLocaleString()}</span>
          </div>
        </div>

        {log.severity && (
          <Badge className={getSeverityColor(log.severity)}>
            {log.severity}
          </Badge>
        )}

        {log.granted === false && (
          <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Denied
          </Badge>
        )}

        <div className="flex-shrink-0">
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </div>

      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-slate-50 dark:bg-slate-800/50 p-4 border-t border-slate-200 dark:border-slate-700"
        >
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-slate-700 dark:text-slate-300">User ID:</span>
              <span className="ml-2 text-slate-600 dark:text-slate-400">{log.userId}</span>
            </div>
            <div>
              <span className="font-medium text-slate-700 dark:text-slate-300">Organization ID:</span>
              <span className="ml-2 text-slate-600 dark:text-slate-400">{log.organizationId}</span>
            </div>
            {log.ipAddress && (
              <div>
                <span className="font-medium text-slate-700 dark:text-slate-300">IP Address:</span>
                <span className="ml-2 text-slate-600 dark:text-slate-400">{log.ipAddress}</span>
              </div>
            )}
            {log.userAgent && (
              <div className="col-span-2">
                <span className="font-medium text-slate-700 dark:text-slate-300">User Agent:</span>
                <span className="ml-2 text-slate-600 dark:text-slate-400 break-all">{log.userAgent}</span>
              </div>
            )}
            {log.granted !== undefined && (
              <div>
                <span className="font-medium text-slate-700 dark:text-slate-300">Permission:</span>
                <span className={cn(
                  "ml-2",
                  log.granted ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                )}>
                  {log.granted ? 'Granted' : 'Denied'}
                </span>
              </div>
            )}
            {log.metadata && Object.keys(log.metadata).length > 0 && (
              <div className="col-span-2">
                <span className="font-medium text-slate-700 dark:text-slate-300">Metadata:</span>
                <pre className="mt-2 p-3 bg-slate-100 dark:bg-slate-900 rounded-lg text-xs overflow-x-auto">
                  {JSON.stringify(log.metadata, null, 2)}
                </pre>
              </div>
            )}
            <div className="col-span-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">Entry Hash:</span>
              <span className="ml-2 text-slate-600 dark:text-slate-400 font-mono text-xs break-all">
                {log.entryHash}
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}

export function AuditLogQuery({ organizationId }: AuditLogQueryProps) {
  const [searchText, setSearchText] = useState('')
  const [selectedAction, setSelectedAction] = useState<AuditAction | ''>('')
  const [selectedSeverity, setSelectedSeverity] = useState<AuditSeverity | ''>('')
  const [resourceType, setResourceType] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [showFilters, setShowFilters] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)

  const debouncedSearchText = useDebounce(searchText, 300)

  const filters: AuditLogFilters = useMemo(() => {
    const f: AuditLogFilters = {
      organizationId,
    }
    if (debouncedSearchText) f.searchText = debouncedSearchText
    if (selectedAction) f.action = selectedAction
    if (selectedSeverity) f.severity = selectedSeverity
    if (resourceType) f.resourceType = resourceType
    if (startDate) f.startDate = startDate
    if (endDate) f.endDate = endDate
    return f
  }, [organizationId, debouncedSearchText, selectedAction, selectedSeverity, resourceType, startDate, endDate])

  const pagination: PaginationOptions = useMemo(() => ({
    page,
    pageSize,
    sortBy: 'timestamp',
    sortOrder,
  }), [page, pageSize, sortOrder])

  const { logs, total, totalPages, loading, error, refetch } = useAuditLogs(filters, pagination)
  const { exportLogs, exportStatus, loading: exportLoading, error: exportError, downloadUrl, isPolling, cancelPolling } = useAuditExport(filters)

  const handleClearFilters = () => {
    setSearchText('')
    setSelectedAction('')
    setSelectedSeverity('')
    setResourceType('')
    setStartDate('')
    setEndDate('')
    setPage(1)
  }

  const handleExport = async (format: 'CSV' | 'JSON') => {
    setShowExportModal(true)
    await exportLogs(format)
  }

  const handleCloseExportModal = () => {
    setShowExportModal(false)
    cancelPolling()
  }

  const handleDownload = () => {
    if (downloadUrl) {
      window.open(downloadUrl, '_blank')
      setShowExportModal(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Search and Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="Search audit logs..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  icon={<Search className="h-4 w-4" />}
                />
              </div>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="mr-2 h-4 w-4" />
                Filters
                {showFilters ? <ChevronUp className="ml-2 h-4 w-4" /> : <ChevronDown className="ml-2 h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              >
                {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleExport('CSV')}
                  disabled={exportLoading || isPolling}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  CSV
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExport('JSON')}
                  disabled={exportLoading || isPolling}
                >
                  <FileJson className="mr-2 h-4 w-4" />
                  JSON
                </Button>
              </div>
            </div>

            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700"
              >
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Action
                  </label>
                  <select
                    value={selectedAction}
                    onChange={(e) => setSelectedAction(e.target.value as AuditAction | '')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">All Actions</option>
                    {ACTION_OPTIONS.map((action) => (
                      <option key={action} value={action}>
                        {action}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Severity
                  </label>
                  <select
                    value={selectedSeverity}
                    onChange={(e) => setSelectedSeverity(e.target.value as AuditSeverity | '')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">All Severities</option>
                    {SEVERITY_OPTIONS.map((severity) => (
                      <option key={severity} value={severity}>
                        {severity}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Resource Type
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g., Team, Project"
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    End Date
                  </label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>

                <div className="flex items-end">
                  <Button
                    variant="outline"
                    onClick={handleClearFilters}
                    className="w-full"
                  >
                    Clear Filters
                  </Button>
                </div>
              </motion.div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertTriangle className="h-12 w-12 text-red-500" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                Error loading audit logs
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {error.message}
              </p>
              <Button onClick={() => refetch()} className="mt-4">
                Try Again
              </Button>
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                No audit logs found
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Try adjusting your filters or search query
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Showing {logs.length} of {total} audit logs
                </p>
              </div>
              <div>
                {logs.map((log) => (
                  <AuditLogRow key={log.id} log={log} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t border-slate-200 dark:border-slate-700">
                  <Button
                    variant="outline"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Export Progress Modal */}
      <AnimatePresence>
        {showExportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-800 rounded-lg shadow-xl max-w-md w-full mx-4"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Export Audit Logs
                </h3>
                <button
                  onClick={handleCloseExportModal}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6">
                {exportError ? (
                  <div className="flex flex-col items-center text-center">
                    <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {exportError.message || 'Failed to export audit logs'}
                    </p>
                    <Button onClick={handleCloseExportModal} className="mt-4">
                      Close
                    </Button>
                  </div>
                ) : downloadUrl ? (
                  <div className="flex flex-col items-center text-center">
                    <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                      Your export is ready for download
                    </p>
                    {exportStatus?.expiresAt && (
                      <p className="text-xs text-slate-500 dark:text-slate-500 mb-4">
                        Link expires: {new Date(exportStatus.expiresAt).toLocaleString()}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Button onClick={handleDownload}>
                        <Download className="mr-2 h-4 w-4" />
                        Download
                      </Button>
                      <Button variant="outline" onClick={handleCloseExportModal}>
                        Close
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center">
                    <Loader2 className="h-12 w-12 text-blue-500 animate-spin mb-4" />
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
                      {exportStatus?.status === 'QUEUED' ? 'Queuing export...' : 'Processing export...'}
                    </p>
                    {exportStatus && (
                      <>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                          {exportStatus.processedRecords > 0
                            ? `${exportStatus.processedRecords} of ${exportStatus.totalRecords} records processed`
                            : `Estimated ${exportStatus.totalRecords} records`}
                        </p>
                        {exportStatus.progress > 0 && (
                          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 mb-4">
                            <div
                              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${exportStatus.progress}%` }}
                            />
                          </div>
                        )}
                      </>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      This may take a few moments for large exports
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
