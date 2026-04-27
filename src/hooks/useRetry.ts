import { useState, useCallback } from 'react'
import { retryWithBackoff, type RetryOptions, createRetryState, updateRetryState, resetRetryState, type RetryState } from '@/utils/retry'

/**
 * Hook for managing retry logic with exponential backoff
 * Implements Requirements 7.3, 7.8
 */
export function useRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
) {
  const [retryState, setRetryState] = useState<RetryState>(() =>
    createRetryState(options.maxAttempts || 3)
  )
  const [isRetrying, setIsRetrying] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  /**
   * Execute function with automatic retry
   */
  const execute = useCallback(async (): Promise<T | undefined> => {
    setIsRetrying(true)
    setError(null)

    try {
      const result = await retryWithBackoff(fn, {
        ...options,
        onRetry: (attempt, err) => {
          setRetryState((prev) => updateRetryState(prev))
          if (options.onRetry) {
            options.onRetry(attempt, err)
          }
        },
      })
      setRetryState((prev) => resetRetryState(prev))
      return result
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
      throw error
    } finally {
      setIsRetrying(false)
    }
  }, [fn, options])

  /**
   * Manual retry - resets state and executes again
   */
  const retry = useCallback(async (): Promise<T | undefined> => {
    setRetryState((prev) => resetRetryState(prev))
    return execute()
  }, [execute])

  /**
   * Reset retry state without executing
   */
  const reset = useCallback(() => {
    setRetryState((prev) => resetRetryState(prev))
    setError(null)
    setIsRetrying(false)
  }, [])

  return {
    execute,
    retry,
    reset,
    isRetrying,
    error,
    retryState,
  }
}
