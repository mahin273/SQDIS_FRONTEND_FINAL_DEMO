/**
 * Retry utility with exponential backoff
 * Implements Requirements 7.3, 7.8
 */

export interface RetryOptions {
  maxAttempts?: number
  initialDelay?: number
  backoffMultiplier?: number
  onRetry?: (attempt: number, error: Error) => void
}

export interface RetryState {
  attempt: number
  maxAttempts: number
  canRetry: boolean
}

const DEFAULT_OPTIONS: Required<Omit<RetryOptions, 'onRetry'>> = {
  maxAttempts: 3,
  initialDelay: 1000,
  backoffMultiplier: 2,
}

/**
 * Calculate delay for exponential backoff
 */
export function calculateBackoffDelay(
  attempt: number,
  initialDelay: number,
  backoffMultiplier: number
): number {
  return initialDelay * Math.pow(backoffMultiplier, attempt - 1)
}

/**
 * Check if an error is recoverable (5xx errors)
 */
export function isRecoverableError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'statusCode' in error) {
    const statusCode = (error as { statusCode: number }).statusCode
    return statusCode >= 500 && statusCode < 600
  }
  return false
}

/**
 * Retry a function with exponential backoff
 * @param fn Function to retry
 * @param options Retry configuration
 * @returns Promise that resolves with the function result or rejects after max attempts
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { maxAttempts, initialDelay, backoffMultiplier, onRetry } = {
    ...DEFAULT_OPTIONS,
    ...options,
  }

  let lastError: Error

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))

      // Don't retry if we've reached max attempts
      if (attempt >= maxAttempts) {
        // Throw original error, not wrapped Error
        throw error
      }

      // Don't retry if error is not recoverable
      if (!isRecoverableError(error)) {
        throw error
      }

      // Call onRetry callback if provided
      if (onRetry) {
        onRetry(attempt, lastError)
      }

      // Calculate delay and wait before next attempt
      const delay = calculateBackoffDelay(attempt, initialDelay, backoffMultiplier)
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  throw lastError!
}

/**
 * Create a retry state tracker
 */
export function createRetryState(maxAttempts: number = 3): RetryState {
  return {
    attempt: 0,
    maxAttempts,
    canRetry: true,
  }
}

/**
 * Update retry state after an attempt
 */
export function updateRetryState(state: RetryState): RetryState {
  const nextAttempt = state.attempt + 1
  return {
    ...state,
    attempt: nextAttempt,
    canRetry: nextAttempt < state.maxAttempts,
  }
}

/**
 * Reset retry state
 */
export function resetRetryState(state: RetryState): RetryState {
  return {
    ...state,
    attempt: 0,
    canRetry: true,
  }
}
