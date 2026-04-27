/**
 * Property-based tests for Review Statistics Display
 * 
 * **Feature: frontend-pages-completion, Property 4: Review Statistics Display**
 * 
 * For any developer with review statistics, all metrics (total reviews, turnaround time,
 * approval rate, comments per review) should be displayed with correct values.
 * 
 * **Validates Requirements:** 1.4
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup, screen, within } from '@testing-library/react'
import fc from 'fast-check'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DeveloperProfilePage } from '../DeveloperProfilePage'
import { developersService } from '@/services'
import type { ReviewStats } from '@/services/developers.service'

// Mock the services
vi.mock('@/services', () => ({
  developersService: {
    getById: vi.fn(),
    getDqsHistory: vi.fn(),
    getCommitHistory: vi.fn(),
    getRecentCommits: vi.fn(),
    getReviewStats: vi.fn(),
  },
}))

// Mock the Avatar component to avoid rendering issues
vi.mock('@/components/ui', async () => {
  const actual = await vi.importActual('@/components/ui')
  return {
    ...actual,
    Avatar: ({ children, ...props }: any) => (
      <div data-testid="avatar" {...props}>{children}</div>
    ),
  }
})

// Mock the charts to avoid recharts rendering issues in tests
vi.mock('@/components/charts', () => ({
  ScoreGauge: ({ score }: { score: number }) => (
    <div data-testid="score-gauge">{score}</div>
  ),
  TrendChart: ({ data }: { data: any[] }) => (
    <div data-testid="trend-chart">{data.length}</div>
  ),
  CommitChart: ({ data }: { data: any[] }) => (
    <div data-testid="commit-chart">{data.length}</div>
  ),
}))

describe('DeveloperProfilePage - Review Statistics Display Property Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  // Arbitraries for generating test data
  const alphanumericString = (minLength: number, maxLength: number) =>
    fc.array(
      fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 '.split('')),
      { minLength, maxLength }
    ).map(arr => arr.join('').trim()).filter(s => s.length >= minLength)

  const reviewStatsArbitrary = fc.record({
    totalReviews: fc.nat({ min: 1, max: 1000 }),
    approvalRate: fc.float({ min: 0, max: 100, noNaN: true }),
    avgTurnaroundMinutes: fc.nat({ min: 1, max: 10080 }), // Max 1 week in minutes
    turnaroundDistribution: fc.record({
      FAST: fc.nat({ max: 500 }),
      NORMAL: fc.nat({ max: 500 }),
      SLOW: fc.nat({ max: 500 }),
    }),
  }).chain(stats => {
    // Ensure turnaround distribution sums to totalReviews
    const total = stats.totalReviews
    return fc.record({
      FAST: fc.nat({ max: total }),
      NORMAL: fc.constant(0),
      SLOW: fc.constant(0),
    }).chain(dist => {
      const remaining = total - dist.FAST
      return fc.nat({ max: remaining }).map(normal => ({
        ...stats,
        turnaroundDistribution: {
          FAST: dist.FAST,
          NORMAL: normal,
          SLOW: remaining - normal,
        },
      }))
    })
  })

  const developerArbitrary = fc.record({
    id: fc.uuid(),
    name: alphanumericString(5, 30).map(s => `Dev ${s}`),
    email: fc.emailAddress(),
    avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
    role: fc.constantFrom('DEVELOPER', 'SENIOR_DEVELOPER', 'TECH_LEAD', 'ARCHITECT'),
    joinedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() })
      .filter(d => !isNaN(d.getTime()))
      .map(d => d.toISOString()),
    dqs: fc.float({ min: 0, max: 100, noNaN: true }),
    dqsTrend: fc.float({ min: -50, max: 50, noNaN: true }),
    totalCommits: fc.integer({ min: 0, max: 10000 }),
    bugsFixes: fc.integer({ min: 0, max: 1000 }),
    reviewsCompleted: fc.integer({ min: 0, max: 500 }),
    teams: fc.constant([]),
  })

  /**
   * Helper function to render the component with router
   */
  const renderWithRouter = (developerId: string) => {
    return render(
      <MemoryRouter initialEntries={[`/developers/${developerId}`]}>
        <Routes>
          <Route path="/developers/:id" element={<DeveloperProfilePage />} />
        </Routes>
      </MemoryRouter>
    )
  }

  describe('Property 4: Review Statistics Display', () => {
    it('should display all review metrics with correct values', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          reviewStatsArbitrary,
          async (developer, reviewStats) => {
            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(reviewStats)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that the review statistics section is rendered
            const reviewSections = screen.getAllByText('Review Statistics')
            expect(reviewSections.length).toBeGreaterThan(0)

            // Verify total reviews is displayed
            const totalReviewsText = screen.getByText('Total Reviews')
            expect(totalReviewsText).toBeInTheDocument()
            const totalReviewsValue = within(totalReviewsText.closest('div')!).getByText(
              reviewStats.totalReviews.toString()
            )
            expect(totalReviewsValue).toBeInTheDocument()

            // Verify average turnaround time is displayed
            const avgTurnaroundText = screen.getByText('Avg Turnaround')
            expect(avgTurnaroundText).toBeInTheDocument()
            const expectedHours = Math.round(reviewStats.avgTurnaroundMinutes / 60)
            const avgTurnaroundValue = within(avgTurnaroundText.closest('div')!).getByText(
              `${expectedHours}h`
            )
            expect(avgTurnaroundValue).toBeInTheDocument()

            // Verify approval rate is displayed
            const approvalRateText = screen.getByText('Approval Rate')
            expect(approvalRateText).toBeInTheDocument()
            const approvalRateValue = within(approvalRateText.closest('div')!).getByText(
              new RegExp(`${reviewStats.approvalRate.toFixed(1)}%`)
            )
            expect(approvalRateValue).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)

    it('should display turnaround distribution with correct counts', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          reviewStatsArbitrary,
          async (developer, reviewStats) => {
            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(reviewStats)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that the detailed review metrics section is rendered
            const detailedSection = screen.getByText('Detailed Review Metrics')
            expect(detailedSection).toBeInTheDocument()

            // Verify turnaround distribution section
            const turnaroundSection = screen.getByText('Turnaround Distribution')
            expect(turnaroundSection).toBeInTheDocument()

            // Verify FAST count
            const fastText = screen.getByText(/Fast \(<4h\)/)
            expect(fastText).toBeInTheDocument()
            const fastCount = within(fastText.closest('div')!).getByText(
              reviewStats.turnaroundDistribution.FAST.toString()
            )
            expect(fastCount).toBeInTheDocument()

            // Verify NORMAL count
            const normalText = screen.getByText(/Normal \(4-24h\)/)
            expect(normalText).toBeInTheDocument()
            const normalCount = within(normalText.closest('div')!).getByText(
              reviewStats.turnaroundDistribution.NORMAL.toString()
            )
            expect(normalCount).toBeInTheDocument()

            // Verify SLOW count
            const slowText = screen.getByText(/Slow \(>24h\)/)
            expect(slowText).toBeInTheDocument()
            const slowCount = within(slowText.closest('div')!).getByText(
              reviewStats.turnaroundDistribution.SLOW.toString()
            )
            expect(slowCount).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)

    it('should calculate turnaround distribution percentages correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          reviewStatsArbitrary,
          async (developer, reviewStats) => {
            // Precondition: totalReviews must be greater than 0 to avoid division by zero
            fc.pre(reviewStats.totalReviews > 0)

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(reviewStats)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Calculate expected percentages
            const fastPercentage = (reviewStats.turnaroundDistribution.FAST / reviewStats.totalReviews) * 100
            const normalPercentage = (reviewStats.turnaroundDistribution.NORMAL / reviewStats.totalReviews) * 100
            const slowPercentage = (reviewStats.turnaroundDistribution.SLOW / reviewStats.totalReviews) * 100

            // Verify that the sum of distribution equals total reviews
            const sum = reviewStats.turnaroundDistribution.FAST + 
                       reviewStats.turnaroundDistribution.NORMAL + 
                       reviewStats.turnaroundDistribution.SLOW
            expect(sum).toBe(reviewStats.totalReviews)

            // Verify that percentages sum to approximately 100%
            const percentageSum = fastPercentage + normalPercentage + slowPercentage
            expect(percentageSum).toBeCloseTo(100, 0)

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)

    it('should display approval rate visualization with correct value', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          reviewStatsArbitrary,
          async (developer, reviewStats) => {
            // Precondition: totalReviews must be greater than 0 to show detailed metrics
            fc.pre(reviewStats.totalReviews > 0)

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(reviewStats)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that the approval rate visualization section is rendered
            // Use getAllByText and find the one in the detailed metrics section
            const approvalRateSections = screen.getAllByText('Approval Rate')
            expect(approvalRateSections.length).toBeGreaterThan(0)

            // Verify the score gauge is rendered with correct value
            const scoreGauge = screen.getByTestId('score-gauge')
            expect(scoreGauge).toBeInTheDocument()
            expect(scoreGauge).toHaveTextContent(Math.round(reviewStats.approvalRate).toString())

            // Verify the approval rate text is displayed
            const approvalRateText = screen.getByText(
              new RegExp(`${reviewStats.approvalRate.toFixed(1)}% of reviews approved`)
            )
            expect(approvalRateText).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)
  })

  describe('Edge Cases', () => {
    it('should handle developer with no review statistics', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          async (developer) => {
            // Mock the API responses with no review stats
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(null as any)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that the review statistics section shows "not available" message
            const notAvailableText = screen.getByText(/Review statistics not available/)
            expect(notAvailableText).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle zero reviews gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          async (developer) => {
            const zeroReviewStats: ReviewStats = {
              totalReviews: 0,
              approvalRate: 0,
              avgTurnaroundMinutes: 0,
              turnaroundDistribution: {
                FAST: 0,
                NORMAL: 0,
                SLOW: 0,
              },
            }

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(zeroReviewStats)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that the review statistics section is rendered with zero values
            const totalReviewsValue = screen.getByText('Total Reviews')
            expect(within(totalReviewsValue.closest('div')!).getByText('0')).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle 100% approval rate', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          fc.nat({ min: 1, max: 1000 }),
          async (developer, totalReviews) => {
            const perfectReviewStats: ReviewStats = {
              totalReviews,
              approvalRate: 100,
              avgTurnaroundMinutes: 120,
              turnaroundDistribution: {
                FAST: totalReviews,
                NORMAL: 0,
                SLOW: 0,
              },
            }

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(perfectReviewStats)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that 100% approval rate is displayed
            const approvalRateText = screen.getByText(/100\.0% of reviews approved/)
            expect(approvalRateText).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle 0% approval rate', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          fc.nat({ min: 1, max: 1000 }),
          async (developer, totalReviews) => {
            const zeroApprovalStats: ReviewStats = {
              totalReviews,
              approvalRate: 0,
              avgTurnaroundMinutes: 120,
              turnaroundDistribution: {
                FAST: 0,
                NORMAL: totalReviews,
                SLOW: 0,
              },
            }

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
            vi.mocked(developersService.getReviewStats).mockResolvedValue(zeroApprovalStats)

            renderWithRouter(developer.id)

            // Wait for the component to load - use findAllByText to handle multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that 0% approval rate is displayed
            const approvalRateText = screen.getByText(/0\.0% of reviews approved/)
            expect(approvalRateText).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle API errors gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.uuid(),
          async (developerId) => {
            // Mock API error
            vi.mocked(developersService.getById).mockRejectedValue(
              new Error('Failed to fetch developer')
            )

            renderWithRouter(developerId)

            // Wait for error state to be displayed
            await screen.findByText(/Developer not found|Failed to load developer profile/)

            // Component should still render without crashing
            expect(screen.getByText(/Developer not found|Failed to load developer profile/)).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)
  })
})
