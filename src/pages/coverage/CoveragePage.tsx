import { useState, useEffect } from 'react'

import {
    BarChart,
    Activity,
    FileCode,
    GitBranch,
    Calendar,
    AlertCircle,
    TrendingUp,
    TrendingDown,
    ChevronDown
} from 'lucide-react'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'
import { format } from 'date-fns'

import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dropdown, DropdownItem } from '@/components/ui/dropdown'
import { PageLoader } from '@/components/common/PageLoader'

import { coverageService } from '@/services/coverage.service'
import { repositoriesService } from '@/services/repositories.service'
import type { Repository } from '@/types'
import { cn } from '@/lib/utils'

// Types based on the backend DTOs
interface CoverageModule {
    id: string
    modulePath: string
    linesTotal: number
    linesCovered: number
    coveragePercentage: number
}

interface CoverageReport {
    id: string
    repositoryId: string
    coveragePercentage?: number
    linesCovered?: number
    linesTotal?: number
    branch?: string
    commitSha?: string
    createdAt: string
    modules?: CoverageModule[]
    previousCoveragePercentage?: number
    coverageDelta?: number
}

export const CoveragePage = () => {
    const [repositories, setRepositories] = useState<Repository[]>([])
    const [selectedRepoId, setSelectedRepoId] = useState<string>('all')
    const [latestReport, setLatestReport] = useState<CoverageReport | null>(null)
    const [history, setHistory] = useState<CoverageReport[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchRepositories = async () => {
            try {
                const data = await repositoriesService.getAll()
                setRepositories(data)
            } catch (err) {
                console.error('Failed to fetch repositories:', err)
            }
        }
        fetchRepositories()
    }, [])

    useEffect(() => {
        const fetchCoverageData = async () => {
            setIsLoading(true)
            setError('')
            try {
                const filters = selectedRepoId !== 'all' ? { repositoryId: selectedRepoId } : {}

                // Fetch list for history/trends
                const listResponse = await coverageService.getAll({
                    ...filters,
                    limit: 20, // Get last 20 reports for trend
                })

                // Sort history by date ascending for chart
                const sortedHistory = [...listResponse.reports].sort((a, b) =>
                    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                )
                setHistory(sortedHistory)

                // Get latest report details
                if (selectedRepoId !== 'all') {
                    try {
                        const latest = await coverageService.getLatest(selectedRepoId)
                        setLatestReport(latest)
                    } catch {
                        // Fallback to first in list if latest endpoint fails or returns 404
                        setLatestReport(sortedHistory.length > 0 ? sortedHistory[sortedHistory.length - 1] : null)
                    }
                } else {
                    // If 'all' selected, we can't show specific file breakdown, but we can show aggregate trends
                    // For simplicity, clear specific report
                    setLatestReport(null)
                }

            } catch (err) {
                console.error('Failed to fetch coverage data:', err)
                setError('Failed to load coverage data. Please try again.')
            } finally {
                setIsLoading(false)
            }
        }

        fetchCoverageData()
    }, [selectedRepoId])

    if (isLoading && repositories.length === 0) {
        return <PageLoader />
    }

    const getCoverageColor = (percentage?: number) => {
        if (percentage === undefined) return 'text-slate-500'
        if (percentage >= 80) return 'text-emerald-500'
        if (percentage >= 50) return 'text-amber-500'
        return 'text-rose-500'
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                        Code Coverage
                    </h1>
                    <p className="text-slate-400">
                        Track code coverage metrics and trends across repositories
                    </p>
                </div>

                <Dropdown
                    trigger={
                        <button className="flex items-center justify-between w-full sm:w-[240px] px-3 py-2 text-sm bg-slate-900 border border-white/10 rounded-md text-slate-200">
                            <span>
                                {selectedRepoId === 'all'
                                    ? 'All Repositories'
                                    : repositories.find(r => r.id === selectedRepoId)?.name || 'Select Repository'}
                            </span>
                            <ChevronDown className="h-4 w-4 opacity-50" />
                        </button>
                    }
                >
                    <DropdownItem onClick={() => setSelectedRepoId('all')}>
                        All Repositories
                    </DropdownItem>
                    {repositories.map(repo => (
                        <DropdownItem key={repo.id} onClick={() => setSelectedRepoId(repo.id)}>
                            {repo.name}
                        </DropdownItem>
                    ))}
                </Dropdown>
            </div>

            {error ? (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2" />
                    {error}
                </div>
            ) : (
                <>
                    {/* Charts Section */}
                    <Card className="p-6 bg-slate-900/50 border-white/10 backdrop-blur-xl">
                        <h3 className="text-lg font-semibold mb-6 flex items-center">
                            <Activity className="h-5 w-5 mr-2 text-indigo-400" />
                            Coverage Trend
                        </h3>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={history}>
                                    <defs>
                                        <linearGradient id="colorCoverage" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                                    <XAxis
                                        dataKey="createdAt"
                                        stroke="#94a3b8"
                                        tickFormatter={(date) => format(new Date(date), 'MMM d')}
                                        tick={{ fontSize: 12 }}
                                    />
                                    <YAxis
                                        stroke="#94a3b8"
                                        domain={[0, 100]}
                                        tick={{ fontSize: 12 }}
                                        unit="%"
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }}
                                        itemStyle={{ color: '#cbd5e1' }}
                                        labelFormatter={(date) => format(new Date(date), 'PPP p')}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="coveragePercentage"
                                        stroke="#6366f1"
                                        fillOpacity={1}
                                        fill="url(#colorCoverage)"
                                        name="Coverage"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>

                    {/* Metrics Grid */}
                    {latestReport && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Card className="p-4 bg-slate-900/50 border-white/10">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                                        <BarChart className="h-5 w-5" />
                                    </div>
                                    {latestReport.coverageDelta !== undefined && (
                                        <Badge variant="outline" className={cn("ml-2 font-mono",
                                            latestReport.coverageDelta > 0 ? "text-emerald-400 border-emerald-500/20 bg-emerald-500/10" :
                                                latestReport.coverageDelta < 0 ? "text-rose-400 border-rose-500/20 bg-rose-500/10" :
                                                    "text-slate-400 border-white/10"
                                        )}>
                                            {latestReport.coverageDelta > 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                                            {Math.abs(latestReport.coverageDelta).toFixed(2)}%
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-sm text-slate-400 mb-1">Total Coverage</p>
                                <p className={cn("text-2xl font-bold", getCoverageColor(latestReport.coveragePercentage))}>
                                    {latestReport.coveragePercentage?.toFixed(2)}%
                                </p>
                            </Card>

                            <Card className="p-4 bg-slate-900/50 border-white/10">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                                        <FileCode className="h-5 w-5" />
                                    </div>
                                </div>
                                <p className="text-sm text-slate-400 mb-1">Lines Covered</p>
                                <p className="text-2xl font-bold text-white">
                                    {latestReport.linesCovered?.toLocaleString()} <span className="text-sm text-slate-500 font-normal">/ {latestReport.linesTotal?.toLocaleString()}</span>
                                </p>
                            </Card>

                            <Card className="p-4 bg-slate-900/50 border-white/10">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="p-2 rounded-lg bg-violet-500/10 text-violet-400">
                                        <GitBranch className="h-5 w-5" />
                                    </div>
                                </div>
                                <p className="text-sm text-slate-400 mb-1">Branch</p>
                                <p className="text-2xl font-bold text-white">
                                    {latestReport.branch || 'master'}
                                </p>
                            </Card>

                            <Card className="p-4 bg-slate-900/50 border-white/10">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
                                        <Calendar className="h-5 w-5" />
                                    </div>
                                </div>
                                <p className="text-sm text-slate-400 mb-1">Latest Report</p>
                                <p className="text-sm font-medium text-white">
                                    {format(new Date(latestReport.createdAt), 'MMM d, yyyy')}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {format(new Date(latestReport.createdAt), 'HH:mm')}
                                </p>
                            </Card>
                        </div>
                    )}

                    {/* File Breakdown */}
                    {latestReport?.modules && latestReport.modules.length > 0 && (
                        <Card className="bg-slate-900/50 border-white/10 backdrop-blur-xl overflow-hidden">
                            <div className="p-6 border-b border-white/5">
                                <h3 className="text-lg font-semibold flex items-center">
                                    <FileCode className="h-5 w-5 mr-2 text-indigo-400" />
                                    File Breakdown
                                </h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-white/5 text-slate-400">
                                        <tr>
                                            <th className="px-6 py-3 font-medium">File Path</th>
                                            <th className="px-6 py-3 font-medium text-right">Lines</th>
                                            <th className="px-6 py-3 font-medium text-right">Covered</th>
                                            <th className="px-6 py-3 font-medium text-right">Coverage</th>
                                            <th className="px-6 py-3 font-medium w-[200px]">Using</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {latestReport.modules.map(mod => (
                                            <tr key={mod.id} className="hover:bg-white/5 transition-colors">
                                                <td className="px-6 py-3 font-medium text-slate-200">
                                                    {mod.modulePath}
                                                </td>
                                                <td className="px-6 py-3 text-right text-slate-400">
                                                    {mod.linesTotal}
                                                </td>
                                                <td className="px-6 py-3 text-right text-slate-400">
                                                    {mod.linesCovered}
                                                </td>
                                                <td className="px-6 py-3 text-right">
                                                    <span className={cn("font-bold", getCoverageColor(mod.coveragePercentage))}>
                                                        {mod.coveragePercentage.toFixed(1)}%
                                                    </span>
                                                </td>
                                                <td className="px-6 py-3">
                                                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                                                        <div
                                                            className={cn("h-full rounded-full",
                                                                mod.coveragePercentage >= 80 ? "bg-emerald-500" :
                                                                    mod.coveragePercentage >= 50 ? "bg-amber-500" : "bg-rose-500"
                                                            )}
                                                            style={{ width: `${mod.coveragePercentage}%` }}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    )}
                </>
            )}
        </div>
    )
}
