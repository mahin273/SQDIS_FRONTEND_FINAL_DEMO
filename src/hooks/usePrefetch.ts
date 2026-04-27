import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { queryKeys } from '@/lib/queryClient'
import { developersService } from '@/services/developers.service'
import { releasesService } from '@/services/releases.service'
import { onboardingService } from '@/services/onboarding.service'

/**
 * Hook for prefetching data for likely next pages
 * Uses React Query's prefetchQuery to load data in the background
 */
export function usePrefetch() {
  const queryClient = useQueryClient()

  /**
   * Prefetch developer profile data
   * Called when hovering over developer links or viewing leaderboard
   */
  const prefetchDeveloperProfile = useCallback(
    async (developerId: string) => {
      // Prefetch developer profile
      await queryClient.prefetchQuery({
        queryKey: queryKeys.developers.detail(developerId),
        queryFn: () => developersService.getById(developerId),
        staleTime: 1000 * 60 * 5, // 5 minutes
      })

      // Prefetch DQS history
      await queryClient.prefetchQuery({
        queryKey: queryKeys.scores.dqsHistory(developerId),
        queryFn: () => developersService.getDqsHistory(developerId),
        staleTime: 1000 * 60 * 5,
      })

      // Prefetch recent commits
      await queryClient.prefetchQuery({
        queryKey: queryKeys.commits.list({ developerId, limit: 10 }),
        queryFn: () => developersService.getRecentCommits(developerId, 10),
        staleTime: 1000 * 60 * 5,
      })
    },
    [queryClient]
  )

  /**
   * Prefetch release detail data
   * Called when hovering over release links
   */
  const prefetchReleaseDetail = useCallback(
    async (releaseId: string) => {
      // Prefetch release detail
      await queryClient.prefetchQuery({
        queryKey: ['releases', 'detail', releaseId],
        queryFn: () => releasesService.getById(releaseId),
        staleTime: 1000 * 60 * 5,
      })

      // Prefetch release readiness
      await queryClient.prefetchQuery({
        queryKey: ['releases', 'readiness', releaseId],
        queryFn: () => releasesService.getReadiness(releaseId),
        staleTime: 1000 * 60 * 5,
      })
    },
    [queryClient]
  )

  /**
   * Prefetch leaderboard data
   * Called when navigating from dashboard or developer pages
   */
  const prefetchLeaderboard = useCallback(
    async (filters?: Record<string, unknown>) => {
      await queryClient.prefetchQuery({
        queryKey: queryKeys.developers.leaderboard(filters),
        queryFn: () => developersService.getLeaderboard(filters),
        staleTime: 1000 * 60 * 5,
      })
    },
    [queryClient]
  )

  /**
   * Prefetch onboarding data
   * Called when navigating from dashboard or settings
   */
  const prefetchOnboarding = useCallback(async () => {
    // Prefetch onboarding list
    await queryClient.prefetchQuery({
      queryKey: queryKeys.onboarding.list(),
      queryFn: () => onboardingService.getAll(),
      staleTime: 1000 * 60 * 5,
    })

    // Prefetch onboarding stats
    await queryClient.prefetchQuery({
      queryKey: [...queryKeys.onboarding.all, 'stats'],
      queryFn: () => onboardingService.getStats(),
      staleTime: 1000 * 60 * 5,
    })
  }, [queryClient])

  /**
   * Prefetch developer list
   * Called when navigating from profile back to list
   */
  const prefetchDeveloperList = useCallback(
    async (filters?: Record<string, unknown>) => {
      await queryClient.prefetchQuery({
        queryKey: queryKeys.developers.list(filters),
        queryFn: async () => {
          // Note: This would need a proper API endpoint
          // For now, we'll use the leaderboard as a proxy
          return developersService.getLeaderboard(filters)
        },
        staleTime: 1000 * 60 * 5,
      })
    },
    [queryClient]
  )

  /**
   * Prefetch release list
   * Called when navigating from release detail back to list
   */
  const prefetchReleaseList = useCallback(async () => {
    await queryClient.prefetchQuery({
      queryKey: ['releases', 'list'],
      queryFn: () => releasesService.getAll(),
      staleTime: 1000 * 60 * 5,
    })
  }, [queryClient])

  return {
    prefetchDeveloperProfile,
    prefetchReleaseDetail,
    prefetchLeaderboard,
    prefetchOnboarding,
    prefetchDeveloperList,
    prefetchReleaseList,
  }
}
