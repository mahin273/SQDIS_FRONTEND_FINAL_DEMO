import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, GitCommit, FileCode } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Badge, Pagination } from '@/components/ui'
import { cn } from '@/lib/utils'
import { commitsService } from '@/services'
import type { Commit, CommitClassification, PaginatedResponse } from '@/types'

/**
 * Props for the CommitHistoryTable component
 */
interface CommitHistoryTableProps {
  /**
   * ID of the developer whose commit history to display
   */
  developerId: string
  /**
   * Initial number of commits to display per page
   * @default 10
   */
  initialPageSize?: number
}

interface CommitFilter {
  classification?: CommitClassification[]
  dateRange?: { start: string; end: string }
  repository?: string
}

interface PaginationState {
  page: number
  pageSize: number
  total: number
}

const classificationColors: Record<CommitClassification, 'success' | 'warning' | 'default' | 'secondary' | 'danger'> = {
  FEATURE: 'success',
  BUGFIX: 'warning',
  REFACTOR: 'default',
  DOCUMENTATION: 'secondary',
  TEST: 'default',
  CHORE: 'secondary',
  STYLE: 'secondary',
  PERFORMANCE: 'success',
}

/**
 * CommitHistoryTable component displays a paginated table of commits for a developer
 * 
 * Features:
 * - Paginated commit history display
 * - Classification badges for each commit
 * - Click handler to show commit details
 * - Loading and error states
 * - Empty state for no commits
 * - Keyboard navigation support
 * 
 * @example
 * ```tsx
 * <CommitHistoryTable 
 *   developerId="dev-123" 
 *   initialPageSize={20}
 * />
 * ```
 */
export function CommitHistoryTable({ developerId, initialPageSize = 10 }: CommitHistoryTableProps) {
  const [commits, setCommits] = useState<Commit[]>([])
  const [selectedCommit, setSelectedCommit] = useState<Commit | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    pageSize: initialPageSize,
    total: 0,
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchCommits()
  }, [developerId, pagination.page, pagination.pageSize])

  const fetchCommits = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await commitsService.getAll({
        developerId,
        page: pagination.page,
        limit: pagination.pageSize,
      })

      // Handle both paginated and non-paginated responses
      if (response.items && response.pagination) {
        setCommits(response.items)
        setPagination((prev) => ({
          ...prev,
          total: response.pagination.total,
        }))
      } else if (Array.isArray(response)) {
        setCommits(response)
        setPagination((prev) => ({
          ...prev,
          total: response.length,
        }))
      } else {
        setCommits([])
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load commits')
      setCommits([])
    } finally {
      setIsLoading(false)
    }
  }

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }))
  }

  const handleCommitClick = (commit: Commit) => {
    setSelectedCommit(commit)
    // TODO: Show commit details modal
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const totalPages = Math.ceil(pagination.total / pagination.pageSize)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Commit History</CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="flex h-64 flex-col items-center justify-center text-center">
            <GitCommit className="h-12 w-12 text-red-300 dark:text-red-600" />
            <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
              Failed to load commits
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {error}
            </p>
            <button
              onClick={fetchCommits}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        ) : isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          </div>
        ) : commits.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center">
            <GitCommit className="h-12 w-12 text-slate-300 dark:text-slate-600" />
            <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
              No commits found
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              This developer hasn't made any commits yet
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Commit
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Message
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Classification
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Repository
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Changes
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
                    {commits.map((commit) => (
                      <motion.tr
                        key={commit.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-inset"
                        onClick={() => handleCommitClick(commit)}
                        tabIndex={0}
                        role="row"
                        aria-label={`Commit ${commit.sha.substring(0, 7)}: ${commit.message}, classification: ${commit.classification}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleCommitClick(commit)
                          }
                        }}
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-sm">
                          <code className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            {commit.sha.substring(0, 7)}
                          </code>
                        </td>
                        <td className="max-w-md truncate px-4 py-3 text-sm text-slate-900 dark:text-slate-100">
                          {commit.message}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm">
                          <Badge variant={classificationColors[commit.classification]}>
                            {commit.classification}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                          {commit.repository.name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-green-600 dark:text-green-400">
                              +{commit.linesAdded}
                            </span>
                            <span className="text-red-600 dark:text-red-400">
                              -{commit.linesDeleted}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                          <div className="flex flex-col">
                            <span>{formatDate(commit.createdAt)}</span>
                            <span className="text-xs text-slate-500">
                              {formatTime(commit.createdAt)}
                            </span>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="mt-4">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
