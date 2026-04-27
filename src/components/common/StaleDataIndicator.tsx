import { RefreshCw, Clock } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

interface StaleDataIndicatorProps {
  /**
   * Whether the data is currently stale
   */
  isStale: boolean
  
  /**
   * Callback function to refresh the data
   */
  onRefresh: () => void
  
  /**
   * Whether a refresh operation is currently in progress
   */
  isRefreshing?: boolean
  
  /**
   * Optional timestamp of when the data was last updated
   */
  lastUpdated?: Date | string
  
  /**
   * Display variant - 'banner' shows a full-width banner, 'inline' shows a compact button
   */
  variant?: 'banner' | 'inline'
  
  /**
   * Optional custom message to display
   */
  message?: string
  
  /**
   * Optional className for styling
   */
  className?: string
}

/**
 * StaleDataIndicator Component
 * 
 * Displays an indicator when data is stale and provides a refresh button.
 * Supports two variants:
 * - 'banner': Full-width banner with message and refresh button
 * - 'inline': Compact refresh button with icon
 * 
 * **Validates: Requirements 7.5**
 */
export function StaleDataIndicator({
  isStale,
  onRefresh,
  isRefreshing = false,
  lastUpdated,
  variant = 'banner',
  message,
  className,
}: StaleDataIndicatorProps) {
  if (!isStale) return null

  const formatLastUpdated = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    
    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
    
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    
    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  }

  if (variant === 'inline') {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={onRefresh}
        disabled={isRefreshing}
        className={cn(
          'flex items-center gap-2 text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300',
          className
        )}
        aria-label="Refresh stale data"
      >
        <RefreshCw 
          className={cn(
            'h-4 w-4',
            isRefreshing && 'animate-spin'
          )} 
          aria-hidden="true"
        />
        <span className="text-sm">
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </span>
      </Button>
    )
  }

  // Banner variant
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800 dark:bg-amber-900/20',
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" aria-hidden="true" />
        <div className="flex-1">
          <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
            {message || 'This data may be outdated'}
          </p>
          {lastUpdated && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Last updated {formatLastUpdated(lastUpdated)}
            </p>
          )}
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="flex-shrink-0 border-amber-300 bg-white hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950 dark:hover:bg-amber-900"
        aria-label="Refresh data"
      >
        <RefreshCw 
          className={cn(
            'mr-2 h-4 w-4',
            isRefreshing && 'animate-spin'
          )} 
          aria-hidden="true"
        />
        {isRefreshing ? 'Refreshing...' : 'Refresh'}
      </Button>
    </div>
  )
}
