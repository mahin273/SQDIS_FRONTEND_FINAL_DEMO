import { useState, useEffect } from 'react'
import { Filter, X } from 'lucide-react'
import { Button, Dropdown, Input } from '@/components/ui'
import { repositoriesService } from '@/services'
import type { CommitClassification, Repository } from '@/types'

/**
 * Filter configuration for commit history
 */
export interface CommitFilter {
  /**
   * Filter by commit classifications
   */
  classification?: CommitClassification[]
  /**
   * Filter by date range
   */
  dateRange?: { start: string; end: string }
  /**
   * Filter by repository ID
   */
  repository?: string
}

/**
 * Props for the CommitFilters component
 */
interface CommitFiltersProps {
  /**
   * Current filter state
   */
  filters: CommitFilter
  /**
   * Callback when filters change
   */
  onFiltersChange: (filters: CommitFilter) => void
}

const COMMIT_CLASSIFICATIONS: CommitClassification[] = [
  'FEATURE',
  'BUGFIX',
  'REFACTOR',
  'DOCUMENTATION',
  'TEST',
  'CHORE',
  'STYLE',
  'PERFORMANCE',
]

/**
 * CommitFilters component provides filtering controls for commit history
 * 
 * Features:
 * - Filter by commit classification (multi-select)
 * - Filter by date range (start and end dates)
 * - Filter by repository
 * - Clear all filters button
 * - Active filter count indicators
 * 
 * @example
 * ```tsx
 * const [filters, setFilters] = useState<CommitFilter>({})
 * 
 * <CommitFilters 
 *   filters={filters}
 *   onFiltersChange={setFilters}
 * />
 * ```
 */
export function CommitFilters({ filters, onFiltersChange }: CommitFiltersProps) {
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [loadingRepos, setLoadingRepos] = useState(false)

  useEffect(() => {
    fetchRepositories()
  }, [])

  const fetchRepositories = async () => {
    try {
      setLoadingRepos(true)
      const data = await repositoriesService.getAll()
      setRepositories(Array.isArray(data) ? data : data.data || [])
    } catch (err) {
      console.error('Failed to fetch repositories:', err)
      setRepositories([])
    } finally {
      setLoadingRepos(false)
    }
  }

  const handleClassificationToggle = (classification: CommitClassification) => {
    const current = filters.classification || []
    const updated = current.includes(classification)
      ? current.filter((c) => c !== classification)
      : [...current, classification]
    
    onFiltersChange({
      ...filters,
      classification: updated.length > 0 ? updated : undefined,
    })
  }

  const handleDateRangeChange = (field: 'start' | 'end', value: string) => {
    onFiltersChange({
      ...filters,
      dateRange: {
        start: field === 'start' ? value : filters.dateRange?.start || '',
        end: field === 'end' ? value : filters.dateRange?.end || '',
      },
    })
  }

  const handleRepositoryChange = (repositoryId: string) => {
    onFiltersChange({
      ...filters,
      repository: repositoryId === 'ALL' ? undefined : repositoryId,
    })
  }

  const handleClearFilters = () => {
    onFiltersChange({})
  }

  const hasActiveFilters =
    (filters.classification && filters.classification.length > 0) ||
    filters.dateRange ||
    filters.repository

  const selectedRepo = repositories.find((r) => r.id === filters.repository)

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Classification Filter */}
      <Dropdown
        trigger={
          <Button variant="outline" size="sm">
            <Filter className="mr-2 h-4 w-4" />
            Classification
            {filters.classification && filters.classification.length > 0 && (
              <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                {filters.classification.length}
              </span>
            )}
          </Button>
        }
      >
        <div className="max-h-64 overflow-y-auto">
          {COMMIT_CLASSIFICATIONS.map((classification) => (
            <button
              key={classification}
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => handleClassificationToggle(classification)}
            >
              <div
                className={`flex h-4 w-4 items-center justify-center rounded border-2 ${
                  filters.classification?.includes(classification)
                    ? 'border-blue-500 bg-blue-500'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {filters.classification?.includes(classification) && (
                  <svg
                    className="h-3 w-3 text-white"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span className="text-slate-700 dark:text-slate-200">{classification}</span>
            </button>
          ))}
        </div>
      </Dropdown>

      {/* Date Range Filter */}
      <Dropdown
        trigger={
          <Button variant="outline" size="sm">
            <Filter className="mr-2 h-4 w-4" />
            Date Range
            {filters.dateRange && (
              <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                1
              </span>
            )}
          </Button>
        }
      >
        <div className="w-64 space-y-3 p-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Start Date
            </label>
            <Input
              type="date"
              value={filters.dateRange?.start || ''}
              onChange={(e) => handleDateRangeChange('start', e.target.value)}
              max={filters.dateRange?.end || undefined}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              End Date
            </label>
            <Input
              type="date"
              value={filters.dateRange?.end || ''}
              onChange={(e) => handleDateRangeChange('end', e.target.value)}
              min={filters.dateRange?.start || undefined}
            />
          </div>
        </div>
      </Dropdown>

      {/* Repository Filter */}
      <Dropdown
        trigger={
          <Button variant="outline" size="sm">
            <Filter className="mr-2 h-4 w-4" />
            Repository: {selectedRepo?.name || 'All'}
          </Button>
        }
      >
        <div className="max-h-64 overflow-y-auto">
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleRepositoryChange('ALL')}
          >
            All Repositories
          </button>
          {loadingRepos ? (
            <div className="px-4 py-2 text-sm text-slate-500">Loading...</div>
          ) : repositories.length === 0 ? (
            <div className="px-4 py-2 text-sm text-slate-500">No repositories found</div>
          ) : (
            repositories.map((repo) => (
              <button
                key={repo.id}
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => handleRepositoryChange(repo.id)}
              >
                {repo.name}
              </button>
            ))
          )}
        </div>
      </Dropdown>

      {/* Clear Filters Button */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={handleClearFilters}>
          <X className="mr-2 h-4 w-4" />
          Clear Filters
        </Button>
      )}
    </div>
  )
}
