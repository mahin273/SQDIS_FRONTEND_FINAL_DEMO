import { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { StaleDataIndicator } from './StaleDataIndicator'
import { useStaleDataIndicator } from '@/hooks/useStaleDataIndicator'

interface StaleDataWrapperProps {
  /**
   * The React Query result object
   */
  query: UseQueryResult<any, any>
  
  /**
   * Children to render
   */
  children: ReactNode
  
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
  
  /**
   * Display variant for the stale indicator
   * Default: 'banner'
   */
  variant?: 'banner' | 'inline'
  
  /**
   * Optional custom message for the stale indicator
   */
  message?: string
  
  /**
   * Optional className for the wrapper
   */
  className?: string
}

/**
 * StaleDataWrapper Component
 * 
 * A wrapper component that automatically manages stale data indicators
 * for React Query results. Wraps content and displays a stale data
 * indicator when the data becomes outdated.
 * 
 * **Validates: Requirements 7.5**
 * 
 * @example
 * ```tsx
 * const query = useQuery({ queryKey: ['data'], queryFn: fetchData })
 * 
 * return (
 *   <StaleDataWrapper query={query} staleTime={5 * 60 * 1000}>
 *     <DataDisplay data={query.data} />
 *   </StaleDataWrapper>
 * )
 * ```
 */
export function StaleDataWrapper({
  query,
  children,
  staleTime = 5 * 60 * 1000,
  enableBackgroundRefetch = true,
  refetchInterval = 30 * 1000,
  variant = 'banner',
  message,
  className,
}: StaleDataWrapperProps) {
  const { isStale, isRefreshing, lastUpdated, refresh } = useStaleDataIndicator({
    query,
    staleTime,
    enableBackgroundRefetch,
    refetchInterval,
  })

  return (
    <div className={className}>
      <StaleDataIndicator
        isStale={isStale}
        onRefresh={refresh}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated || undefined}
        variant={variant}
        message={message}
        className="mb-4"
      />
      {children}
    </div>
  )
}
