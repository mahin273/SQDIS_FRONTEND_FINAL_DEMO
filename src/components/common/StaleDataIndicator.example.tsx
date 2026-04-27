/**
 * Stale Data Indicator - Integration Examples
 * 
 * This file demonstrates how to integrate stale data indicators into pages.
 * 
 * **Validates: Requirements 7.5**
 */

import { useQuery } from '@tanstack/react-query'
import { StaleDataIndicator } from './StaleDataIndicator'
import { StaleDataWrapper } from './StaleDataWrapper'
import { useStaleDataIndicator } from '@/hooks/useStaleDataIndicator'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui'

// ============================================================================
// Example 1: Manual Integration with useStaleDataIndicator Hook
// ============================================================================

export function ManualIntegrationExample() {
  // Your existing React Query hook
  const query = useQuery({
    queryKey: ['developer', 'profile'],
    queryFn: async () => {
      const response = await fetch('/api/developers/123')
      return response.json()
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnMount: true,
  })

  // Add stale data indicator hook
  const { isStale, isRefreshing, lastUpdated, refresh } = useStaleDataIndicator({
    query,
    staleTime: 5 * 60 * 1000, // Data is stale after 5 minutes
    enableBackgroundRefetch: true, // Auto-refresh in background
    refetchInterval: 30 * 1000, // Refresh every 30 seconds when stale
  })

  return (
    <div className="space-y-4">
      {/* Add stale data indicator at the top of your content */}
      <StaleDataIndicator
        isStale={isStale}
        onRefresh={refresh}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated || undefined}
        variant="banner"
        message="Developer profile data may be outdated"
      />

      {/* Your existing content */}
      {query.isLoading && <div>Loading...</div>}
      {query.error && <div>Error loading data</div>}
      {query.data && (
        <Card>
          <CardHeader>
            <CardTitle>{query.data.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <p>DQS: {query.data.dqs}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ============================================================================
// Example 2: Automatic Integration with StaleDataWrapper
// ============================================================================

export function AutomaticIntegrationExample() {
  const query = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      const response = await fetch('/api/leaderboard')
      return response.json()
    },
  })

  return (
    <StaleDataWrapper
      query={query}
      staleTime={5 * 60 * 1000} // 5 minutes
      enableBackgroundRefetch={true}
      refetchInterval={30 * 1000} // 30 seconds
      variant="banner"
      message="Leaderboard data may be outdated"
    >
      {/* Your existing content - wrapper handles stale indicator automatically */}
      {query.isLoading && <div>Loading...</div>}
      {query.error && <div>Error loading data</div>}
      {query.data && (
        <div>
          {query.data.entries.map((entry: any) => (
            <div key={entry.id}>{entry.name}</div>
          ))}
        </div>
      )}
    </StaleDataWrapper>
  )
}

// ============================================================================
// Example 3: Inline Variant for Compact Spaces
// ============================================================================

export function InlineVariantExample() {
  const query = useQuery({
    queryKey: ['release', 'metrics'],
    queryFn: async () => {
      const response = await fetch('/api/releases/123/metrics')
      return response.json()
    },
  })

  const { isStale, isRefreshing, refresh } = useStaleDataIndicator({
    query,
    staleTime: 2 * 60 * 1000, // 2 minutes for metrics
  })

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Release Metrics</CardTitle>
        {/* Inline variant for compact display */}
        <StaleDataIndicator
          isStale={isStale}
          onRefresh={refresh}
          isRefreshing={isRefreshing}
          variant="inline"
        />
      </CardHeader>
      <CardContent>
        {query.data && (
          <div>
            <p>Total Commits: {query.data.totalCommits}</p>
            <p>Avg DQS: {query.data.avgDqs}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Example 4: Multiple Sections with Individual Stale Indicators
// ============================================================================

export function MultipleSectionsExample() {
  const profileQuery = useQuery({
    queryKey: ['developer', 'profile'],
    queryFn: async () => {
      const response = await fetch('/api/developers/123')
      return response.json()
    },
  })

  const commitsQuery = useQuery({
    queryKey: ['developer', 'commits'],
    queryFn: async () => {
      const response = await fetch('/api/developers/123/commits')
      return response.json()
    },
  })

  const profileStale = useStaleDataIndicator({
    query: profileQuery,
    staleTime: 10 * 60 * 1000, // Profile data: 10 minutes
  })

  const commitsStale = useStaleDataIndicator({
    query: commitsQuery,
    staleTime: 2 * 60 * 1000, // Commits data: 2 minutes (more dynamic)
  })

  return (
    <div className="space-y-6">
      {/* Profile Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Developer Profile</CardTitle>
          <StaleDataIndicator
            isStale={profileStale.isStale}
            onRefresh={profileStale.refresh}
            isRefreshing={profileStale.isRefreshing}
            variant="inline"
          />
        </CardHeader>
        <CardContent>
          {profileQuery.data && <div>{profileQuery.data.name}</div>}
        </CardContent>
      </Card>

      {/* Commits Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Commits</CardTitle>
          <StaleDataIndicator
            isStale={commitsStale.isStale}
            onRefresh={commitsStale.refresh}
            isRefreshing={commitsStale.isRefreshing}
            variant="inline"
          />
        </CardHeader>
        <CardContent>
          {commitsQuery.data && (
            <div>
              {commitsQuery.data.map((commit: any) => (
                <div key={commit.id}>{commit.message}</div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// Example 5: Disable Background Refetch for User-Controlled Updates
// ============================================================================

export function ManualRefreshOnlyExample() {
  const query = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const response = await fetch('/api/settings')
      return response.json()
    },
  })

  const { isStale, isRefreshing, lastUpdated, refresh } = useStaleDataIndicator({
    query,
    staleTime: 15 * 60 * 1000, // 15 minutes
    enableBackgroundRefetch: false, // Disable auto-refresh - user must click
  })

  return (
    <div className="space-y-4">
      <StaleDataIndicator
        isStale={isStale}
        onRefresh={refresh}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated || undefined}
        variant="banner"
        message="Settings may have changed. Click refresh to get the latest."
      />

      {query.data && (
        <Card>
          <CardContent>
            <p>Organization: {query.data.organizationName}</p>
            <p>Theme: {query.data.theme}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ============================================================================
// Integration Guide for Existing Pages
// ============================================================================

/**
 * INTEGRATION STEPS FOR EXISTING PAGES:
 * 
 * 1. Convert existing data fetching to React Query (if not already using it)
 * 2. Add the useStaleDataIndicator hook
 * 3. Add the StaleDataIndicator component to your UI
 * 4. Configure staleTime based on data volatility:
 *    - Highly dynamic data (metrics, activity): 1-2 minutes
 *    - Moderately dynamic data (profiles, commits): 5 minutes
 *    - Relatively static data (settings, teams): 10-15 minutes
 * 
 * EXAMPLE CONVERSION:
 * 
 * BEFORE (using useState and useEffect):
 * ```tsx
 * const [data, setData] = useState(null)
 * const [loading, setLoading] = useState(true)
 * 
 * useEffect(() => {
 *   fetchData().then(setData).finally(() => setLoading(false))
 * }, [])
 * ```
 * 
 * AFTER (with React Query and stale indicators):
 * ```tsx
 * const query = useQuery({
 *   queryKey: ['data'],
 *   queryFn: fetchData,
 *   staleTime: 5 * 60 * 1000,
 * })
 * 
 * const { isStale, isRefreshing, refresh } = useStaleDataIndicator({
 *   query,
 *   staleTime: 5 * 60 * 1000,
 * })
 * 
 * return (
 *   <>
 *     <StaleDataIndicator
 *       isStale={isStale}
 *       onRefresh={refresh}
 *       isRefreshing={isRefreshing}
 *       variant="banner"
 *     />
 *     {query.data && <YourContent data={query.data} />}
 *   </>
 * )
 * ```
 */
