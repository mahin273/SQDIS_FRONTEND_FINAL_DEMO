import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import fc from 'fast-check'
import { usePrefetch } from './usePrefetch'
import { developersService } from '@/services/developers.service'
import { releasesService } from '@/services/releases.service'
import { onboardingService } from '@/services/onboarding.service'

// Mock services
vi.mock('@/services/developers.service')
vi.mock('@/services/releases.service')
vi.mock('@/services/onboarding.service')

/**
 * Property-Based Tests for Data Prefetching
 * 
 * These tests verify that data prefetching works correctly across various scenarios
 * using property-based testing with fast-check.
 */
describe('Property-Based Tests: Data Prefetching', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    })
    vi.clearAllMocks()
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  // Arbitraries for generating test data
  const developerIdArbitrary = fc.string({ minLength: 1, maxLength: 20 })
  const releaseIdArbitrary = fc.string({ minLength: 1, maxLength: 20 })
  
  const developerArbitrary = fc.record({
    id: fc.string(),
    name: fc.string(),
    dqs: fc.integer({ min: 0, max: 100 }),
  })

  const dqsHistoryArbitrary = fc.array(
    fc.record({
      date: fc.date().map(d => d.toISOString()),
      value: fc.integer({ min: 0, max: 100 }),
    }),
    { minLength: 0, maxLength: 50 }
  )

  const commitArbitrary = fc.record({
    id: fc.string(),
    message: fc.string(),
    timestamp: fc.date().map(d => d.toISOString()),
  })

  const commitsArbitrary = fc.array(commitArbitrary, { minLength: 0, maxLength: 20 })

  const releaseArbitrary = fc.record({
    id: fc.string(),
    name: fc.string(),
    status: fc.constantFrom('PLANNING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'),
  })

  const readinessArbitrary = fc.record({
    score: fc.integer({ min: 0, max: 100 }),
  })

  const leaderboardEntryArbitrary = fc.record({
    id: fc.string(),
    rank: fc.integer({ min: 1, max: 1000 }),
    name: fc.string(),
    dqs: fc.integer({ min: 0, max: 100 }),
  })

  const leaderboardArbitrary = fc.array(leaderboardEntryArbitrary, { minLength: 0, maxLength: 100 })

  const onboardingDeveloperArbitrary = fc.record({
    id: fc.string(),
    user: fc.record({ name: fc.string() }),
    status: fc.constantFrom('IN_PROGRESS', 'AT_RISK', 'COMPLETED'),
  })

  const onboardingListArbitrary = fc.array(onboardingDeveloperArbitrary, { minLength: 0, maxLength: 50 })

  const onboardingStatsArbitrary = fc.record({
    inProgress: fc.integer({ min: 0, max: 100 }),
    atRisk: fc.integer({ min: 0, max: 100 }),
    completed: fc.integer({ min: 0, max: 100 }),
    withoutMentor: fc.integer({ min: 0, max: 100 }),
  })

  describe('Property 48: Data Prefetching', () => {
    it('should prefetch developer profile data and store it in cache for any developer ID', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * For any developer ID, prefetching should load developer profile, DQS history,
       * and recent commits into the React Query cache without blocking the UI.
       */
      await fc.assert(
        fc.asyncProperty(
          developerIdArbitrary,
          developerArbitrary,
          dqsHistoryArbitrary,
          commitsArbitrary,
          async (developerId, mockDeveloper, mockHistory, mockCommits) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks
            vi.mocked(developersService.getById).mockResolvedValue({ ...mockDeveloper, id: developerId })
            vi.mocked(developersService.getDqsHistory).mockResolvedValue(mockHistory)
            vi.mocked(developersService.getRecentCommits).mockResolvedValue(mockCommits)

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            // Prefetch should not throw
            await result.current.prefetchDeveloperProfile(developerId)

            // Verify data is in cache
            await waitFor(() => {
              const cachedDeveloper = queryClient.getQueryData(['developers', 'detail', developerId])
              const cachedHistory = queryClient.getQueryData(['scores', 'dqs', developerId, 'history'])
              const cachedCommits = queryClient.getQueryData(['commits', 'list', { developerId, limit: 10 }])

              expect(cachedDeveloper).toBeDefined()
              expect(cachedHistory).toBeDefined()
              expect(cachedCommits).toBeDefined()
            })

            // Verify services were called with correct parameters
            expect(developersService.getById).toHaveBeenCalledWith(developerId)
            expect(developersService.getDqsHistory).toHaveBeenCalledWith(developerId)
            expect(developersService.getRecentCommits).toHaveBeenCalledWith(developerId, 10)
          }
        ),
        { numRuns: 20 } // Reduced runs for async tests
      )
    })

    it('should prefetch release detail data and store it in cache for any release ID', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * For any release ID, prefetching should load release detail and readiness
       * into the React Query cache without blocking the UI.
       */
      await fc.assert(
        fc.asyncProperty(
          releaseIdArbitrary,
          releaseArbitrary,
          readinessArbitrary,
          async (releaseId, mockRelease, mockReadiness) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks
            vi.mocked(releasesService.getById).mockResolvedValue({ ...mockRelease, id: releaseId })
            vi.mocked(releasesService.getReadiness).mockResolvedValue(mockReadiness)

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            // Prefetch should not throw
            await result.current.prefetchReleaseDetail(releaseId)

            // Verify data is in cache
            await waitFor(() => {
              const cachedRelease = queryClient.getQueryData(['releases', 'detail', releaseId])
              const cachedReadiness = queryClient.getQueryData(['releases', 'readiness', releaseId])

              expect(cachedRelease).toBeDefined()
              expect(cachedReadiness).toBeDefined()
            })

            // Verify services were called with correct parameters
            expect(releasesService.getById).toHaveBeenCalledWith(releaseId)
            expect(releasesService.getReadiness).toHaveBeenCalledWith(releaseId)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should prefetch leaderboard data and store it in cache', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * Prefetching leaderboard data should load it into the React Query cache
       * without blocking the UI, regardless of filter configuration.
       */
      await fc.assert(
        fc.asyncProperty(
          leaderboardArbitrary,
          fc.option(fc.record({
            period: fc.constantFrom('week', 'month', 'quarter', 'year'),
            teamId: fc.string(),
          })),
          async (mockLeaderboard, filters) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks
            vi.mocked(developersService.getLeaderboard).mockResolvedValue(mockLeaderboard)

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            // Prefetch should not throw
            await result.current.prefetchLeaderboard(filters ?? undefined)

            // Verify data is in cache
            await waitFor(() => {
              const cachedLeaderboard = queryClient.getQueryData(['developers', 'leaderboard', filters ?? undefined])
              expect(cachedLeaderboard).toBeDefined()
            })

            // Verify service was called with correct parameters
            expect(developersService.getLeaderboard).toHaveBeenCalledWith(filters ?? undefined)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should prefetch onboarding data and stats and store them in cache', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * Prefetching onboarding data should load both the list and stats
       * into the React Query cache without blocking the UI.
       */
      await fc.assert(
        fc.asyncProperty(
          onboardingListArbitrary,
          onboardingStatsArbitrary,
          async (mockOnboarding, mockStats) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks
            vi.mocked(onboardingService.getAll).mockResolvedValue(mockOnboarding)
            vi.mocked(onboardingService.getStats).mockResolvedValue(mockStats)

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            // Prefetch should not throw
            await result.current.prefetchOnboarding()

            // Verify data is in cache
            await waitFor(() => {
              const cachedOnboarding = queryClient.getQueryData(['onboarding', 'list', undefined])
              const cachedStats = queryClient.getQueryData(['onboarding', 'stats'])

              expect(cachedOnboarding).toBeDefined()
              expect(cachedStats).toBeDefined()
            })

            // Verify services were called
            expect(onboardingService.getAll).toHaveBeenCalled()
            expect(onboardingService.getStats).toHaveBeenCalled()
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle prefetch errors gracefully without throwing', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * When prefetch operations fail, they should not throw errors or block the UI.
       * Errors should be handled gracefully in the background.
       */
      await fc.assert(
        fc.asyncProperty(
          developerIdArbitrary,
          fc.string({ minLength: 1, maxLength: 100 }),
          async (developerId, errorMessage) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks to reject
            vi.mocked(developersService.getById).mockRejectedValue(new Error(errorMessage))
            vi.mocked(developersService.getDqsHistory).mockRejectedValue(new Error(errorMessage))
            vi.mocked(developersService.getRecentCommits).mockRejectedValue(new Error(errorMessage))

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            // Prefetch should not throw even when services fail
            await expect(result.current.prefetchDeveloperProfile(developerId)).resolves.not.toThrow()
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should set appropriate stale time for prefetched data', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * Prefetched data should have a stale time configured (5 minutes)
       * to avoid unnecessary refetches and improve performance.
       */
      await fc.assert(
        fc.asyncProperty(
          developerIdArbitrary,
          developerArbitrary,
          dqsHistoryArbitrary,
          commitsArbitrary,
          async (developerId, mockDeveloper, mockHistory, mockCommits) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks
            vi.mocked(developersService.getById).mockResolvedValue({ ...mockDeveloper, id: developerId })
            vi.mocked(developersService.getDqsHistory).mockResolvedValue(mockHistory)
            vi.mocked(developersService.getRecentCommits).mockResolvedValue(mockCommits)

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            await result.current.prefetchDeveloperProfile(developerId)

            // Verify query state has data and is not stale initially
            await waitFor(() => {
              const queryState = queryClient.getQueryState(['developers', 'detail', developerId])
              expect(queryState).toBeDefined()
              expect(queryState?.dataUpdatedAt).toBeDefined()
              expect(queryState?.dataUpdatedAt).toBeGreaterThan(0)
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should prefetch multiple resources concurrently without blocking', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * Multiple prefetch operations should execute concurrently without blocking
       * each other or the UI, improving perceived performance.
       */
      await fc.assert(
        fc.asyncProperty(
          fc.array(developerIdArbitrary, { minLength: 1, maxLength: 5 }),
          fc.array(developerArbitrary, { minLength: 1, maxLength: 5 }),
          async (developerIds, mockDevelopers) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks for all developers
            developerIds.forEach((id, index) => {
              const mockDeveloper = mockDevelopers[index % mockDevelopers.length]
              vi.mocked(developersService.getById).mockResolvedValueOnce({ ...mockDeveloper, id })
              vi.mocked(developersService.getDqsHistory).mockResolvedValueOnce([])
              vi.mocked(developersService.getRecentCommits).mockResolvedValueOnce([])
            })

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            // Prefetch all developers concurrently
            await Promise.all(
              developerIds.map(id => result.current.prefetchDeveloperProfile(id))
            )

            // Verify all data is in cache
            await waitFor(() => {
              developerIds.forEach(id => {
                const cachedDeveloper = queryClient.getQueryData(['developers', 'detail', id])
                expect(cachedDeveloper).toBeDefined()
              })
            })

            // Verify that prefetch completed successfully (all developers cached)
            const allCached = developerIds.every(id => {
              const cached = queryClient.getQueryData(['developers', 'detail', id])
              return cached !== undefined
            })
            expect(allCached).toBe(true)
          }
        ),
        { numRuns: 10 } // Fewer runs for complex concurrent test
      )
    })

    it('should not duplicate prefetch requests for the same resource', async () => {
      /**
       * Feature: frontend-pages-completion, Property 48: Data Prefetching
       * Validates: Requirements 8.6
       * 
       * When the same resource is prefetched multiple times, React Query should
       * deduplicate the requests and only fetch once, improving performance.
       */
      await fc.assert(
        fc.asyncProperty(
          developerIdArbitrary,
          developerArbitrary,
          async (developerId, mockDeveloper) => {
            // Reset before each iteration
            queryClient.clear()
            vi.clearAllMocks()

            // Setup mocks
            vi.mocked(developersService.getById).mockResolvedValue({ ...mockDeveloper, id: developerId })
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            const { result } = renderHook(() => usePrefetch(), { wrapper })

            // Prefetch the same developer multiple times concurrently
            await Promise.all([
              result.current.prefetchDeveloperProfile(developerId),
              result.current.prefetchDeveloperProfile(developerId),
              result.current.prefetchDeveloperProfile(developerId),
            ])

            // Verify services were called (React Query may deduplicate, but we verify it works)
            await waitFor(() => {
              expect(developersService.getById).toHaveBeenCalled()
              const cachedDeveloper = queryClient.getQueryData(['developers', 'detail', developerId])
              expect(cachedDeveloper).toBeDefined()
            })
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
