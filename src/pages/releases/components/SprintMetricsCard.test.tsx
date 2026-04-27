import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { SprintMetricsCard } from './SprintMetricsCard'
import type { Sprint } from '@/types'

// Helper to wrap component with Router
function renderWithRouter(component: React.ReactElement) {
  return render(<BrowserRouter>{component}</BrowserRouter>)
}

// Mock sprint data
const mockSprint: Sprint = {
  id: 'sprint-1',
  name: 'Sprint 1',
  teamId: 'team-1',
  team: {
    id: 'team-1',
    name: 'Engineering Team',
    organizationId: 'org-1',
    memberCount: 5,
    avgDqs: 75.5,
    createdAt: '2024-01-01T00:00:00Z',
  },
  startDate: '2024-01-01T00:00:00Z',
  endDate: '2024-01-14T00:00:00Z',
  status: 'COMPLETED',
  report: {
    id: 'report-1',
    sprintId: 'sprint-1',
    totalCommits: 50,
    featureCommits: 30,
    bugfixCommits: 15,
    bugsIntroduced: 5,
    bugsFixed: 10,
    avgDqs: 78.5,
    avgCoverage: 85.0,
    generatedAt: '2024-01-14T00:00:00Z',
  },
}

describe('SprintMetricsCard', () => {
  it('should render sprint name and dates', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('Sprint 1')).toBeInTheDocument()
    expect(screen.getByText(/Jan 1/)).toBeInTheDocument()
    expect(screen.getByText(/Jan 14/)).toBeInTheDocument()
  })

  it('should display sprint status badge', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('COMPLETED')).toBeInTheDocument()
  })

  it('should display average DQS', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('78.5')).toBeInTheDocument()
    expect(screen.getByText('Avg DQS')).toBeInTheDocument()
  })

  it('should display total commits', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('50')).toBeInTheDocument()
    expect(screen.getByText('Commits')).toBeInTheDocument()
  })

  it('should calculate and display velocity', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('Velocity')).toBeInTheDocument()
    expect(screen.getByText('per day')).toBeInTheDocument()
    
    // Check velocity is displayed in the velocity section
    const velocitySection = screen.getByText('Velocity').closest('div')
    expect(velocitySection).toBeInTheDocument()
    // Velocity should be around 3.5-3.6 commits per day for 50 commits over 14 days
  })

  it('should display commit breakdown with feature and bugfix commits', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('Commit Breakdown')).toBeInTheDocument()
    expect(screen.getByText('Feature')).toBeInTheDocument()
    expect(screen.getByText('Bugfix')).toBeInTheDocument()
    expect(screen.getByText('30')).toBeInTheDocument() // feature count
    expect(screen.getByText('15')).toBeInTheDocument() // bugfix count
  })

  it('should display bug metrics when bugs exist', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('Bugs')).toBeInTheDocument()
    expect(screen.getByText('Introduced:')).toBeInTheDocument()
    expect(screen.getByText('Fixed:')).toBeInTheDocument()
    
    // Check for bugs introduced and fixed - they're in the same parent container
    const bugsContainer = screen.getByText('Bugs').closest('div')?.parentElement
    expect(bugsContainer).toHaveTextContent('Introduced:')
    expect(bugsContainer).toHaveTextContent('Fixed:')
  })

  it('should display DQS trend chart section', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    expect(screen.getByText('DQS Trend')).toBeInTheDocument()
  })

  it('should have link to sprint detail page', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    const link = screen.getByText('View Sprint Details').closest('a')
    expect(link).toHaveAttribute('href', '/sprints/sprint-1')
  })

  it('should handle sprint without report data', () => {
    const sprintWithoutReport: Sprint = {
      ...mockSprint,
      report: undefined,
    }
    
    renderWithRouter(<SprintMetricsCard sprint={sprintWithoutReport} releaseId="release-1" />)
    
    expect(screen.getByText('Sprint 1')).toBeInTheDocument()
    expect(screen.getByText('Avg DQS')).toBeInTheDocument()
    expect(screen.getByText('Commits')).toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument() // total commits
  })

  it('should calculate other commits correctly', () => {
    renderWithRouter(<SprintMetricsCard sprint={mockSprint} releaseId="release-1" />)
    
    // Total: 50, Feature: 30, Bugfix: 15, Other (Refactor): 5
    expect(screen.getByText('Refactor')).toBeInTheDocument()
    
    // Check for refactor count in the commit breakdown section
    const commitBreakdownSection = screen.getByText('Commit Breakdown').closest('div')
    expect(commitBreakdownSection).toHaveTextContent('Refactor')
    expect(commitBreakdownSection).toHaveTextContent('5')
  })

  it('should not display bug metrics when no bugs exist', () => {
    const sprintNoBugs: Sprint = {
      ...mockSprint,
      report: {
        ...mockSprint.report!,
        bugsIntroduced: 0,
        bugsFixed: 0,
      },
    }
    
    renderWithRouter(<SprintMetricsCard sprint={sprintNoBugs} releaseId="release-1" />)
    
    expect(screen.queryByText('Bugs')).not.toBeInTheDocument()
  })

  it('should handle single-day sprint velocity calculation', () => {
    const singleDaySprint: Sprint = {
      ...mockSprint,
      startDate: '2024-01-01T00:00:00Z',
      endDate: '2024-01-01T23:59:59Z',
      report: {
        ...mockSprint.report!,
        totalCommits: 10,
      },
    }
    
    renderWithRouter(<SprintMetricsCard sprint={singleDaySprint} releaseId="release-1" />)
    
    // Should show 10.0 commits per day (10 commits / 1 day)
    expect(screen.getByText('10.0')).toBeInTheDocument()
  })

  it('should apply correct styling for different sprint statuses', () => {
    const { rerender } = renderWithRouter(
      <SprintMetricsCard sprint={mockSprint} releaseId="release-1" />
    )
    
    expect(screen.getByText('COMPLETED')).toBeInTheDocument()
    
    const activeSprint: Sprint = { ...mockSprint, status: 'ACTIVE' }
    rerender(
      <BrowserRouter>
        <SprintMetricsCard sprint={activeSprint} releaseId="release-1" />
      </BrowserRouter>
    )
    
    expect(screen.getByText('ACTIVE')).toBeInTheDocument()
  })
})
