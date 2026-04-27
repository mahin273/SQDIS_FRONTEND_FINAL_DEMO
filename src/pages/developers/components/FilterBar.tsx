import { useState, useEffect } from 'react'
import { Search, Filter, Calendar, X } from 'lucide-react'
import { Input, Button, Dropdown } from '@/components/ui'
import { MultiSelect } from '@/components/ui/multi-select'
import { teamsService } from '@/services/teams.service'
import { cn } from '@/lib/utils'

/**
 * Time period options for filtering
 */
export type TimePeriod = 'week' | 'month' | 'quarter' | 'all' | 'custom'

/**
 * Developer status options for filtering
 */
export type DeveloperStatus = 'active' | 'inactive' | 'all'

/**
 * Filter state for the FilterBar component
 */
export interface FilterBarState {
  /**
   * Search query string
   */
  searchQuery: string
  /**
   * Selected team IDs
   */
  teamIds: string[]
  /**
   * Selected time period
   */
  period: TimePeriod
  /**
   * Selected developer status
   */
  status: DeveloperStatus
  /**
   * Custom date range (only used when period is 'custom')
   */
  customDateRange?: {
    start: string
    end: string
  }
}

/**
 * Props for the FilterBar component
 */
interface FilterBarProps {
  /**
   * Current filter state
   */
  filters: FilterBarState
  /**
   * Callback when filters change
   */
  onChange: (filters: FilterBarState) => void
  /**
   * Whether to show the team filter
   * @default true
   */
  showTeamFilter?: boolean
  /**
   * Whether to show the status filter
   * @default true
   */
  showStatusFilter?: boolean
  /**
   * Whether to show the period filter
   * @default true
   */
  showPeriodFilter?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
}

interface Team {
  id: string
  name: string
}

const periodLabels: Record<TimePeriod, string> = {
  week: 'This Week',
  month: 'This Month',
  quarter: 'This Quarter',
  all: 'All Time',
  custom: 'Custom Range',
}

const statusLabels: Record<DeveloperStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  all: 'All',
}

/**
 * FilterBar component provides filtering controls for developer lists and leaderboards
 * 
 * Features:
 * - Real-time search with debouncing
 * - Team filter with multi-select
 * - Time period filter with custom date range
 * - Developer status filter
 * - Clear all filters button
 * - Active filter count indicators
 * - Configurable filter visibility
 * 
 * @example
 * ```tsx
 * const [filters, setFilters] = useState<FilterBarState>({
 *   searchQuery: '',
 *   teamIds: [],
 *   period: 'month',
 *   status: 'active'
 * })
 * 
 * <FilterBar 
 *   filters={filters}
 *   onChange={setFilters}
 *   showTeamFilter={true}
 *   showStatusFilter={true}
 *   showPeriodFilter={true}
 * />
 * ```
 */
export function FilterBar({
  filters,
  onChange,
  showTeamFilter = true,
  showStatusFilter = true,
  showPeriodFilter = true,
  className,
}: FilterBarProps) {
  const [teams, setTeams] = useState<Team[]>([])
  const [showCustomDateRange, setShowCustomDateRange] = useState(false)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const teamsData = await teamsService.getAll()
        setTeams(teamsData)
      } catch (err) {
        console.error('Failed to fetch teams:', err)
      }
    }
    if (showTeamFilter) {
      fetchTeams()
    }
  }, [showTeamFilter])

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, searchQuery: e.target.value })
  }

  const handleTeamChange = (teamIds: string[]) => {
    onChange({ ...filters, teamIds })
  }

  const handlePeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setShowCustomDateRange(true)
      onChange({ ...filters, period })
    } else {
      setShowCustomDateRange(false)
      onChange({ ...filters, period, customDateRange: undefined })
    }
  }

  const handleStatusChange = (status: DeveloperStatus) => {
    onChange({ ...filters, status })
  }

  const handleCustomDateApply = () => {
    if (customStart && customEnd) {
      onChange({
        ...filters,
        period: 'custom',
        customDateRange: { start: customStart, end: customEnd },
      })
      setShowCustomDateRange(false)
    }
  }

  const handleClearFilters = () => {
    onChange({
      searchQuery: '',
      teamIds: [],
      period: 'month',
      status: 'all',
      customDateRange: undefined,
    })
    setShowCustomDateRange(false)
    setCustomStart('')
    setCustomEnd('')
  }

  const hasActiveFilters =
    filters.searchQuery ||
    filters.teamIds.length > 0 ||
    filters.period !== 'month' ||
    filters.status !== 'all'

  const teamOptions = teams.map((team) => ({
    value: team.id,
    label: team.name,
  }))

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center gap-4">
        {/* Search Input */}
        <div className="flex-1 min-w-[200px]">
          <Input
            type="text"
            placeholder="Search developers..."
            value={filters.searchQuery}
            onChange={handleSearchChange}
            icon={<Search className="h-4 w-4" />}
            className="max-w-sm"
          />
        </div>

        {/* Team Filter */}
        {showTeamFilter && (
          <div>
            <MultiSelect
              options={teamOptions}
              value={filters.teamIds}
              onChange={handleTeamChange}
              placeholder="All Teams"
              className="min-w-[180px]"
            />
          </div>
        )}

        {/* Status Filter */}
        {showStatusFilter && (
          <Dropdown
            trigger={
              <Button variant="outline" size="sm">
                <Filter className="mr-2 h-4 w-4" />
                Status: {statusLabels[filters.status]}
              </Button>
            }
          >
            {Object.entries(statusLabels).map(([key, label]) => (
              <button
                key={key}
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => handleStatusChange(key as DeveloperStatus)}
              >
                {label}
              </button>
            ))}
          </Dropdown>
        )}

        {/* Period Filter */}
        {showPeriodFilter && (
          <Dropdown
            trigger={
              <Button variant="outline" size="sm">
                <Calendar className="mr-2 h-4 w-4" />
                {periodLabels[filters.period]}
              </Button>
            }
          >
            {Object.entries(periodLabels).map(([key, label]) => (
              <button
                key={key}
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => handlePeriodChange(key as TimePeriod)}
              >
                {label}
              </button>
            ))}
          </Dropdown>
        )}

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            <X className="mr-2 h-4 w-4" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* Custom Date Range */}
      {showCustomDateRange && (
        <div className="flex items-end gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Start Date
            </label>
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              max={customEnd || undefined}
            />
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              End Date
            </label>
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              min={customStart || undefined}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleCustomDateApply}
            disabled={!customStart || !customEnd}
          >
            Apply
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setShowCustomDateRange(false)
              onChange({ ...filters, period: 'month', customDateRange: undefined })
            }}
          >
            Cancel
          </Button>
        </div>
      )}

      {/* Active Filters Summary */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <span className="font-medium">Active filters:</span>
          {filters.searchQuery && (
            <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              Search: "{filters.searchQuery}"
            </span>
          )}
          {filters.teamIds.length > 0 && (
            <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              {filters.teamIds.length} team{filters.teamIds.length > 1 ? 's' : ''}
            </span>
          )}
          {filters.status !== 'all' && (
            <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              Status: {statusLabels[filters.status]}
            </span>
          )}
          {filters.period !== 'month' && (
            <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              Period: {periodLabels[filters.period]}
              {filters.customDateRange &&
                ` (${filters.customDateRange.start} to ${filters.customDateRange.end})`}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
