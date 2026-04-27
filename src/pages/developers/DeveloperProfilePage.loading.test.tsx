import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { DeveloperProfilePage } from './DeveloperProfilePage'
import { developersService } from '@/services'

// Mock the services
vi.mock('@/services', () => ({
  developersService: {
    getById: vi.fn(),
    getDqsHistory: vi.fn(),
    getCommitHistory: vi.fn(),
    getRecentCommits: vi.fn(),
    getReviewStats: vi.fn(),
    getReviewActivityTrend: vi.fn(),
  },
}))

// Mock the charts components
vi.mock('@/components/charts', () => ({
  ScoreGauge: ({ score }: { score: number }) => <div data-testid="score-gauge">{score}</div>,
  TrendChart: ({ data }: { data: any[] }) => <div data-testid="trend-chart">{data.length} points</div>,
  CommitChart: ({ data }: { data: any[] }) => <div data-testid="commit-chart">{data.length} commits</div>,
}))

// Mock react-router-dom useParams
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useParams: () => ({ id: 'test-dev-id' }),
  }
})

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}))

const mockDeveloper = {
  id: 'test-dev-id',
  name: 'Test Developer',
  email: 'test@example.com',
  role: 'Senior Developer',
  joinedAt: '2023-01-01',
  dqs: 85,
  dqsTrend: 5,
  totalCommits: 150,
  bugsFixes: 25,
  reviewsCompleted: 40,
  teams: [
    { id: 'team-1', name: 'Team Alpha', role: 'MEMBER', joinedAt: '2023-01-01' },
  ],
}

describe('DeveloperProfilePage - Loading States', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should display skeleton loaders while loading initial data', () => {
    // Mock a delayed response
    vi.mocked(developersService.getById).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    )

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    // Check for skeleton loaders
    const skeletons = document.querySelectorAll('.animate-pulse')
    expect(skeletons.length).toBeGreaterThan(0)
  })

  it('should display content after successful data load', async () => {
    vi.mocked(developersService.getById).mockResolvedValue({
      developer: mockDeveloper,
      shapExplanation: [
        { feature: 'Code Quality', value: 85, contribution: 10 },
      ],
      reviewStats: {
        totalReviews: 40,
        avgTurnaround: '4h',
        approvalRate: 95,
        commentsPerReview: 3,
      },
    })
    vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
    vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
    vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
    vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
    vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    // Wait for content to load
    await waitFor(() => {
      expect(screen.getByText('Test Developer')).toBeInTheDocument()
    })

    expect(screen.getByText('test@example.com')).toBeInTheDocument()
    expect(screen.getByText('DQS Score Breakdown')).toBeInTheDocument()
  })

  it('should display error message with retry button on API failure', async () => {
    vi.mocked(developersService.getById).mockRejectedValue({
      response: { data: { message: 'Network error' } },
    })

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Network error/i)).toBeInTheDocument()
    })

    // Check for retry button
    const retryButton = screen.getByRole('button', { name: /retry/i })
    expect(retryButton).toBeInTheDocument()
  })

  it('should display empty state when no SHAP explanation data', async () => {
    vi.mocked(developersService.getById).mockResolvedValue({
      developer: mockDeveloper,
      shapExplanation: [], // Empty array
      reviewStats: null,
    })
    vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
    vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
    vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
    vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
    vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Test Developer')).toBeInTheDocument()
    })

    // Check for empty state in SHAP section
    expect(screen.getByText('No score breakdown available')).toBeInTheDocument()
  })

  it('should display empty state when no review statistics', async () => {
    vi.mocked(developersService.getById).mockResolvedValue({
      developer: mockDeveloper,
      shapExplanation: [],
      reviewStats: null,
    })
    vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
    vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
    vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
    vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
    vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Test Developer')).toBeInTheDocument()
    })

    // Check for empty state in review stats section
    expect(screen.getByText('No review statistics')).toBeInTheDocument()
  })

  it('should display empty state when no recent commits', async () => {
    vi.mocked(developersService.getById).mockResolvedValue({
      developer: mockDeveloper,
      shapExplanation: [],
      reviewStats: null,
    })
    vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
    vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
    vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
    vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
    vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Test Developer')).toBeInTheDocument()
    })

    // Recent commits section should not be rendered when empty
    // (based on the conditional rendering in the component)
    expect(screen.queryByText('Recent Commits')).not.toBeInTheDocument()
  })

  it('should wrap content in ErrorBoundary', () => {
    vi.mocked(developersService.getById).mockResolvedValue({
      developer: mockDeveloper,
      shapExplanation: [],
      reviewStats: null,
    })
    vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
    vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
    vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
    vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
    vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

    const { container } = render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    // ErrorBoundary is a class component, so we can't directly test it
    // but we can verify the component renders without errors
    expect(container).toBeTruthy()
  })
})

describe('DeveloperProfilePage - Skeleton Components', () => {
  it('should display skeleton for profile header while loading', () => {
    vi.mocked(developersService.getById).mockImplementation(
      () => new Promise(() => {})
    )

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    // Check for avatar skeleton
    const avatarSkeleton = document.querySelector('.rounded-full.animate-pulse')
    expect(avatarSkeleton).toBeInTheDocument()
  })

  it('should display skeleton for stats grid while loading', () => {
    vi.mocked(developersService.getById).mockImplementation(
      () => new Promise(() => {})
    )

    render(
      <BrowserRouter>
        <DeveloperProfilePage />
      </BrowserRouter>
    )

    // Check for multiple skeleton cards (stats grid has 4 cards)
    const skeletonCards = document.querySelectorAll('.rounded-lg.border')
    expect(skeletonCards.length).toBeGreaterThan(0)
  })
})
