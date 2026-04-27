import { useState, useEffect, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Clock,
    PlayCircle,
    Rocket,
    AlertCircle,
    GitCommit,
    Bug,
    Activity,
    BarChart2,
    List,
    Edit,
    Trash2,
    MoreVertical,
    Inbox,
} from 'lucide-react'
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
    Dropdown,
    ConfirmDialog,
    ErrorBoundary,
    Skeleton,
    SectionError,
    EmptyState
} from '@/components/ui'
import { PageLoader } from '@/components/common/PageLoader'
import { ExportButton } from '@/components/common/ExportButton'
import { ProtectedButton } from '@/rbac/components/ProtectedButton'
import { cn, getScoreColor } from '@/lib/utils'
import { releasesService } from '@/services'
import { calculateAggregatedMetrics } from '@/utils'
import type { Release, ReleaseStatus } from '@/types'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardNavigation'
import { usePrefetch } from '@/hooks/usePrefetch'
import { KeyboardShortcutsHelp, releaseDetailShortcuts } from '@/components/common/KeyboardShortcutsHelp'

// Extended Release type to include metrics (same as ReleasesPage)
interface ReleaseWithMetrics extends Release {
    bugsOpen?: number
    avgDqs?: number
    avgCoverage?: number
    totalCommits?: number
    testsPassRate?: number
}

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1 },
    },
}

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

function getStatusIcon(status: ReleaseStatus) {
    switch (status) {
        case 'IN_PROGRESS':
            return <PlayCircle className="h-4 w-4" aria-hidden="true" />
        case 'RELEASED':
            return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        case 'READY':
            return <Rocket className="h-4 w-4" aria-hidden="true" />
        case 'PLANNING':
            return <Clock className="h-4 w-4" aria-hidden="true" />
    }
}

function getStatusColor(status: ReleaseStatus) {
    switch (status) {
        case 'IN_PROGRESS':
            return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
        case 'RELEASED':
            return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
        case 'READY':
            return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
        case 'PLANNING':
            return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
    }
}

function formatDate(dateString?: string): string {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    })
}

function getReadinessColor(score: number): string {
    if (score >= 90) return 'text-green-600 dark:text-green-400'
    if (score >= 70) return 'text-blue-600 dark:text-blue-400'
    if (score >= 50) return 'text-amber-600 dark:text-amber-400'
    return 'text-red-600 dark:text-red-400'
}

/**
 * Get readiness status text label for non-color indicator (WCAG 2.1 AA compliance)
 */
function getReadinessLabel(score: number): string {
    if (score >= 90) return '✓ Ready'
    if (score >= 70) return '◐ Almost Ready'
    if (score >= 50) return '◔ In Progress'
    return '○ Needs Work'
}

/**
 * Format release data for export including sprint and commit information
 */
function formatReleaseDataForExport(release: ReleaseWithMetrics, aggregatedMetrics: any) {
    // Main release information
    const releaseData = {
        id: release.id,
        name: release.name,
        version: release.version,
        description: release.description || '',
        status: release.status,
        readinessScore: release.readinessScore,
        targetDate: release.targetDate || '',
        releasedAt: release.releasedAt || '',
        createdAt: release.createdAt,
        // Aggregated metrics
        totalCommits: aggregatedMetrics.totalCommits,
        avgDqs: aggregatedMetrics.avgDqs,
        avgCoverage: aggregatedMetrics.avgCoverage,
        testsPassRate: aggregatedMetrics.testsPassRate,
        openBugs: aggregatedMetrics.openBugs,
        // Sprint count
        totalSprints: release.sprints.length,
    }

    // Sprint data
    const sprintData = release.sprints.map(sprint => ({
        sprintId: sprint.id,
        sprintName: sprint.name,
        teamName: sprint.team?.name || 'Unknown',
        status: sprint.status,
        startDate: sprint.startDate,
        endDate: sprint.endDate,
        totalCommits: sprint.report?.totalCommits || 0,
        featureCommits: sprint.report?.featureCommits || 0,
        bugfixCommits: sprint.report?.bugfixCommits || 0,
        bugsIntroduced: sprint.report?.bugsIntroduced || 0,
        bugsFixed: sprint.report?.bugsFixed || 0,
        avgDqs: sprint.report?.avgDqs || 0,
        avgCoverage: sprint.report?.avgCoverage || 0,
    }))

    return {
        release: releaseData,
        sprints: sprintData,
    }
}

/**
 * Flatten release data for CSV export
 * Creates one row per sprint with release information repeated
 */
function flattenReleaseDataForCSV(release: ReleaseWithMetrics, aggregatedMetrics: any) {
    if (release.sprints.length === 0) {
        // If no sprints, return just the release data
        return [{
            releaseId: release.id,
            releaseName: release.name,
            releaseVersion: release.version,
            releaseStatus: release.status,
            readinessScore: release.readinessScore,
            targetDate: release.targetDate || '',
            releasedAt: release.releasedAt || '',
            totalCommits: aggregatedMetrics.totalCommits,
            avgDqs: aggregatedMetrics.avgDqs,
            avgCoverage: aggregatedMetrics.avgCoverage,
            testsPassRate: aggregatedMetrics.testsPassRate,
            openBugs: aggregatedMetrics.openBugs,
            sprintId: '',
            sprintName: '',
            sprintTeam: '',
            sprintStatus: '',
            sprintStartDate: '',
            sprintEndDate: '',
            sprintCommits: 0,
            sprintFeatureCommits: 0,
            sprintBugfixCommits: 0,
            sprintBugsIntroduced: 0,
            sprintBugsFixed: 0,
            sprintAvgDqs: 0,
            sprintAvgCoverage: 0,
        }]
    }

    // Create one row per sprint
    return release.sprints.map(sprint => ({
        releaseId: release.id,
        releaseName: release.name,
        releaseVersion: release.version,
        releaseStatus: release.status,
        readinessScore: release.readinessScore,
        targetDate: release.targetDate || '',
        releasedAt: release.releasedAt || '',
        totalCommits: aggregatedMetrics.totalCommits,
        avgDqs: aggregatedMetrics.avgDqs,
        avgCoverage: aggregatedMetrics.avgCoverage,
        testsPassRate: aggregatedMetrics.testsPassRate,
        openBugs: aggregatedMetrics.openBugs,
        sprintId: sprint.id,
        sprintName: sprint.name,
        sprintTeam: sprint.team?.name || 'Unknown',
        sprintStatus: sprint.status,
        sprintStartDate: sprint.startDate,
        sprintEndDate: sprint.endDate,
        sprintCommits: sprint.report?.totalCommits || 0,
        sprintFeatureCommits: sprint.report?.featureCommits || 0,
        sprintBugfixCommits: sprint.report?.bugfixCommits || 0,
        sprintBugsIntroduced: sprint.report?.bugsIntroduced || 0,
        sprintBugsFixed: sprint.report?.bugsFixed || 0,
        sprintAvgDqs: sprint.report?.avgDqs || 0,
        sprintAvgCoverage: sprint.report?.avgCoverage || 0,
    }))
}

/**
 * Skeleton loader for metric cards
 */
function MetricCardSkeleton() {
    return (
        <Card>
            <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                <Skeleton variant="circular" height={48} width={48} className="mb-3" />
                <Skeleton height={36} width={80} className="mb-2" />
                <Skeleton height={14} width={100} />
            </CardContent>
        </Card>
    )
}

/**
 * Skeleton loader for readiness gauge card
 */
function ReadinessGaugeSkeleton() {
    return (
        <Card>
            <CardContent className="p-6 flex flex-col items-center justify-center text-center">
                <Skeleton height={16} width={120} className="mb-2" />
                <Skeleton variant="circular" height={140} width={140} className="my-4" />
                <Skeleton height={14} width={100} className="mt-2" />
            </CardContent>
        </Card>
    )
}

// Gauge Component with enhanced visualization
function ReadinessGauge({ 
    score, 
    size = "large",
    breakdown,
    trend
}: { 
    score: number
    size?: "small" | "large"
    breakdown?: {
        avgDqs: number
        avgCoverage: number
        testsPassRate: number
        bugsOpen: number
    }
    trend?: number
}) {
    const radius = size === "large" ? 60 : 40
    const stroke = size === "large" ? 12 : 8
    const circumference = 2 * Math.PI * radius
    const strokeDashoffset = circumference - (score / 100) * circumference
    const dim = size === "large" ? 140 : 96
    const center = dim / 2

    // Generate aria-label for accessibility
    const readinessLabel = score >= 90 ? "Ready for Launch" : score >= 70 ? "Almost Ready" : "Work in Progress"
    const ariaLabel = `Readiness score gauge showing ${score} percent, status: ${readinessLabel}`
    const descriptionId = `readiness-gauge-desc-${score}-${size}`
    
    // Generate data summary for screen readers
    let dataSummary = `Release readiness score is ${score} out of 100.`
    if (breakdown) {
        dataSummary += ` Average DQS: ${breakdown.avgDqs.toFixed(1)}, Coverage: ${breakdown.avgCoverage.toFixed(1)}%, Test pass rate: ${breakdown.testsPassRate.toFixed(1)}%, Open bugs: ${breakdown.bugsOpen}.`
    }
    if (trend !== undefined && trend !== 0) {
        dataSummary += ` Trend: ${trend > 0 ? 'increased' : 'decreased'} by ${Math.abs(trend)} points.`
    }

    return (
        <div className="flex flex-col items-center gap-4">
            <div 
                className={`relative flex items-center justify-center`} 
                style={{ width: dim, height: dim }}
                role="img"
                aria-label={ariaLabel}
                aria-describedby={descriptionId}
            >
                <svg className="transform -rotate-90 w-full h-full" aria-hidden="true">
                    <circle
                        cx={center}
                        cy={center}
                        r={radius}
                        stroke="currentColor"
                        strokeWidth={stroke}
                        fill="none"
                        className="text-slate-200 dark:text-slate-700"
                    />
                    <motion.circle
                        cx={center}
                        cy={center}
                        r={radius}
                        stroke="currentColor"
                        strokeWidth={stroke}
                        fill="none"
                        strokeLinecap="round"
                        className={getReadinessColor(score)}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        style={{ strokeDasharray: circumference }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
                    <span className={cn('font-bold', getReadinessColor(score), size === "large" ? "text-4xl" : "text-2xl")}>
                        {score}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">%</span>
                </div>
            </div>

            {/* Non-color text label indicator for WCAG 2.1 AA compliance */}
            <div className="text-center">
                <span className={cn('text-sm font-semibold', getReadinessColor(score))}>
                    {getReadinessLabel(score)}
                </span>
            </div>

            {/* Hidden description for screen readers */}
            <div id={descriptionId} className="sr-only">
                {dataSummary}
            </div>

            {/* Trend Indicator */}
            {trend !== undefined && trend !== 0 && (
                <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                        "flex items-center gap-1 text-sm font-medium px-2 py-1 rounded-full",
                        trend > 0 
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    )}
                    role="status"
                    aria-label={`Readiness score trend: ${trend > 0 ? 'increased' : 'decreased'} by ${Math.abs(trend)} percent`}
                >
                    {trend > 0 ? (
                        <>
                            <ArrowLeft className="h-3 w-3 rotate-90" aria-hidden="true" />
                            <span>+{trend}%</span>
                            <span className="ml-1 text-xs">↑ Up</span>
                        </>
                    ) : (
                        <>
                            <ArrowLeft className="h-3 w-3 -rotate-90" aria-hidden="true" />
                            <span>{trend}%</span>
                            <span className="ml-1 text-xs">↓ Down</span>
                        </>
                    )}
                </motion.div>
            )}

            {/* Breakdown */}
            {breakdown && size === "large" && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="w-full space-y-2 text-xs"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Avg DQS</span>
                        <span className={cn("font-medium", getScoreColor(breakdown.avgDqs))}>
                            {breakdown.avgDqs.toFixed(1)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Coverage</span>
                        <span className={cn("font-medium", getScoreColor(breakdown.avgCoverage))}>
                            {breakdown.avgCoverage.toFixed(1)}%
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Tests Pass</span>
                        <span className={cn("font-medium", getScoreColor(breakdown.testsPassRate))}>
                            {breakdown.testsPassRate.toFixed(1)}%
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Open Bugs</span>
                        <div className="flex items-center gap-1">
                            <span className={cn(
                                "font-medium",
                                breakdown.bugsOpen === 0 
                                    ? "text-green-600 dark:text-green-400"
                                    : breakdown.bugsOpen < 5
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-red-600 dark:text-red-400"
                            )}>
                                {breakdown.bugsOpen}
                            </span>
                            {breakdown.bugsOpen === 0 && (
                                <span className="text-xs text-green-600 dark:text-green-400">✓ None</span>
                            )}
                            {breakdown.bugsOpen > 0 && breakdown.bugsOpen < 5 && (
                                <span className="text-xs text-amber-600 dark:text-amber-400">⚠ Few</span>
                            )}
                            {breakdown.bugsOpen >= 5 && (
                                <span className="text-xs text-red-600 dark:text-red-400">⚠ Many</span>
                            )}
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    )
}

export function ReleaseDetailPage() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const { prefetchReleaseList } = usePrefetch()
    const [release, setRelease] = useState<ReleaseWithMetrics | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState('overview')
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    
    // Section-specific loading and error states
    const [sectionStates, setSectionStates] = useState({
        metrics: { loading: false, error: null as string | null },
        sprints: { loading: false, error: null as string | null },
    })

    // Keyboard shortcuts
    useKeyboardShortcuts({
        'alt+b': () => navigate('/releases'), // Back to releases list
        'alt+1': () => setActiveTab('overview'), // Overview tab
        'alt+2': () => setActiveTab('sprints'), // Sprints tab
        'alt+3': () => setActiveTab('metrics'), // Metrics tab
        'alt+e': () => {
            // Export JSON shortcut
            if (release) {
                const exportBtn = document.querySelector('[data-export-json]') as HTMLButtonElement
                exportBtn?.click()
            }
        },
    })

    // Calculate aggregated metrics from sprint data
    const aggregatedMetrics = useMemo(() => {
        if (!release || !release.sprints) {
            return {
                totalCommits: 0,
                avgDqs: 0,
                openBugs: 0,
                avgCoverage: 0,
                testsPassRate: 0
            }
        }
        return calculateAggregatedMetrics(release.sprints)
    }, [release])

    useEffect(() => {
        const fetchRelease = async () => {
            if (!id) return
            try {
                setLoading(true)
                const data = await releasesService.getById(id)
                setRelease(data)
            } catch (err: any) {
                console.error('Failed to fetch release:', err)
                setError(err.message || 'Failed to load release details')
            } finally {
                setLoading(false)
            }
        }
        fetchRelease()
    }, [id])

    // Prefetch release list after initial load
    useEffect(() => {
        if (!loading && release) {
            // Prefetch release list since users often navigate back
            prefetchReleaseList()
        }
    }, [loading, release, prefetchReleaseList])
    
    // Retry handler for section-specific errors
    const handleSectionRetry = (section: 'metrics' | 'sprints') => {
        setSectionStates(prev => ({
            ...prev,
            [section]: { loading: true, error: null }
        }))
        
        // Simulate retry by refetching the release data
        if (id) {
            releasesService.getById(id)
                .then(data => {
                    setRelease(data)
                    setSectionStates(prev => ({
                        ...prev,
                        [section]: { loading: false, error: null }
                    }))
                })
                .catch((err: any) => {
                    setSectionStates(prev => ({
                        ...prev,
                        [section]: { loading: false, error: err.message || 'Failed to load section' }
                    }))
                })
        }
    }

    const handleDelete = async () => {
        if (!id) return
        try {
            await releasesService.delete(id)
            navigate('/releases')
        } catch (err: any) {
            console.error('Failed to delete release:', err)
            // Ideally show toast notification here
        }
    }

    const handleUpdateStatus = async (status: ReleaseStatus) => {
        if (!id || !release) return
        try {
            const updated = await releasesService.update(id, { ...release as any, status }) // Using partial update
            setRelease({ ...release, status: updated.status })
        } catch (err: any) {
            console.error('Failed to update status:', err)
        }
    }

    if (loading) return <PageLoader />

    if (error || !release) {
        return (
            <div className="flex h-[50vh] flex-col items-center justify-center">
                <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Error Loading Release
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mb-4">{error || 'Release not found'}</p>
                <Button variant="outline" onClick={() => navigate('/releases')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Releases
                </Button>
            </div>
        )
    }

    return (
        <ErrorBoundary>
            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-6 max-w-7xl mx-auto"
                role="main"
                aria-label="Release detail page"
            >
            {/* Header - Mobile Optimized */}
            <motion.div variants={itemVariants} className="flex flex-col gap-4">
                <div className="flex items-start gap-2 sm:gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/releases')} className="mt-1 flex-shrink-0 touch-manipulation min-h-[44px] min-w-[44px]" aria-label="Navigate back to releases list">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <header className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 truncate">
                                {release.name}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="secondary" className="text-sm sm:text-lg px-2 sm:px-3 py-1 font-mono" aria-label={`Version ${release.version}`}>
                                    {release.version}
                                </Badge>
                                <Badge
                                    className={cn('text-xs sm:text-sm px-2 sm:px-3 py-1 flex items-center gap-1.5', getStatusColor(release.status))}
                                    variant="outline"
                                    aria-label={`Release status: ${release.status.replace('_', ' ')}`}
                                >
                                    {getStatusIcon(release.status)}
                                    <span className="hidden sm:inline">{release.status.replace('_', ' ')}</span>
                                    <span className="sm:hidden">{release.status.split('_')[0]}</span>
                                </Badge>
                            </div>
                        </div>
                        <p className="mt-2 text-sm sm:text-base text-slate-500 dark:text-slate-400 line-clamp-2 sm:line-clamp-none">
                            {release.description || 'No description provided.'}
                        </p>
                        <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" aria-hidden="true" />
                                <span className="truncate">Target: <time dateTime={release.targetDate}>{formatDate(release.targetDate)}</time></span>
                            </div>
                            {release.releasedAt && (
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4 text-green-500 flex-shrink-0" aria-hidden="true" />
                                    <span className="truncate">Released: <time dateTime={release.releasedAt}>{formatDate(release.releasedAt)}</time></span>
                                </div>
                            )}
                            <div className="flex items-center gap-2">
                                <Clock className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" aria-hidden="true" />
                                <span className="truncate">Created: <time dateTime={release.createdAt}>{formatDate(release.createdAt)}</time></span>
                            </div>
                        </div>
                    </header>
                </div>

                {/* Action Buttons - Mobile Optimized */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <ExportButton
                        data={[formatReleaseDataForExport(release, aggregatedMetrics)]}
                        filename={`release-${release.version}-${release.name.replace(/\s+/g, '-').toLowerCase()}`}
                        format="json"
                        variant="outline"
                        size="sm"
                        className="touch-manipulation min-h-[44px]"
                        data-export-json
                    >
                        <span className="hidden sm:inline">Export JSON</span>
                        <span className="sm:hidden">JSON</span>
                    </ExportButton>

                    <ExportButton
                        data={flattenReleaseDataForCSV(release, aggregatedMetrics)}
                        filename={`release-${release.version}-${release.name.replace(/\s+/g, '-').toLowerCase()}`}
                        format="csv"
                        variant="outline"
                        size="sm"
                        className="touch-manipulation min-h-[44px]"
                    >
                        <span className="hidden sm:inline">Export CSV</span>
                        <span className="sm:hidden">CSV</span>
                    </ExportButton>

                    <ProtectedButton permission="release:update">
                        <Button variant="outline" size="sm" className="touch-manipulation min-h-[44px]">
                            <Edit className="mr-0 sm:mr-2 h-4 w-4" />
                            <span className="hidden sm:inline">Edit</span>
                        </Button>
                    </ProtectedButton>

                    <Dropdown
                        trigger={
                            <Button variant="outline" size="sm" className="touch-manipulation min-h-[44px] min-w-[44px]">
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        }
                        align="end"
                    >
                        <div className="p-1">
                            <div className="px-2 py-1.5 text-xs font-semibold text-slate-500">Change Status</div>
                            {['PLANNING', 'IN_PROGRESS', 'READY', 'RELEASED'].map((s) => (
                                <button
                                    key={s}
                                    className={cn(
                                        "flex w-full items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-slate-100 focus:bg-slate-100 dark:hover:bg-slate-800 touch-manipulation min-h-[44px]",
                                        release.status === s && "bg-slate-50 dark:bg-slate-800 font-medium"
                                    )}
                                    onClick={() => handleUpdateStatus(s as ReleaseStatus)}
                                    disabled={release.status === s}
                                >
                                    {getStatusIcon(s as ReleaseStatus)}
                                    <span className="ml-2">{s.replace('_', ' ')}</span>
                                </button>
                            ))}
                            <div className="my-1 h-px bg-slate-200 dark:bg-slate-700" />
                            <ProtectedButton permission="release:delete">
                                <button
                                    className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm text-red-600 outline-none transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/20 touch-manipulation min-h-[44px]"
                                    onClick={() => setIsDeleteModalOpen(true)}
                                >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Release
                                </button>
                            </ProtectedButton>
                        </div>
                    </Dropdown>
                </div>
            </motion.div>

            {/* Main Content Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="sprints">Sprints ({release.sprints.length})</TabsTrigger>
                    <TabsTrigger value="metrics">Detailed Metrics</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                    {/* Key Metrics Grid */}
                    {sectionStates.metrics.loading ? (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                            <ReadinessGaugeSkeleton />
                            <MetricCardSkeleton />
                            <MetricCardSkeleton />
                            <MetricCardSkeleton />
                        </div>
                    ) : sectionStates.metrics.error ? (
                        <Card>
                            <CardContent className="p-6">
                                <SectionError
                                    title="Failed to load metrics"
                                    message={sectionStates.metrics.error}
                                    onRetry={() => handleSectionRetry('metrics')}
                                />
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardContent className="p-6 flex flex-col items-center justify-center text-center">
                                <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">Readiness Score</h3>
                                <ReadinessGauge 
                                    score={release.readinessScore}
                                    breakdown={{
                                        avgDqs: aggregatedMetrics.avgDqs,
                                        avgCoverage: aggregatedMetrics.avgCoverage,
                                        testsPassRate: aggregatedMetrics.testsPassRate,
                                        bugsOpen: aggregatedMetrics.openBugs
                                    }}
                                    trend={0} // TODO: Calculate trend from historical data
                                />
                                <p className={cn("text-sm font-medium mt-2", getReadinessColor(release.readinessScore))}>
                                    {release.readinessScore >= 90 ? "Ready for Launch" : release.readinessScore >= 70 ? "Almost Ready" : "Work in Progress"}
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-3">
                                    <GitCommit className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                </div>
                                <div className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                                    {aggregatedMetrics.totalCommits}
                                </div>
                                <div className="text-sm text-slate-500 dark:text-slate-400">Total Commits</div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                                <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-full mb-3">
                                    <Activity className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div className={cn("text-3xl font-bold", getScoreColor(aggregatedMetrics.avgDqs))}>
                                    {aggregatedMetrics.avgDqs > 0 ? aggregatedMetrics.avgDqs.toFixed(1) : '-'}
                                </div>
                                <div className="text-sm text-slate-500 dark:text-slate-400">Average DQS</div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                                <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full mb-3">
                                    <Bug className="h-6 w-6 text-red-600 dark:text-red-400" />
                                </div>
                                <div className={cn("text-3xl font-bold", aggregatedMetrics.openBugs > 0 ? "text-red-600" : "text-green-600")}>
                                    {aggregatedMetrics.openBugs}
                                </div>
                                <div className="text-sm text-slate-500 dark:text-slate-400">Open Bugs</div>
                            </CardContent>
                        </Card>
                    </div>
                    )}

                    {/* Recent Activity / Associated Sprints Preview */}
                    <div className="grid gap-6 md:grid-cols-2">
                        <Card className="md:col-span-2">
                            <CardHeader>
                                <CardTitle>Associated Sprints</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {sectionStates.sprints.loading ? (
                                    <div className="space-y-4">
                                        {Array.from({ length: 3 }).map((_, i) => (
                                            <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                                <div className="flex items-center gap-4 flex-1">
                                                    <Skeleton variant="rectangular" height={40} width={40} />
                                                    <div className="flex-1 space-y-2">
                                                        <Skeleton height={20} width="40%" />
                                                        <Skeleton height={14} width="60%" />
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <Skeleton height={24} width={80} />
                                                    <Skeleton height={40} width={100} className="hidden sm:block" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : sectionStates.sprints.error ? (
                                    <SectionError
                                        title="Failed to load sprints"
                                        message={sectionStates.sprints.error}
                                        onRetry={() => handleSectionRetry('sprints')}
                                    />
                                ) : release.sprints.length === 0 ? (
                                    <EmptyState
                                        icon={Inbox}
                                        title="No sprints yet"
                                        description="This release doesn't have any associated sprints. Sprints will appear here once they are linked to this release."
                                        size="md"
                                    />
                                ) : (
                                    <div className="space-y-4">
                                        {release.sprints.map(sprint => (
                                            <div key={sprint.id} className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                                <div className="flex items-center gap-4">
                                                    <div className="p-2 bg-white dark:bg-slate-800 rounded-md shadow-sm">
                                                        <List className="h-5 w-5 text-slate-500" />
                                                    </div>
                                                    <div>
                                                        <Link to={`/sprints/${sprint.id}`} className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600">
                                                            {sprint.name}
                                                        </Link>
                                                        <div className="text-sm text-slate-500 dark:text-slate-400">
                                                            {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <Badge variant="outline">{sprint.status}</Badge>
                                                    <div className="text-right hidden sm:block">
                                                        <div className="text-sm font-medium">{sprint.team?.name || 'Unknown Team'}</div>
                                                        <div className="text-xs text-slate-500">Team</div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="sprints">
                    <Card>
                        <CardHeader>
                            <CardTitle>Sprints in Release {release.version}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {sectionStates.sprints.loading ? (
                                <div className="space-y-2">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <div key={i} className="py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 last:border-0">
                                            <div className="flex flex-col gap-2 flex-1">
                                                <Skeleton height={20} width="40%" />
                                                <Skeleton height={14} width="60%" />
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <Skeleton height={16} width={100} />
                                                <Skeleton height={24} width={80} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : sectionStates.sprints.error ? (
                                <SectionError
                                    title="Failed to load sprints"
                                    message={sectionStates.sprints.error}
                                    onRetry={() => handleSectionRetry('sprints')}
                                />
                            ) : release.sprints.length === 0 ? (
                                <EmptyState
                                    icon={Inbox}
                                    title="No sprints in this release"
                                    description="This release doesn't have any associated sprints yet. Sprints can be linked to this release from the sprint management page."
                                    size="lg"
                                />
                            ) : (
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {release.sprints.map(sprint => (
                                        <div key={sprint.id} className="py-4 flex items-center justify-between">
                                            <div className="flex flex-col">
                                                <Link to={`/sprints/${sprint.id}`} className="font-medium hover:underline">{sprint.name}</Link>
                                                <span className="text-sm text-slate-500">{formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}</span>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <div className="text-sm">
                                                    <span className="text-slate-500">Avg DQS: </span>
                                                    <span className={getScoreColor((sprint.report?.avgDqs || 0))}>{(sprint.report?.avgDqs || 0).toFixed(1)}</span>
                                                </div>
                                                <Badge>{sprint.status}</Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="metrics">
                    <Card>
                        <CardHeader>
                            <CardTitle>Detailed Release Metrics</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-64 flex items-center justify-center text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                                <BarChart2 className="h-8 w-8 mr-2" />
                                <span>Detailed charts and analytics coming soon</span>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <ConfirmDialog
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDelete}
                title="Delete Release"
                description={`Are you sure you want to delete "${release.name}"? This action cannot be undone.`}
                confirmText="Delete"
                confirmVariant="destructive"
            />
        </motion.div>
        <KeyboardShortcutsHelp shortcuts={releaseDetailShortcuts} pageName="Release Detail" />
        </ErrorBoundary>
    )
}
