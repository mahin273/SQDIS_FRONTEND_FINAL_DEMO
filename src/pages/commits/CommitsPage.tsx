import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { GitCommit, Calendar, Filter, Search, ChevronLeft, ChevronRight, GitPullRequest, FileCode, Tag } from 'lucide-react'
import { format } from 'date-fns'
import { commitsService, repositoriesService } from '@/services'
import { Commit, Repository, CommitClassification } from '@/types'
import { Button, Input } from '@/components/ui'

const CLASSIFICATION_COLORS: Record<CommitClassification, string> = {
    FEATURE: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    BUGFIX: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    REFACTOR: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    DOCUMENTATION: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    TEST: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    CHORE: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
    STYLE: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    PERFORMANCE: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
}

export const CommitsPage = () => {
    const [commits, setCommits] = useState<Commit[]>([])
    const [repositories, setRepositories] = useState<Repository[]>([])
    const [loading, setLoading] = useState(true)
    const [loadingRepos, setLoadingRepos] = useState(true)

    // Filters
    const [selectedRepo, setSelectedRepo] = useState<string>('')
    const [selectedClassification, setSelectedClassification] = useState<string>('')
    const [searchQuery, setSearchQuery] = useState('')

    // Pagination
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const limit = 10

    useEffect(() => {
        fetchRepositories()
    }, [])

    useEffect(() => {
        fetchCommits()
    }, [page, selectedRepo, selectedClassification])

    const fetchRepositories = async () => {
        try {
            const data = await repositoriesService.getAll()
            setRepositories(data)
        } finally {
            setLoadingRepos(false)
        }
    }

    const fetchCommits = async () => {
        setLoading(true)
        try {
            const data = await commitsService.getAll({
                page,
                limit,
                repositoryId: selectedRepo || undefined,
                classification: selectedClassification || undefined,
                // search: searchQuery || undefined // Backend doesn't support search yet based on interface
            })

            if (Array.isArray(data)) {
                setCommits(data)
                setTotalPages(1)
            } else {
                setCommits(data.items)
                setTotalPages(data.pagination.totalPages)
            }
        } finally {
            setLoading(false)
        }
    }

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setPage(newPage)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        Commits History
                    </h1>
                    <p className="text-slate-400 mt-1">
                        Track and analyze code changes across all repositories
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <Input
                        placeholder="Search commits..."
                        className="w-full sm:w-64 bg-slate-900/50 border-white/10"
                        icon={<Search className="h-4 w-4 text-slate-500" />}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Filters */}
            <div className="bg-slate-900/50 border border-white/5 p-4 rounded-xl flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2 text-sm text-slate-400 mr-2">
                    <Filter className="h-4 w-4" />
                    <span>Filters:</span>
                </div>

                <select
                    className="bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                    value={selectedRepo}
                    onChange={(e) => {
                        setSelectedRepo(e.target.value)
                        setPage(1)
                    }}
                >
                    <option value="">All Repositories</option>
                    {repositories.map(repo => (
                        <option key={repo.id} value={repo.id}>{repo.name}</option>
                    ))}
                </select>

                <select
                    className="bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                    value={selectedClassification}
                    onChange={(e) => {
                        setSelectedClassification(e.target.value)
                        setPage(1)
                    }}
                >
                    <option value="">All Classifications</option>
                    {Object.keys(CLASSIFICATION_COLORS).map(type => (
                        <option key={type} value={type}>{type}</option>
                    ))}
                </select>

                {(selectedRepo || selectedClassification) && (
                    <button
                        onClick={() => {
                            setSelectedRepo('')
                            setSelectedClassification('')
                            setPage(1)
                        }}
                        className="text-xs text-primary-400 hover:text-primary-300 ml-auto"
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {/* List */}
            <div className="bg-slate-900/50 border border-white/5 rounded-xl overflow-hidden backdrop-blur-sm min-h-[400px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center p-20 gap-4">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
                        <p className="text-slate-500 text-sm">Loading commits...</p>
                    </div>
                ) : commits.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 text-center">
                        <div className="h-16 w-16 bg-slate-800/50 rounded-full flex items-center justify-center mb-4">
                            <GitCommit className="h-8 w-8 text-slate-600" />
                        </div>
                        <h3 className="text-lg font-medium text-white">No commits found</h3>
                        <p className="text-slate-400 mt-1 max-w-sm">
                            Try adjusting your filters or checking a different repository.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {commits.map((commit, index) => (
                            <motion.div
                                key={commit.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="p-4 hover:bg-white/[0.02] transition-colors group"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="mt-1 h-10 w-10 rounded-lg bg-slate-800/50 border border-white/5 flex items-center justify-center shrink-0">
                                        <GitCommit className="h-5 w-5 text-slate-400" />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <h3 className="text-sm font-medium text-white truncate hover:underline cursor-pointer decoration-slate-600 underline-offset-4">
                                                    {commit.message}
                                                </h3>
                                                <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                                                    <span className="flex items-center gap-1.5">
                                                        {commit.authorName}
                                                    </span>
                                                    <span className="h-1 w-1 rounded-full bg-slate-700" />
                                                    <span className="flex items-center gap-1.5 font-mono">
                                                        {commit.sha.substring(0, 7)}
                                                    </span>
                                                    <span className="h-1 w-1 rounded-full bg-slate-700" />
                                                    <span className="flex items-center gap-1.5">
                                                        <Calendar className="h-3 w-3" />
                                                        {format(new Date(commit.createdAt), 'MMM d, h:mm a')}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-end gap-2">
                                                <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider border ${CLASSIFICATION_COLORS[commit.classification] || 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                                    }`}>
                                                    {commit.classification}
                                                </span>

                                                <div className="flex items-center gap-3 text-xs">
                                                    <div className="flex items-center gap-1 text-emerald-400">
                                                        <span>+{commit.linesAdded}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1 text-rose-400">
                                                        <span>-{commit.linesDeleted}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 mt-3">
                                            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800/50 border border-white/5 text-xs text-slate-400">
                                                <FileCode className="h-3 w-3" />
                                                {commit.repository?.name || 'Unknown Repo'}
                                            </div>
                                            {commit.churnRatio > 0.5 && (
                                                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400">
                                                    High Churn
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}

                {/* Pagination Footer */}
                {totalPages > 1 && (
                    <div className="px-4 py-3 border-t border-white/5 flex items-center justify-between bg-slate-900/30">
                        <div className="text-xs text-slate-500">
                            Page {page} of {totalPages}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page === 1}
                                onClick={() => handlePageChange(page - 1)}
                                className="h-8 w-8 p-0"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page === totalPages}
                                onClick={() => handlePageChange(page + 1)}
                                className="h-8 w-8 p-0"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
