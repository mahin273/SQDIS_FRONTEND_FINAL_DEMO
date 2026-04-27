import { useQuery, UseQueryOptions, UseQueryResult } from '@tanstack/react-query'

/**
 * Custom hook that wraps useQuery with cache-first display behavior.
 * 
 * This hook demonstrates the cache-first pattern where:
 * 1. Cached data is displayed immediately if available
 * 2. Fresh data is fetched in the background
 * 3. UI updates automatically when fresh data arrives
 * 
 * The global queryClient configuration already enables cache-first behavior,
 * but this hook provides a convenient wrapper with additional utilities.
 * 
 * @example
 * ```tsx
 * const { data, isInitialLoading, isRefreshing } = useCacheFirstQuery({
 *   queryKey: ['developer', id],
 *   queryFn: () => developersService.getById(id),
 * })
 * 
 * if (isInitialLoading) {
 *   return <Skeleton />
 * }
 * 
 * return (
 *   <div>
 *     {isRefreshing && <RefreshIndicator />}
 *     <Content data={data} />
 *   </div>
 * )
 * ```
 */
export function useCacheFirstQuery<
  TQueryFnData = unknown,
  TError = Error,
  TData = TQueryFnData,
>(
  options: UseQueryOptions<TQueryFnData, TError, TData>
): UseQueryResult<TData, TError> & {
  /**
   * True only on the first load when no cache exists.
   * Use this to show full-page loading states.
   */
  isInitialLoading: boolean
  
  /**
   * True when fetching fresh data in the background while cached data is displayed.
   * Use this to show subtle refresh indicators.
   */
  isRefreshing: boolean
  
  /**
   * True if cached data is being displayed (may be stale).
   */
  isShowingCachedData: boolean
} {
  const query = useQuery(options)
  
  return {
    ...query,
    isInitialLoading: query.isLoading && !query.data,
    isRefreshing: query.isFetching && !query.isLoading,
    isShowingCachedData: !!query.data && query.isStale,
  }
}

/**
 * Hook for queries that should always show the freshest data.
 * Sets staleTime to 0, meaning data is always considered stale
 * and will be refetched on every mount.
 * 
 * Use this for real-time or frequently changing data like notifications.
 * 
 * @example
 * ```tsx
 * const { data } = useAlwaysFreshQuery({
 *   queryKey: ['notifications', 'unread'],
 *   queryFn: () => notificationsService.getUnreadCount(),
 * })
 * ```
 */
export function useAlwaysFreshQuery<
  TQueryFnData = unknown,
  TError = Error,
  TData = TQueryFnData,
>(
  options: UseQueryOptions<TQueryFnData, TError, TData>
): UseQueryResult<TData, TError> {
  return useQuery({
    ...options,
    staleTime: 0, // Always consider data stale
    gcTime: 1000 * 60 * 5, // Keep in cache for 5 minutes
  })
}

/**
 * Hook for queries that rarely change and can be cached for longer.
 * Sets staleTime to 15 minutes for data that doesn't change often.
 * 
 * Use this for configuration, settings, or reference data.
 * 
 * @example
 * ```tsx
 * const { data } = useLongCacheQuery({
 *   queryKey: ['organization', orgId],
 *   queryFn: () => organizationService.getById(orgId),
 * })
 * ```
 */
export function useLongCacheQuery<
  TQueryFnData = unknown,
  TError = Error,
  TData = TQueryFnData,
>(
  options: UseQueryOptions<TQueryFnData, TError, TData>
): UseQueryResult<TData, TError> {
  return useQuery({
    ...options,
    staleTime: 1000 * 60 * 15, // 15 minutes
    gcTime: 1000 * 60 * 60, // 1 hour
  })
}
