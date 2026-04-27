import { useEffect, useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'

interface UseStaleDataIndicatorOptions {
  /**
   * The React Query result object
   */
  query: UseQueryResult<any, any>
  
  /**
   * Time in milliseconds after which data is considered stale
   * Default: 5 minutes (300000ms)
   */
  staleTime?: number
  
  /**
   * Whether to enable automatic background refetch
   * Default: true
   */
  enableBackgroundRefetch?: boolean
  
  /**
   * Interval in milliseconds for background refetch
   * Default: 30 seconds (30000ms)
   */
  refetchInterval?: number
}

interface UseStaleDataIndicatorReturn {
  /**
   * Whether the data is currently stale
   */
  isStale: boolean
  
  /**
   * Whether a refresh operation is in progress
   */
  isRefreshing: boolean
  
  /**
   * Timestamp of when the data was last fetched
   */
  lastUpdated: Date | null
  
  /**
   * Function to manually refresh the data
   */
  refresh: () => void
}

/**
 * Custom hook for managing stale data indicators with React Query
 * 
 * This hook monitors a React Query result and provides:
 * - Stale data detection based on configurable time threshold
 * - Manual refresh functionality
 * - Optional automatic background refetch
 * - Last updated timestamp tracking
 * 
 * **Validates: Requirements 7.5**
 * 
 * @example
 * ```tsx
 * const query = useQuery({ queryKey: ['data'], queryFn: fetchData })
 * const { isStale, isRefreshing, lastUpdated, refresh } = useStaleDataIndicator({ query })
 * 
 * return (
 *   <div>
 *     <StaleDataIndicator 
 *       isStale={isStale} 
 *       onRefresh={refresh}
 *       isRefreshing={isRefreshing}
 *       lastUpdated={lastUpdated}
 *     />
 *     {query.data && <DataDisplay data={query.data} />}
 *   </div>
 * )
 * ```
 */
export function useStaleDataIndicator({
  query,
  staleTime = 5 * 60 * 1000, // 5 minutes default
  enableBackgroundRefetch = true,
  refetchInterval = 30 * 1000, // 30 seconds default
}: UseStaleDataIndicatorOptions): UseStaleDataIndicatorReturn {
  const [isStale, setIsStale] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // Track when data was last successfully fetched
  useEffect(() => {
    if (query.isSuccess && query.dataUpdatedAt) {
      setLastUpdated(new Date(query.dataUpdatedAt))
      setIsStale(false)
    }
  }, [query.isSuccess, query.dataUpdatedAt])

  // Check if data is stale based on staleTime
  useEffect(() => {
    if (!lastUpdated) return

    const checkStale = () => {
      const now = Date.now()
      const timeSinceUpdate = now - lastUpdated.getTime()
      setIsStale(timeSinceUpdate > staleTime)
    }

    // Check immediately
    checkStale()

    // Set up interval to check periodically
    const intervalId = setInterval(checkStale, 10000) // Check every 10 seconds

    return () => clearInterval(intervalId)
  }, [lastUpdated, staleTime])

  // Optional background refetch when data is stale
  useEffect(() => {
    if (!enableBackgroundRefetch || !isStale) return

    const refetchIntervalId = setInterval(() => {
      if (isStale && !query.isFetching) {
        query.refetch()
      }
    }, refetchInterval)

    return () => clearInterval(refetchIntervalId)
  }, [isStale, enableBackgroundRefetch, refetchInterval, query])

  // Manual refresh function
  const refresh = () => {
    query.refetch()
  }

  return {
    isStale,
    isRefreshing: query.isFetching,
    lastUpdated,
    refresh,
  }
}
