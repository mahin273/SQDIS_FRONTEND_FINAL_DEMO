import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  FileText,
  Download,
  FileSpreadsheet,
  Calendar,
  Filter,
  Search,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Trash2,
  FolderOpen,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Dropdown, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'
import { githubService } from '@/services'
import type { Repository } from '@/types'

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

// Report types
type ReportType = 'DEVELOPER_METRICS' | 'TEAM_METRICS' | 'PROJECT_METRICS' | 'SPRINT_REPORT' | 'COVERAGE_REPORT'
type ReportFormat = 'PDF' | 'CSV'
type ReportStatus = 'PENDING' | 'GENERATING' | 'COMPLETED' | 'FAILED'

interface GeneratedReport {
  id: string
  name: string
  type: ReportType
  format: ReportFormat
  status: ReportStatus
  repositoryId?: string
  repository?: Repository
  dateRangeStart: string
  dateRangeEnd: string
  fileSize?: number
  downloadUrl?: string
  errorMessage?: string
  createdAt: string
  completedAt?: string
}


// Helper functions
function getReportTypeLabel(type: ReportType): string {
  switch (type) {
    case 'DEVELOPER_METRICS': return 'Developer Metrics'
    case 'TEAM_METRICS': return 'Team Metrics'
    case 'PROJECT_METRICS': return 'Project Metrics'
    case 'SPRINT_REPORT': return 'Sprint Report'
    case 'COVERAGE_REPORT': return 'Coverage Report'
  }
}

function getStatusIcon(status: ReportStatus) {
  switch (status) {
    case 'PENDING': return <Clock className="h-4 w-4" />
    case 'GENERATING': return <Loader2 className="h-4 w-4 animate-spin" />
    case 'COMPLETED': return <CheckCircle2 className="h-4 w-4" />
    case 'FAILED': return <AlertCircle className="h-4 w-4" />
  }
}

function getStatusColor(status: ReportStatus): string {
  switch (status) {
    case 'PENDING': return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
    case 'GENERATING': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'COMPLETED': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'FAILED': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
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

// Generate Report Modal
interface GenerateReportFormData {
  name: string
  type: ReportType
  format: ReportFormat
  repositoryId: string
  dateRangeStart: string
  dateRangeEnd: string
}

interface FormErrors {
  name?: string
  dateRangeStart?: string
  dateRangeEnd?: string
}

function GenerateReportModal({
  isOpen,
  onClose,
  onSubmit,
  repositories,
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: GenerateReportFormData) => void
  repositories: Repository[]
}) {
  const today = new Date().toISOString().split('T')[0]
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  
  const [formData, setFormData] = useState<GenerateReportFormData>({
    name: '',
    type: 'DEVELOPER_METRICS',
    format: 'PDF',
    repositoryId: '',
    dateRangeStart: thirtyDaysAgo,
    dateRangeEnd: today,
  })
  const [errors, setErrors] = useState<FormErrors>({})

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: FormErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Report name is required'
    }

    if (!formData.dateRangeStart) {
      newErrors.dateRangeStart = 'Start date is required'
    }

    if (!formData.dateRangeEnd) {
      newErrors.dateRangeEnd = 'End date is required'
    }

    if (formData.dateRangeStart && formData.dateRangeEnd) {
      if (new Date(formData.dateRangeStart) > new Date(formData.dateRangeEnd)) {
        newErrors.dateRangeEnd = 'End date must be after start date'
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    onSubmit(formData)
    setFormData({
      name: '',
      type: 'DEVELOPER_METRICS',
      format: 'PDF',
      repositoryId: '',
      dateRangeStart: thirtyDaysAgo,
      dateRangeEnd: today,
    })
    setErrors({})
    onClose()
  }

  const handleClose = () => {
    setFormData({
      name: '',
      type: 'DEVELOPER_METRICS',
      format: 'PDF',
      repositoryId: '',
      dateRangeStart: thirtyDaysAgo,
      dateRangeEnd: today,
    })
    setErrors({})
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Generate Report"
      description="Create a new report with your selected parameters"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Report Name *
          </label>
          <Input
            type="text"
            placeholder="e.g., Q4 Developer Metrics"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Report Type
            </label>
            <select
              className={cn(
                'flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
                'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
                'focus:outline-none focus:ring-2',
                'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              )}
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as ReportType })}
            >
              <option value="DEVELOPER_METRICS">Developer Metrics</option>
              <option value="TEAM_METRICS">Team Metrics</option>
              <option value="PROJECT_METRICS">Project Metrics</option>
              <option value="SPRINT_REPORT">Sprint Report</option>
              <option value="COVERAGE_REPORT">Coverage Report</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Format
            </label>
            <select
              className={cn(
                'flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
                'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
                'focus:outline-none focus:ring-2',
                'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              )}
              value={formData.format}
              onChange={(e) => setFormData({ ...formData, format: e.target.value as ReportFormat })}
            >
              <option value="PDF">PDF</option>
              <option value="CSV">CSV</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Repository (Optional)
          </label>
          <select
            className={cn(
              'flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
              'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
              'focus:outline-none focus:ring-2',
              'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            )}
            value={formData.repositoryId}
            onChange={(e) => setFormData({ ...formData, repositoryId: e.target.value })}
          >
            <option value="">All Repositories</option>
            {repositories.map((repo) => (
              <option key={repo.id} value={repo.id}>{repo.fullName}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Start Date *
            </label>
            <Input
              type="date"
              value={formData.dateRangeStart}
              max={today}
              onChange={(e) => setFormData({ ...formData, dateRangeStart: e.target.value })}
              error={errors.dateRangeStart}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              End Date *
            </label>
            <Input
              type="date"
              value={formData.dateRangeEnd}
              max={today}
              onChange={(e) => setFormData({ ...formData, dateRangeEnd: e.target.value })}
              error={errors.dateRangeEnd}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit">
            <FileText className="mr-2 h-4 w-4" />
            Generate Report
          </Button>
        </div>
      </form>
    </Modal>
  )
}


// Report Card Component
function ReportCard({
  report,
  onDownload,
  onRetry,
  onDelete,
}: {
  report: GeneratedReport
  onDownload: (report: GeneratedReport) => void
  onRetry: (report: GeneratedReport) => void
  onDelete: (report: GeneratedReport) => void
}) {
  const isPdf = report.format === 'PDF'
  const isCompleted = report.status === 'COMPLETED'
  const isFailed = report.status === 'FAILED'
  const isGenerating = report.status === 'GENERATING' || report.status === 'PENDING'

  return (
    <Card hover={isCompleted}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg',
              isPdf
                ? 'bg-red-100 dark:bg-red-900/30'
                : 'bg-green-100 dark:bg-green-900/30'
            )}>
              {isPdf ? (
                <FileText className={cn('h-5 w-5', 'text-red-600 dark:text-red-400')} />
              ) : (
                <FileSpreadsheet className={cn('h-5 w-5', 'text-green-600 dark:text-green-400')} />
              )}
            </div>
            <div>
              <h3 className="font-medium text-slate-900 dark:text-slate-100">
                {report.name}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {getReportTypeLabel(report.type)}
              </p>
            </div>
          </div>
          <span className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
            getStatusColor(report.status)
          )}>
            {getStatusIcon(report.status)}
            {report.status}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(report.dateRangeStart)} - {formatDate(report.dateRangeEnd)}</span>
          </div>
          {report.repository && (
            <div className="flex items-center gap-1">
              <FolderOpen className="h-4 w-4" />
              <span>{report.repository.name}</span>
            </div>
          )}
          {report.fileSize && (
            <span className="text-slate-500 dark:text-slate-500">
              {formatFileSize(report.fileSize)}
            </span>
          )}
        </div>

        {isFailed && report.errorMessage && (
          <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
            {report.errorMessage}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Created {formatDateTime(report.createdAt)}
          </span>
          <div className="flex items-center gap-2">
            {isCompleted && (
              <Button
                size="sm"
                onClick={() => onDownload(report)}
              >
                <Download className="mr-1 h-3 w-3" />
                Download
              </Button>
            )}
            {isFailed && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onRetry(report)}
              >
                <RefreshCw className="mr-1 h-3 w-3" />
                Retry
              </Button>
            )}
            {!isGenerating && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDelete(report)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Main ReportsPage component
export function ReportsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<ReportType | 'ALL'>('ALL')
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('ALL')
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false)
  const [reports, setReports] = useState<GeneratedReport[]>([])
  const [repositories, setRepositories] = useState<Repository[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const reposData = await githubService.getRepositories().catch(() => [])
        const repos = Array.isArray(reposData) ? reposData : (reposData.data || reposData.repositories || [])
        setRepositories(repos)
      } catch (err) {
        console.error('Failed to fetch repositories:', err)
      }
    }
    fetchData()
  }, [])

  // Filter reports
  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesSearch = report.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesType = typeFilter === 'ALL' || report.type === typeFilter
      const matchesStatus = statusFilter === 'ALL' || report.status === statusFilter
      return matchesSearch && matchesType && matchesStatus
    })
  }, [reports, searchQuery, typeFilter, statusFilter])

  // Summary stats
  const stats = useMemo(() => {
    const total = reports.length
    const completed = reports.filter(r => r.status === 'COMPLETED').length
    const generating = reports.filter(r => r.status === 'GENERATING' || r.status === 'PENDING').length
    const failed = reports.filter(r => r.status === 'FAILED').length
    return { total, completed, generating, failed }
  }, [reports])

  const handleGenerateReport = (data: GenerateReportFormData) => {
    // In a real app, this would call the API
    const newReport: GeneratedReport = {
      id: String(Date.now()),
      name: data.name,
      type: data.type,
      format: data.format,
      status: 'GENERATING',
      repositoryId: data.repositoryId || undefined,
      repository: data.repositoryId ? repositories.find(r => r.id === data.repositoryId) : undefined,
      dateRangeStart: data.dateRangeStart,
      dateRangeEnd: data.dateRangeEnd,
      createdAt: new Date().toISOString(),
    }
    setReports([newReport, ...reports])
    console.log('Generating report:', data)
  }

  const handleDownload = (report: GeneratedReport) => {
    // In a real app, this would trigger a download
    console.log('Downloading report:', report.downloadUrl)
    window.open(report.downloadUrl, '_blank')
  }

  const handleRetry = (report: GeneratedReport) => {
    // In a real app, this would retry the generation
    setReports(reports.map(r => 
      r.id === report.id ? { ...r, status: 'GENERATING' as ReportStatus, errorMessage: undefined } : r
    ))
    console.log('Retrying report:', report.id)
  }

  const handleDelete = (report: GeneratedReport) => {
    // In a real app, this would call the API
    setReports(reports.filter(r => r.id !== report.id))
    console.log('Deleting report:', report.id)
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
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
            <FileText className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Reports</h1>
            <p className="text-slate-500 dark:text-slate-400">
              Generate and download reports
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setIsGenerateModalOpen(true)}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={() => setIsGenerateModalOpen(true)}>
            <FileText className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                <FileText className="h-5 w-5 text-slate-600 dark:text-slate-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.total}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Total Reports</div>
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
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.completed}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Completed</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Loader2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.generating}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Generating</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/30">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.failed}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Failed</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <Input
            type="text"
            placeholder="Search reports..."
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
              Type: {typeFilter === 'ALL' ? 'All' : getReportTypeLabel(typeFilter)}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTypeFilter('ALL')}
          >
            All Types
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTypeFilter('DEVELOPER_METRICS')}
          >
            Developer Metrics
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTypeFilter('TEAM_METRICS')}
          >
            Team Metrics
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTypeFilter('PROJECT_METRICS')}
          >
            Project Metrics
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTypeFilter('SPRINT_REPORT')}
          >
            Sprint Report
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setTypeFilter('COVERAGE_REPORT')}
          >
            Coverage Report
          </button>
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
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('COMPLETED')}
          >
            Completed
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('GENERATING')}
          >
            Generating
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setStatusFilter('FAILED')}
          >
            Failed
          </button>
        </Dropdown>
      </motion.div>

      {/* Reports List */}
      <motion.div variants={itemVariants} className="space-y-4">
        {filteredReports.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                No reports found
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery || typeFilter !== 'ALL' || statusFilter !== 'ALL'
                  ? 'Try adjusting your filters'
                  : 'Generate your first report to get started'}
              </p>
              {!searchQuery && typeFilter === 'ALL' && statusFilter === 'ALL' && (
                <Button className="mt-4" onClick={() => setIsGenerateModalOpen(true)}>
                  <FileText className="mr-2 h-4 w-4" />
                  Generate Report
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredReports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onDownload={handleDownload}
                onRetry={handleRetry}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Generate Report Modal */}
      <GenerateReportModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onSubmit={handleGenerateReport}
        repositories={repositories}
      />
    </motion.div>
  )
}
