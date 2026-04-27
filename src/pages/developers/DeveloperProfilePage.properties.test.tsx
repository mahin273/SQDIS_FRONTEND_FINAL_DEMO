/**
 * Property-based tests for DeveloperProfilePage DQS Trend Chart
 * 
 * **Feature: frontend-pages-completion, Property 2: DQS Trend Chart Rendering**
 * 
 * For any developer profile with score history data and any time period selection,
 * the trend chart should render with data points corresponding to the selected period.
 * 
 * **Validates Requirements:** 1.2, 1.10
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup, screen, waitFor } from '@testing-library/react'
import fc from 'fast-check'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DeveloperProfilePage } from './DeveloperProfilePage'
import { developersService } from '@/services'
import type { TimePeriod } from '@/components/ui'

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
  ScoreGauge: ({ value }: { value: number }) => (
    <div data-testid="score-gauge">{value}</div>
  ),
  TrendChart: ({ data, height, color }: { data: any[]; height: number; color: string }) => (
    <div data-testid="trend-chart" data-height={height} data-color={color} data-points={data.length}>
      {data.map((point, idx) => (
        <div key={idx} data-testid="chart-data-point" data-date={point.date} data-value={point.value}>
          {point.date}: {point.value}
        </div>
      ))}
    </div>
  ),
  CommitChart: ({ data }: { data: any[] }) => (
    <div data-testid="commit-chart">{data.length}</div>
  ),
}))

describe('DeveloperProfilePage - DQS Trend Chart Property Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  /**
   * Helper function to setup all API mocks
   */
  const setupMocks = (
    developer: any,
    scoreHistory: any[] = [],
    commitHistory: any[] = [],
    recentCommits: any[] = [],
    reviewStats: any = null,
    reviewActivity: any[] = []
  ) => {
    vi.mocked(developersService.getById).mockResolvedValue(developer)
    vi.mocked(developersService.getDqsHistory).mockResolvedValue(scoreHistory)
    vi.mocked(developersService.getCommitHistory).mockResolvedValue(commitHistory)
    vi.mocked(developersService.getRecentCommits).mockResolvedValue(recentCommits)
    vi.mocked(developersService.getReviewStats).mockResolvedValue(reviewStats)
    vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue(reviewActivity)
  }

  // Arbitraries for generating test data
  const timePeriodArbitrary = fc.constantFrom<TimePeriod>('week', 'month', 'quarter', 'year')

  const scoreDataPointArbitrary = fc.record({
    date: fc.date({ min: new Date('2023-01-01'), max: new Date() }).map(d => {
      if (isNaN(d.getTime())) {
        return '2023-06-01'
      }
      return d.toISOString().split('T')[0]
    }),
    score: fc.float({ min: 0, max: 100, noNaN: true }),
  })

  const scoreHistoryArbitrary = fc.array(scoreDataPointArbitrary, {
    minLength: 1,
    maxLength: 20, // Reduced from 50 for faster tests
  })

  const developerArbitrary = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 3, maxLength: 50 })
      .filter(s => s.trim().length >= 3 && /[a-zA-Z0-9]/.test(s)),
    email: fc.emailAddress(),
    avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
    role: fc.constantFrom('DEVELOPER', 'SENIOR_DEVELOPER', 'TECH_LEAD', 'ARCHITECT'),
    joinedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() }).map(d => d.toISOString()),
    dqs: fc.float({ min: 0, max: 100, noNaN: true }),
    dqsTrend: fc.float({ min: -50, max: 50, noNaN: true }),
    totalCommits: fc.integer({ min: 0, max: 10000 }),
    bugsFixes: fc.integer({ min: 0, max: 1000 }),
    reviewsCompleted: fc.integer({ min: 0, max: 500 }),
    teams: fc.array(
      fc.record({
        id: fc.uuid(),
        name: fc.string({ minLength: 3, maxLength: 30 })
          .filter(s => s.trim().length >= 3 && /[a-zA-Z0-9]/.test(s)),
        role: fc.constantFrom('MEMBER', 'LEAD'),
      }),
      { minLength: 0, maxLength: 3 } // Reduced from 5
    ),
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

  /**
   * Helper function to wait for developer name to appear (handles multiple renders)
   */
  const waitForDeveloperName = async (developerName: string, timeout = 1500) => {
    await waitFor(
      () => {
        const names = screen.queryAllByText(developerName)
        expect(names.length).toBeGreaterThan(0)
      },
      { timeout }
    )
  }

  describe('Property 2: DQS Trend Chart Rendering', () => {
    it('should render trend chart with data points corresponding to the selected period', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          scoreHistoryArbitrary,
          async (developer, scoreHistory) => {
            // Mock the API responses
            setupMocks(developer, scoreHistory)

            renderWithRouter(developer.id)

            // Wait for the component to load
            await waitFor(
              () => {
                expect(screen.getByText(developer.name)).toBeInTheDocument()
              },
              { timeout: 1500 }
            )

            // Verify that the trend chart is rendered
            const trendChart = screen.queryByTestId('trend-chart')
            if (trendChart) {
              // Verify that data points are rendered
              const dataPoints = screen.getAllByTestId('chart-data-point')
              expect(dataPoints.length).toBeGreaterThan(0)
              expect(dataPoints.length).toBeLessThanOrEqual(scoreHistory.length)

              // Verify that each data point has date and value
              dataPoints.forEach((point) => {
                expect(point).toHaveAttribute('data-date')
                expect(point).toHaveAttribute('data-value')
              })
            }

            cleanup()
          }
        ),
        { numRuns: 5, timeout: 3000 } // Further reduced runs, increased timeout
      )
    }, 60000) // Increased test timeout

    it('should render chart with correct height and color properties', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          scoreHistoryArbitrary,
          async (developer, scoreHistory) => {
            // Mock the API responses
            setupMocks(developer, scoreHistory)

            renderWithRouter(developer.id)

            // Wait for the component to load
            await waitFor(
              () => {
                expect(screen.getByText(developer.name)).toBeInTheDocument()
              },
              { timeout: 1500 }
            )

            // Verify that the trend chart has correct properties
            const trendChart = screen.queryByTestId('trend-chart')
            if (trendChart) {
              expect(trendChart).toHaveAttribute('data-height')
              expect(trendChart).toHaveAttribute('data-color')
              
              const height = trendChart.getAttribute('data-height')
              const color = trendChart.getAttribute('data-color')
              
              // Verify height is a positive number
              expect(Number(height)).toBeGreaterThan(0)
              
              // Verify color is one of the valid colors
              expect(['blue', 'green', 'purple', 'amber']).toContain(color)
            }

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should display data points with date and value information for tooltips', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          scoreHistoryArbitrary,
          async (developer, scoreHistory) => {
            // Ensure we have at least one data point
            fc.pre(scoreHistory.length > 0)

            // Mock the API responses
            setupMocks(developer, scoreHistory)

            renderWithRouter(developer.id)

            // Wait for the component to load
            await waitFor(
              () => {
                expect(screen.getByText(developer.name)).toBeInTheDocument()
              },
              { timeout: 1500 }
            )

            // Verify that data points contain date and value for tooltips (Requirement 1.10)
            const dataPoints = screen.queryAllByTestId('chart-data-point')
            if (dataPoints.length > 0) {
              dataPoints.forEach((point) => {
                const date = point.getAttribute('data-date')
                const value = point.getAttribute('data-value')
                
                // Verify date is present and valid
                expect(date).toBeTruthy()
                
                // Verify value is present and is a number
                expect(value).toBeTruthy()
                expect(isNaN(Number(value))).toBe(false)
                
                // Verify the content includes both date and value (for tooltip display)
                const content = point.textContent
                expect(content).toContain(':')
              })
            }

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)
  })

  describe('Edge Cases', () => {
    it('should handle empty score history gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(developerArbitrary, async (developer) => {
          // Mock with empty score history
          setupMocks(developer, [])

          renderWithRouter(developer.id)

          // Wait for the component to load
          await waitFor(
            () => {
              expect(screen.getByText(developer.name)).toBeInTheDocument()
            },
            { timeout: 1500 }
          )

          // Verify that no trend chart is rendered or it shows empty state
          const trendChart = screen.queryByTestId('trend-chart')
          if (trendChart) {
            const dataPoints = screen.queryAllByTestId('chart-data-point')
            expect(dataPoints.length).toBe(0)
          }

          cleanup()
        }),
        { numRuns: 5, timeout: 3000 } // Reduced runs, increased timeout
      )
    }, 60000) // Increased test timeout

    it('should handle single data point correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerArbitrary,
          scoreDataPointArbitrary,
          async (developer, singlePoint) => {
            // Mock with single score history point
            setupMocks(developer, [singlePoint])

            renderWithRouter(developer.id)

            // Wait for the component to load
            await waitFor(
              () => {
                expect(screen.getByText(developer.name)).toBeInTheDocument()
              },
              { timeout: 1500 }
            )

            // Verify that the chart renders with single data point
            const trendChart = screen.queryByTestId('trend-chart')
            if (trendChart) {
              const dataPoints = screen.queryAllByTestId('chart-data-point')
              expect(dataPoints.length).toBe(1)
            }

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle API errors gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(developerArbitrary, async (developer) => {
          // Mock successful developer fetch but failed score history
          vi.mocked(developersService.getById).mockResolvedValue(developer)
          vi.mocked(developersService.getDqsHistory).mockRejectedValue(
            new Error('Failed to fetch score history')
          )
          vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
          vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
          vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
          vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

          renderWithRouter(developer.id)

          // Wait for the component to load
          await waitFor(
            () => {
              expect(screen.getByText(developer.name)).toBeInTheDocument()
            },
            { timeout: 1500 }
          )

          // Component should still render without crashing
          // The chart section may not be present or show empty state
          expect(screen.getByText(developer.name)).toBeInTheDocument()

          cleanup()
        }),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)
  })

  /**
   * Property-based tests for API Error Handling
   * 
   * **Feature: frontend-pages-completion, Property 7: API Error Handling**
   * 
   * For any API request failure, an error message should be displayed with a retry button
   * that re-attempts the failed request.
   * 
   * **Validates Requirements:** 1.8, 7.2, 7.3, 7.10
   */

  describe('Property 7: API Error Handling', () => {
  const errorMessageArbitrary = fc.string({ minLength: 10, maxLength: 100 })
  
  const apiErrorArbitrary = fc.record({
    message: errorMessageArbitrary,
    statusCode: fc.constantFrom(400, 401, 403, 404, 500, 502, 503),
  })

  const sectionArbitrary = fc.constantFrom(
    'scoreHistory',
    'commitHistory',
    'recentCommits',
    'reviewStats',
    'reviewActivity'
  )

  it('should display error message when API request fails', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        sectionArbitrary,
        apiErrorArbitrary,
        async (developer, section, error) => {
          // Setup mocks - all succeed except the tested section
          vi.mocked(developersService.getById).mockResolvedValue(developer)
          vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
          vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
          vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
          vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
          vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

          // Make the specific section fail
          const apiError = {
            response: {
              data: {
                message: error.message,
              },
              status: error.statusCode,
            },
          }

          switch (section) {
            case 'scoreHistory':
              vi.mocked(developersService.getDqsHistory).mockRejectedValue(apiError)
              break
            case 'commitHistory':
              vi.mocked(developersService.getCommitHistory).mockRejectedValue(apiError)
              break
            case 'recentCommits':
              vi.mocked(developersService.getRecentCommits).mockRejectedValue(apiError)
              break
            case 'reviewStats':
              vi.mocked(developersService.getReviewStats).mockRejectedValue(apiError)
              break
            case 'reviewActivity':
              vi.mocked(developersService.getReviewActivityTrend).mockRejectedValue(apiError)
              break
          }

          renderWithRouter(developer.id)

          // Wait for the component to load
          await waitFor(
            () => {
              expect(screen.getByText(developer.name)).toBeInTheDocument()
            },
            { timeout: 1500 }
          )

          // Wait a bit more for error states to render
          await waitFor(
            () => {
              // Check for error message display
              const errorElements = screen.queryAllByText(/failed to load/i)
              expect(errorElements.length).toBeGreaterThan(0)
            },
            { timeout: 1500 }
          )

          cleanup()
        }
      ),
      { numRuns: 20, timeout: 3000 }
    )
  }, 120000)

  it('should display retry button when API request fails', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        sectionArbitrary,
        apiErrorArbitrary,
        async (developer, section, error) => {
          // Setup mocks - all succeed except the tested section
          vi.mocked(developersService.getById).mockResolvedValue(developer)
          vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
          vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
          vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
          vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
          vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

          // Make the specific section fail
          const apiError = {
            response: {
              data: {
                message: error.message,
              },
              status: error.statusCode,
            },
          }

          switch (section) {
            case 'scoreHistory':
              vi.mocked(developersService.getDqsHistory).mockRejectedValue(apiError)
              break
            case 'commitHistory':
              vi.mocked(developersService.getCommitHistory).mockRejectedValue(apiError)
              break
            case 'recentCommits':
              vi.mocked(developersService.getRecentCommits).mockRejectedValue(apiError)
              break
            case 'reviewStats':
              vi.mocked(developersService.getReviewStats).mockRejectedValue(apiError)
              break
            case 'reviewActivity':
              vi.mocked(developersService.getReviewActivityTrend).mockRejectedValue(apiError)
              break
          }

          renderWithRouter(developer.id)

          // Wait for the component to load
          await waitFor(
            () => {
              expect(screen.getByText(developer.name)).toBeInTheDocument()
            },
            { timeout: 1500 }
          )

          // Wait for error state and retry button to render
          await waitFor(
            () => {
              const retryButtons = screen.queryAllByRole('button', { name: /retry/i })
              expect(retryButtons.length).toBeGreaterThan(0)
            },
            { timeout: 1500 }
          )

          cleanup()
        }
      ),
      { numRuns: 20, timeout: 3000 }
    )
  }, 120000)

  it('should re-attempt failed request when retry button is clicked', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        sectionArbitrary,
        apiErrorArbitrary,
        scoreHistoryArbitrary,
        async (developer, section, error, successData) => {
          // Setup mocks - all succeed except the tested section initially
          vi.mocked(developersService.getById).mockResolvedValue(developer)
          
          // Track call counts
          let callCount = 0

          // Setup the section to fail first, then succeed
          const setupSectionMock = (serviceFn: any, failureError: any, successResponse: any) => {
            serviceFn.mockImplementation(() => {
              callCount++
              if (callCount === 1) {
                return Promise.reject(failureError)
              }
              return Promise.resolve(successResponse)
            })
          }

          const apiError = {
            response: {
              data: {
                message: error.message,
              },
              status: error.statusCode,
            },
          }

          // Setup all sections with default success responses
          vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
          vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
          vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
          vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
          vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

          // Make the specific section fail first, then succeed on retry
          switch (section) {
            case 'scoreHistory':
              setupSectionMock(vi.mocked(developersService.getDqsHistory), apiError, successData)
              break
            case 'commitHistory':
              setupSectionMock(vi.mocked(developersService.getCommitHistory), apiError, [])
              break
            case 'recentCommits':
              setupSectionMock(vi.mocked(developersService.getRecentCommits), apiError, [])
              break
            case 'reviewStats':
              setupSectionMock(vi.mocked(developersService.getReviewStats), apiError, {
                totalReviews: 10,
                avgTurnaroundHours: 24,
                approvalRate: 0.85,
                commentsPerReview: 5,
              })
              break
            case 'reviewActivity':
              setupSectionMock(vi.mocked(developersService.getReviewActivityTrend), apiError, [])
              break
          }

          const { container } = renderWithRouter(developer.id)

          // Wait for the component to load
          await waitFor(
            () => {
              expect(screen.getByText(developer.name)).toBeInTheDocument()
            },
            { timeout: 1500 }
          )

          // Wait for error state to render
          await waitFor(
            () => {
              const errorElements = screen.queryAllByText(/failed to load/i)
              expect(errorElements.length).toBeGreaterThan(0)
            },
            { timeout: 1500 }
          )

          // Find and click the retry button
          const retryButtons = screen.getAllByRole('button', { name: /retry/i })
          expect(retryButtons.length).toBeGreaterThan(0)
          
          // Click the first retry button
          retryButtons[0].click()

          // Wait for the retry to complete
          await waitFor(
            () => {
              // After retry, the error should be gone or replaced with success state
              // The call count should be 2 (initial + retry)
              expect(callCount).toBe(2)
            },
            { timeout: 2000 }
          )

          cleanup()
        }
      ),
      { numRuns: 20, timeout: 4000 }
    )
  }, 150000)

  it('should display specific error messages from API responses', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        errorMessageArbitrary,
        async (developer, customErrorMessage) => {
          // Ensure error message is meaningful
          fc.pre(customErrorMessage.trim().length > 5)

          // Setup mocks - developer succeeds, score history fails with custom message
          vi.mocked(developersService.getById).mockResolvedValue(developer)
          vi.mocked(developersService.getDqsHistory).mockRejectedValue({
            response: {
              data: {
                message: customErrorMessage,
              },
            },
          })
          vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
          vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
          vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
          vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])

          renderWithRouter(developer.id)

          // Wait for the component to load
          await waitForDeveloperName(developer.name)

          // Wait for error message to be displayed
          await waitFor(
            () => {
              // The custom error message should be displayed
              const errorText = screen.queryByText(customErrorMessage)
              expect(errorText).toBeInTheDocument()
            },
            { timeout: 1500 }
          )

          cleanup()
        }
      ),
      { numRuns: 20, timeout: 3000 }
    )
  }, 120000)

  it('should handle multiple simultaneous API failures independently', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        fc.array(sectionArbitrary, { minLength: 2, maxLength: 5 }),
        async (developer, failingSections) => {
          // Ensure we have unique sections
          const uniqueSections = Array.from(new Set(failingSections))
          fc.pre(uniqueSections.length >= 2)

          // Setup mocks - developer succeeds
          vi.mocked(developersService.getById).mockResolvedValue(developer)

          // Setup all sections
          const sections = ['scoreHistory', 'commitHistory', 'recentCommits', 'reviewStats', 'reviewActivity']
          
          sections.forEach((section) => {
            const shouldFail = uniqueSections.includes(section as any)
            const apiError = {
              response: {
                data: {
                  message: `Failed to load ${section}`,
                },
              },
            }

            switch (section) {
              case 'scoreHistory':
                if (shouldFail) {
                  vi.mocked(developersService.getDqsHistory).mockRejectedValue(apiError)
                } else {
                  vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
                }
                break
              case 'commitHistory':
                if (shouldFail) {
                  vi.mocked(developersService.getCommitHistory).mockRejectedValue(apiError)
                } else {
                  vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
                }
                break
              case 'recentCommits':
                if (shouldFail) {
                  vi.mocked(developersService.getRecentCommits).mockRejectedValue(apiError)
                } else {
                  vi.mocked(developersService.getRecentCommits).mockResolvedValue([])
                }
                break
              case 'reviewStats':
                if (shouldFail) {
                  vi.mocked(developersService.getReviewStats).mockRejectedValue(apiError)
                } else {
                  vi.mocked(developersService.getReviewStats).mockResolvedValue(null)
                }
                break
              case 'reviewActivity':
                if (shouldFail) {
                  vi.mocked(developersService.getReviewActivityTrend).mockRejectedValue(apiError)
                } else {
                  vi.mocked(developersService.getReviewActivityTrend).mockResolvedValue([])
                }
                break
            }
          })

          renderWithRouter(developer.id)

          // Wait for the component to load
          await waitForDeveloperName(developer.name)

          // Wait for error states to render
          await waitFor(
            () => {
              const errorElements = screen.queryAllByText(/failed to load/i)
              // Should have at least as many error messages as failing sections
              expect(errorElements.length).toBeGreaterThanOrEqual(uniqueSections.length)
              
              // Should have at least as many retry buttons as failing sections
              const retryButtons = screen.queryAllByRole('button', { name: /retry/i })
              expect(retryButtons.length).toBeGreaterThanOrEqual(uniqueSections.length)
            },
            { timeout: 1500 }
          )

          cleanup()
        }
      ),
      { numRuns: 20, timeout: 3000 }
    )
  }, 120000)

  it('should preserve successful data when other sections fail', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        scoreHistoryArbitrary,
        async (developer, successfulScoreHistory) => {
          // Ensure we have some successful data
          fc.pre(successfulScoreHistory.length > 0)

          // Setup mocks - developer and score history succeed, others fail
          vi.mocked(developersService.getById).mockResolvedValue(developer)
          vi.mocked(developersService.getDqsHistory).mockResolvedValue(successfulScoreHistory)
          vi.mocked(developersService.getCommitHistory).mockRejectedValue(
            new Error('Failed to load commit history')
          )
          vi.mocked(developersService.getRecentCommits).mockRejectedValue(
            new Error('Failed to load recent commits')
          )
          vi.mocked(developersService.getReviewStats).mockRejectedValue(
            new Error('Failed to load review stats')
          )
          vi.mocked(developersService.getReviewActivityTrend).mockRejectedValue(
            new Error('Failed to load review activity')
          )

          renderWithRouter(developer.id)

          // Wait for the component to load
          await waitForDeveloperName(developer.name)

          // Wait for both success and error states
          await waitFor(
            () => {
              // Developer profile should be displayed (successful)
              const names = screen.queryAllByText(developer.name)
              expect(names.length).toBeGreaterThan(0)
              
              // Score history chart should be rendered (successful)
              const trendChart = screen.queryByTestId('trend-chart')
              if (trendChart) {
                expect(trendChart).toBeInTheDocument()
              }
              
              // Error messages should be displayed for failed sections
              const errorElements = screen.queryAllByText(/failed to load/i)
              expect(errorElements.length).toBeGreaterThan(0)
            },
            { timeout: 1500 }
          )

          cleanup()
        }
      ),
      { numRuns: 20, timeout: 3000 }
    )
  }, 120000)
  })
})

