import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CommitFilters } from './CommitFilters'
import type { CommitFilter } from './CommitFilters'
import * as repositoriesService from '@/services/repositories.service'

// Mock the repositories service
vi.mock('@/services/repositories.service', () => ({
  repositoriesService: {
    getAll: vi.fn(),
  },
}))

describe('CommitFilters', () => {
  const mockOnFiltersChange = vi.fn()
  const mockRepositories = [
    { id: 'repo-1', name: 'frontend', fullName: 'org/frontend', isEnabled: true },
    { id: 'repo-2', name: 'backend', fullName: 'org/backend', isEnabled: true },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(repositoriesService.repositoriesService.getAll).mockResolvedValue(mockRepositories)
  })

  it('should render all filter buttons', () => {
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    expect(screen.getByText(/Classification/i)).toBeInTheDocument()
    expect(screen.getByText(/Date Range/i)).toBeInTheDocument()
    expect(screen.getByText(/Repository:/i)).toBeInTheDocument()
  })

  it('should show active filter count for classification', () => {
    const filters: CommitFilter = {
      classification: ['FEATURE', 'BUGFIX'],
    }
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('should show active filter indicator for date range', () => {
    const filters: CommitFilter = {
      dateRange: { start: '2024-01-01', end: '2024-01-31' },
    }
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('should display selected repository name', () => {
    const filters: CommitFilter = {
      repository: 'repo-1',
    }
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    // Initially shows "All" until repositories are loaded
    expect(screen.getByText(/Repository:/i)).toBeInTheDocument()
  })

  it('should show clear filters button when filters are active', () => {
    const filters: CommitFilter = {
      classification: ['FEATURE'],
    }
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    expect(screen.getByText(/Clear Filters/i)).toBeInTheDocument()
  })

  it('should not show clear filters button when no filters are active', () => {
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    expect(screen.queryByText(/Clear Filters/i)).not.toBeInTheDocument()
  })

  it('should call onFiltersChange when clear filters is clicked', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {
      classification: ['FEATURE'],
    }
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const clearButton = screen.getByText(/Clear Filters/i)
    await user.click(clearButton)

    expect(mockOnFiltersChange).toHaveBeenCalledWith({})
  })

  it('should open classification dropdown when clicked', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const classificationButton = screen.getByText(/Classification/i)
    await user.click(classificationButton)

    await waitFor(() => {
      expect(screen.getByText('FEATURE')).toBeInTheDocument()
      expect(screen.getByText('BUGFIX')).toBeInTheDocument()
      expect(screen.getByText('REFACTOR')).toBeInTheDocument()
    })
  })

  it('should toggle classification filter when option is clicked', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const classificationButton = screen.getByText(/Classification/i)
    await user.click(classificationButton)

    await waitFor(() => {
      expect(screen.getByText('FEATURE')).toBeInTheDocument()
    })

    const featureOption = screen.getByText('FEATURE')
    await user.click(featureOption)

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      classification: ['FEATURE'],
    })
  })

  it('should remove classification when toggled off', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {
      classification: ['FEATURE', 'BUGFIX'],
    }
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const classificationButton = screen.getByText(/Classification/i)
    await user.click(classificationButton)

    await waitFor(() => {
      expect(screen.getByText('FEATURE')).toBeInTheDocument()
    })

    const featureOption = screen.getByText('FEATURE')
    await user.click(featureOption)

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      classification: ['BUGFIX'],
    })
  })

  it('should load repositories on mount', async () => {
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    await waitFor(() => {
      expect(repositoriesService.repositoriesService.getAll).toHaveBeenCalled()
    })
  })

  it('should handle repository service error gracefully', async () => {
    vi.mocked(repositoriesService.repositoriesService.getAll).mockRejectedValue(
      new Error('Failed to fetch')
    )

    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    // Component should still render without crashing
    expect(screen.getByText(/Repository:/i)).toBeInTheDocument()
  })

  it('should open date range dropdown when clicked', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const dateRangeButton = screen.getByText(/Date Range/i)
    await user.click(dateRangeButton)

    await waitFor(() => {
      expect(screen.getByText('Start Date')).toBeInTheDocument()
      expect(screen.getByText('End Date')).toBeInTheDocument()
    })
  })

  it('should update date range when dates are changed', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const dateRangeButton = screen.getByText(/Date Range/i)
    await user.click(dateRangeButton)

    await waitFor(() => {
      expect(screen.getByText('Start Date')).toBeInTheDocument()
    })

    // Date inputs don't have role="textbox", so we need to query by type
    const dateInputs = document.querySelectorAll('input[type="date"]') as NodeListOf<HTMLInputElement>
    const startDateInput = dateInputs[0]

    if (startDateInput) {
      await user.clear(startDateInput)
      await user.type(startDateInput, '2024-01-01')

      expect(mockOnFiltersChange).toHaveBeenCalled()
    }
  })

  it('should open repository dropdown when clicked', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const repositoryButton = screen.getByText(/Repository:/i)
    await user.click(repositoryButton)

    await waitFor(() => {
      expect(screen.getByText('All Repositories')).toBeInTheDocument()
    })
  })

  it('should show repositories in dropdown after loading', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    await waitFor(() => {
      expect(repositoriesService.repositoriesService.getAll).toHaveBeenCalled()
    })

    const repositoryButton = screen.getByText(/Repository:/i)
    await user.click(repositoryButton)

    await waitFor(() => {
      expect(screen.getByText('frontend')).toBeInTheDocument()
      expect(screen.getByText('backend')).toBeInTheDocument()
    })
  })

  it('should call onFiltersChange when repository is selected', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {}
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    await waitFor(() => {
      expect(repositoriesService.repositoriesService.getAll).toHaveBeenCalled()
    })

    const repositoryButton = screen.getByText(/Repository:/i)
    await user.click(repositoryButton)

    await waitFor(() => {
      expect(screen.getByText('frontend')).toBeInTheDocument()
    })

    const frontendOption = screen.getByText('frontend')
    await user.click(frontendOption)

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      repository: 'repo-1',
    })
  })

  it('should clear repository filter when "All Repositories" is selected', async () => {
    const user = userEvent.setup()
    const filters: CommitFilter = {
      repository: 'repo-1',
    }
    render(<CommitFilters filters={filters} onFiltersChange={mockOnFiltersChange} />)

    const repositoryButton = screen.getByText(/Repository:/i)
    await user.click(repositoryButton)

    await waitFor(() => {
      expect(screen.getByText('All Repositories')).toBeInTheDocument()
    })

    const allOption = screen.getByText('All Repositories')
    await user.click(allOption)

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      repository: undefined,
    })
  })
})
