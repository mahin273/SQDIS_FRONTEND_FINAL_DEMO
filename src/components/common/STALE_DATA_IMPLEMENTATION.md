# Stale Data Indicators Implementation

**Task:** 14.5 Add stale data indicators  
**Validates:** Requirements 7.5  
**Property:** 41 - Stale Data Refresh

## Overview

This implementation provides a comprehensive solution for displaying stale data indicators and refresh functionality across the application. The solution includes reusable components, hooks, and integration patterns that work seamlessly with React Query.

## Components Implemented

### 1. StaleDataIndicator Component
**Location:** `frontend/src/components/common/StaleDataIndicator.tsx`

A flexible component that displays when data is stale and provides a refresh button.

**Features:**
- Two display variants: `banner` (full-width) and `inline` (compact button)
- Shows last updated timestamp with human-readable formatting
- Displays refreshing state with loading animation
- Fully accessible with ARIA attributes
- Customizable messages

**Props:**
- `isStale`: Whether the data is currently stale
- `onRefresh`: Callback function to refresh the data
- `isRefreshing`: Whether a refresh operation is in progress
- `lastUpdated`: Optional timestamp of when data was last updated
- `variant`: Display variant ('banner' or 'inline')
- `message`: Optional custom message
- `className`: Optional custom styling

### 2. useStaleDataIndicator Hook
**Location:** `frontend/src/hooks/useStaleDataIndicator.ts`

A custom React hook that manages stale data state with React Query.

**Features:**
- Monitors React Query result for staleness
- Configurable stale time threshold
- Optional automatic background refetch
- Tracks last updated timestamp
- Provides manual refresh function

**Options:**
- `query`: The React Query result object
- `staleTime`: Time in ms after which data is considered stale (default: 5 minutes)
- `enableBackgroundRefetch`: Whether to auto-refresh in background (default: true)
- `refetchInterval`: Interval in ms for background refetch (default: 30 seconds)

**Returns:**
- `isStale`: Whether the data is currently stale
- `isRefreshing`: Whether a refresh operation is in progress
- `lastUpdated`: Timestamp of when data was last fetched
- `refresh`: Function to manually refresh the data

### 3. StaleDataWrapper Component
**Location:** `frontend/src/components/common/StaleDataWrapper.tsx`

A convenience wrapper component that automatically manages stale data indicators.

**Features:**
- Wraps content and automatically displays stale indicator
- Combines useStaleDataIndicator hook with StaleDataIndicator component
- Simplifies integration for common use cases

## Integration Patterns

### Pattern 1: Manual Integration
For maximum control over the stale indicator placement and behavior:

```tsx
import { useQuery } from '@tanstack/react-query'
import { StaleDataIndicator } from '@/components/common'
import { useStaleDataIndicator } from '@/hooks/useStaleDataIndicator'

function MyPage() {
  const query = useQuery({
    queryKey: ['data'],
    queryFn: fetchData,
  })

  const { isStale, isRefreshing, lastUpdated, refresh } = useStaleDataIndicator({
    query,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  return (
    <div>
      <StaleDataIndicator
        isStale={isStale}
        onRefresh={refresh}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated || undefined}
        variant="banner"
      />
      {/* Your content */}
    </div>
  )
}
```

### Pattern 2: Automatic Integration
For quick integration with minimal code:

```tsx
import { useQuery } from '@tanstack/react-query'
import { StaleDataWrapper } from '@/components/common'

function MyPage() {
  const query = useQuery({
    queryKey: ['data'],
    queryFn: fetchData,
  })

  return (
    <StaleDataWrapper query={query} staleTime={5 * 60 * 1000}>
      {/* Your content */}
    </StaleDataWrapper>
  )
}
```

### Pattern 3: Inline Variant
For compact spaces like card headers:

```tsx
<Card>
  <CardHeader className="flex flex-row items-center justify-between">
    <CardTitle>Metrics</CardTitle>
    <StaleDataIndicator
      isStale={isStale}
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      variant="inline"
    />
  </CardHeader>
  <CardContent>{/* content */}</CardContent>
</Card>
```

### Pattern 4: Multiple Sections
For pages with multiple data sources:

```tsx
function MyPage() {
  const profileQuery = useQuery({ queryKey: ['profile'], queryFn: fetchProfile })
  const metricsQuery = useQuery({ queryKey: ['metrics'], queryFn: fetchMetrics })

  const profileStale = useStaleDataIndicator({ query: profileQuery, staleTime: 10 * 60 * 1000 })
  const metricsStale = useStaleDataIndicator({ query: metricsQuery, staleTime: 2 * 60 * 1000 })

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <StaleDataIndicator {...profileStale} variant="inline" />
        </CardHeader>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Metrics</CardTitle>
          <StaleDataIndicator {...metricsStale} variant="inline" />
        </CardHeader>
      </Card>
    </div>
  )
}
```

## Configuration Guidelines

### Stale Time Recommendations

Choose stale time based on data volatility:

- **Highly dynamic data** (metrics, activity, real-time stats): 1-2 minutes
- **Moderately dynamic data** (profiles, commits, reviews): 5 minutes
- **Relatively static data** (settings, teams, configuration): 10-15 minutes

### Background Refetch

Enable background refetch for:
- Dashboard metrics
- Activity feeds
- Real-time monitoring data

Disable background refetch for:
- User settings
- Configuration pages
- Data that should only update on user action

## Testing

### Unit Tests
**Location:** `frontend/src/components/common/__tests__/StaleDataIndicator.test.tsx`

Comprehensive unit tests covering:
- Visibility based on stale state
- Banner and inline variants
- Refresh button functionality
- Time formatting
- Accessibility features
- Custom styling

**Test Coverage:** 20 tests, all passing

### Integration Tests
**Location:** `frontend/src/pages/__tests__/StaleDataIndicator.integration.test.tsx`

Integration tests covering:
- Initial state (not stale)
- Stale state after timeout
- Refresh functionality
- React Query integration

**Test Coverage:** 2 tests, all passing

## Accessibility

The implementation follows WCAG 2.1 AA guidelines:

- **ARIA Attributes:** Proper `role="status"` and `aria-live="polite"` for status updates
- **Accessible Labels:** All buttons have descriptive `aria-label` attributes
- **Screen Reader Support:** Decorative icons hidden with `aria-hidden="true"`
- **Keyboard Navigation:** All interactive elements are keyboard accessible
- **Focus Management:** Visible focus indicators on all buttons

## Performance Considerations

- **Debounced Checks:** Staleness is checked every 10 seconds to minimize re-renders
- **Conditional Rendering:** Indicator only renders when data is stale
- **Optimized Intervals:** Background refetch uses configurable intervals
- **React Query Integration:** Leverages React Query's built-in caching and optimization

## Browser Support

- Chrome/Edge: Last 2 versions
- Firefox: Last 2 versions
- Safari: Last 2 versions
- Mobile Safari: iOS 14+
- Chrome Mobile: Android 10+

## Future Enhancements

Potential improvements for future iterations:

1. **Toast Notifications:** Show toast when background refetch completes
2. **Retry Logic:** Automatic retry with exponential backoff on refresh failure
3. **Offline Detection:** Integrate with network status to disable refresh when offline
4. **Analytics:** Track refresh button clicks and stale data occurrences
5. **Custom Animations:** Add more sophisticated animations for state transitions

## Migration Guide

### Converting Existing Pages

**Before (using useState and useEffect):**
```tsx
const [data, setData] = useState(null)
const [loading, setLoading] = useState(true)

useEffect(() => {
  fetchData().then(setData).finally(() => setLoading(false))
}, [])
```

**After (with React Query and stale indicators):**
```tsx
const query = useQuery({
  queryKey: ['data'],
  queryFn: fetchData,
  staleTime: 5 * 60 * 1000,
})

const { isStale, isRefreshing, refresh } = useStaleDataIndicator({
  query,
  staleTime: 5 * 60 * 1000,
})

return (
  <>
    <StaleDataIndicator
      isStale={isStale}
      onRefresh={refresh}
      isRefreshing={isRefreshing}
      variant="banner"
    />
    {query.data && <YourContent data={query.data} />}
  </>
)
```

## Examples

See `StaleDataIndicator.example.tsx` for comprehensive examples including:
- Manual integration
- Automatic integration
- Inline variant usage
- Multiple sections
- Manual refresh only (no background refetch)

## Support

For questions or issues:
1. Check the examples in `StaleDataIndicator.example.tsx`
2. Review the integration tests for usage patterns
3. Consult the component prop documentation in the source files
