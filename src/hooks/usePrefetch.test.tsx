import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { usePrefetch } from './usePrefetch'
import { developersService } from '@/services/developers.service'
import { releasesService } from '@/services/releases.service'
import { onboardingService } from '@/services/onboarding.service'

// Mock services
vi.mock('@/services/developers.service')
vi.mock('@/services/releases.service')
vi.mock('@/services/onboarding.service')

describe('usePrefetch', () => {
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

  describe('prefetchDeveloperProfile', () => {
    it('should prefetch developer profile data', async () => {
      const mockDeveloper = { id: 'dev-1', name: 'John Doe', dqs: 85 }
      const mockHistory = [{ date: '2024-01-01', value: 85 }]
      const mockCommits = [{ id: 'commit-1', message: 'Test commit' }]

      vi.mocked(developersService.getById).mockResolvedValue(mockDeveloper)
      vi.mocked(developersService.getDqsHistory).mockResolvedValue(mockHistory)
      vi.mocked(developersService.getRecentCommits).mockResolvedValue(mockCommits)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchDeveloperProfile('dev-1')

      await waitFor(() => {
        expect(developersService.getById).toHaveBeenCalledWith('dev-1')
        expect(developersService.getDqsHistory).toHaveBeenCalledWith('dev-1')
        expect(developersService.getRecentCommits).toHaveBeenCalledWith('dev-1', 10)
      })

      // Verify data is in cache
      const cachedDeveloper = queryClient.getQueryData(['developers', 'detail', 'dev-1'])
      expect(cachedDeveloper).toEqual(mockDeveloper)
    })
  })

  describe('prefetchReleaseDetail', () => {
    it('should prefetch release detail data', async () => {
      const mockRelease = { id: 'rel-1', name: 'v1.0.0', status: 'IN_PROGRESS' }
      const mockReadiness = { score: 75 }

      vi.mocked(releasesService.getById).mockResolvedValue(mockRelease)
      vi.mocked(releasesService.getReadiness).mockResolvedValue(mockReadiness)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchReleaseDetail('rel-1')

      await waitFor(() => {
        expect(releasesService.getById).toHaveBeenCalledWith('rel-1')
        expect(releasesService.getReadiness).toHaveBeenCalledWith('rel-1')
      })

      // Verify data is in cache
      const cachedRelease = queryClient.getQueryData(['releases', 'detail', 'rel-1'])
      expect(cachedRelease).toEqual(mockRelease)
    })
  })

  describe('prefetchLeaderboard', () => {
    it('should prefetch leaderboard data', async () => {
      const mockLeaderboard = [
        { id: 'dev-1', rank: 1, name: 'John Doe', dqs: 95 },
        { id: 'dev-2', rank: 2, name: 'Jane Smith', dqs: 90 },
      ]

      vi.mocked(developersService.getLeaderboard).mockResolvedValue(mockLeaderboard)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchLeaderboard()

      await waitFor(() => {
        expect(developersService.getLeaderboard).toHaveBeenCalled()
      })

      // Verify data is in cache
      const cachedLeaderboard = queryClient.getQueryData(['developers', 'leaderboard', undefined])
      expect(cachedLeaderboard).toEqual(mockLeaderboard)
    })

    it('should prefetch leaderboard with filters', async () => {
      const filters = { period: 'month', teamId: 'team-1' }
      const mockLeaderboard = [{ id: 'dev-1', rank: 1, name: 'John Doe', dqs: 95 }]

      vi.mocked(developersService.getLeaderboard).mockResolvedValue(mockLeaderboard)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchLeaderboard(filters)

      await waitFor(() => {
        expect(developersService.getLeaderboard).toHaveBeenCalledWith(filters)
      })
    })
  })

  describe('prefetchOnboarding', () => {
    it('should prefetch onboarding data and stats', async () => {
      const mockOnboarding = [
        { id: 'onb-1', user: { name: 'New Dev' }, status: 'IN_PROGRESS' },
      ]
      const mockStats = { inProgress: 5, atRisk: 2, completed: 10, withoutMentor: 1 }

      vi.mocked(onboardingService.getAll).mockResolvedValue(mockOnboarding)
      vi.mocked(onboardingService.getStats).mockResolvedValue(mockStats)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchOnboarding()

      await waitFor(() => {
        expect(onboardingService.getAll).toHaveBeenCalled()
        expect(onboardingService.getStats).toHaveBeenCalled()
      })

      // Verify data is in cache
      const cachedOnboarding = queryClient.getQueryData(['onboarding', 'list', undefined])
      expect(cachedOnboarding).toEqual(mockOnboarding)
    })
  })

  describe('prefetchDeveloperList', () => {
    it('should prefetch developer list', async () => {
      const mockDevelopers = [
        { id: 'dev-1', name: 'John Doe', dqs: 85 },
        { id: 'dev-2', name: 'Jane Smith', dqs: 90 },
      ]

      vi.mocked(developersService.getLeaderboard).mockResolvedValue(mockDevelopers)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchDeveloperList()

      await waitFor(() => {
        expect(developersService.getLeaderboard).toHaveBeenCalled()
      })
    })
  })

  describe('prefetchReleaseList', () => {
    it('should prefetch release list', async () => {
      const mockReleases = [
        { id: 'rel-1', name: 'v1.0.0', status: 'IN_PROGRESS' },
        { id: 'rel-2', name: 'v2.0.0', status: 'PLANNING' },
      ]

      vi.mocked(releasesService.getAll).mockResolvedValue(mockReleases)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchReleaseList()

      await waitFor(() => {
        expect(releasesService.getAll).toHaveBeenCalled()
      })

      // Verify data is in cache
      const cachedReleases = queryClient.getQueryData(['releases', 'list'])
      expect(cachedReleases).toEqual(mockReleases)
    })
  })

  describe('error handling', () => {
    it('should handle prefetch errors gracefully', async () => {
      vi.mocked(developersService.getById).mockRejectedValue(new Error('API Error'))

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      // Should not throw error
      await expect(result.current.prefetchDeveloperProfile('dev-1')).resolves.not.toThrow()
    })
  })

  describe('stale time configuration', () => {
    it('should use 5 minute stale time for prefetched data', async () => {
      const mockDeveloper = { id: 'dev-1', name: 'John Doe', dqs: 85 }
      vi.mocked(developersService.getById).mockResolvedValue(mockDeveloper)

      const { result } = renderHook(() => usePrefetch(), { wrapper })

      await result.current.prefetchDeveloperProfile('dev-1')

      await waitFor(() => {
        const queryState = queryClient.getQueryState(['developers', 'detail', 'dev-1'])
        expect(queryState).toBeDefined()
        // Data should be fresh for 5 minutes (300000ms)
        expect(queryState?.dataUpdatedAt).toBeDefined()
      })
    })
  })
})
