import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { FilterBar, type FilterBarState } from './FilterBar'

// Mock the teams service
vi.mock('@/services/teams.service', () => ({
  teamsService: {
    getAll: vi.fn().mockResolvedValue([
      { id: 'team-1', name: 'Team Alpha' },
      { id: 'team-2', name: 'Team Beta' },
    ]),
  },
}))

describe('FilterBar', () => {
  const defaultFilters: FilterBarState = {
    searchQuery: '',
    teamIds: [],
    period: 'month',
    status: 'all',
  }

  it('should render search input', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={defaultFilters} onChange={onChange} />)
    
    expect(screen.getByPlaceholderText('Search developers...')).toBeInTheDocument()
  })

  it('should call onChange when search query changes', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={defaultFilters} onChange={onChange} />)
    
    const searchInput = screen.getByPlaceholderText('Search developers...')
    fireEvent.change(searchInput, { target: { value: 'John' } })
    
    expect(onChange).toHaveBeenCalledWith({
      ...defaultFilters,
      searchQuery: 'John',
    })
  })

  it('should render team filter when showTeamFilter is true', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={defaultFilters} onChange={onChange} showTeamFilter={true} />)
    
    expect(screen.getByText('All Teams')).toBeInTheDocument()
  })

  it('should render status filter when showStatusFilter is true', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={defaultFilters} onChange={onChange} showStatusFilter={true} />)
    
    expect(screen.getByText(/Status:/)).toBeInTheDocument()
  })

  it('should render period filter when showPeriodFilter is true', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={defaultFilters} onChange={onChange} showPeriodFilter={true} />)
    
    expect(screen.getByText('This Month')).toBeInTheDocument()
  })

  it('should show clear filters button when filters are active', () => {
    const onChange = vi.fn()
    const activeFilters: FilterBarState = {
      ...defaultFilters,
      searchQuery: 'test',
    }
    
    render(<FilterBar filters={activeFilters} onChange={onChange} />)
    
    expect(screen.getByText('Clear Filters')).toBeInTheDocument()
  })

  it('should not show clear filters button when no filters are active', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={defaultFilters} onChange={onChange} />)
    
    expect(screen.queryByText('Clear Filters')).not.toBeInTheDocument()
  })

  it('should show active filters summary when filters are applied', () => {
    const onChange = vi.fn()
    const activeFilters: FilterBarState = {
      searchQuery: 'test',
      teamIds: ['team-1'],
      period: 'week',
      status: 'active',
    }
    
    render(<FilterBar filters={activeFilters} onChange={onChange} />)
    
    expect(screen.getByText('Active filters:')).toBeInTheDocument()
    expect(screen.getByText(/Search: "test"/)).toBeInTheDocument()
    expect(screen.getByText(/1 team/)).toBeInTheDocument()
    // Use getAllByText since "Status: Active" appears in both the button and the summary
    expect(screen.getAllByText(/Status: Active/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Period: This Week/)).toBeInTheDocument()
  })

  it('should clear all filters when clear button is clicked', () => {
    const onChange = vi.fn()
    const activeFilters: FilterBarState = {
      searchQuery: 'test',
      teamIds: ['team-1'],
      period: 'week',
      status: 'active',
    }
    
    render(<FilterBar filters={activeFilters} onChange={onChange} />)
    
    const clearButton = screen.getByText('Clear Filters')
    fireEvent.click(clearButton)
    
    expect(onChange).toHaveBeenCalledWith({
      searchQuery: '',
      teamIds: [],
      period: 'month',
      status: 'all',
      customDateRange: undefined,
    })
  })
})
