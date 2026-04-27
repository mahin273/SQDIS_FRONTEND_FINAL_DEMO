import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import fc from 'fast-check'
import {
  calculateBackoffDelay,
  isRecoverableError,
  retryWithBackoff,
  RetryOptions,
} from './retry'

/**
 * **Feature: frontend-pages-completion, Property 43: Exponential Backoff Retry**
 * 
 * For any recoverable API error, automatic retries should occur with exponentially 
 * increasing delays between attempts.
 * 
 * **Validates: Requirements 7.8**
 * 
 * This property test verifies that:
 * 1. Retries occur with exponentially increasing delays
 * 2. Max attempts limit is respected
 * 3. Only recoverable errors (5xx) trigger retries
 * 4. Non-recoverable errors (4xx) do not trigger retries
 * 5. Delay calculation follows the formula: initialDelay * (backoffMultiplier ^ (attempt - 1))
 */

describe('Property 43: Exponential Backoff Retry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  // Arbitraries for property-based testing
  const retryOptionsArbitrary = fc.record({
    maxAttempts: fc.integer({ min: 1, max: 5 }),
    initialDelay: fc.integer({ min: 100, max: 2000 }),
    backoffMultiplier: fc.integer({ min: 2, max: 4 }),
  })

  const recoverableErrorArbitrary = fc
    .record({
      statusCode: fc.integer({ min: 500, max: 599 }),
      message: fc.string({ minLength: 5, maxLength: 50 }),
    })
    .map((err) => ({ statusCode: err.statusCode, message: err.message }))

  const nonRecoverableErrorArbitrary = fc
    .record({
      statusCode: fc.integer({ min: 400, max: 499 }),
      message: fc.string({ minLength: 5, maxLength: 50 }),
    })
    .map((err) => ({ statusCode: err.statusCode, message: err.message }))

  it('should calculate exponential backoff delays correctly for any configuration', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }), // attempt
        fc.integer({ min: 100, max: 5000 }), // initialDelay
        fc.integer({ min: 2, max: 5 }), // backoffMultiplier
        (attempt, initialDelay, backoffMultiplier) => {
          const delay = calculateBackoffDelay(attempt, initialDelay, backoffMultiplier)
          const expectedDelay = initialDelay * Math.pow(backoffMultiplier, attempt - 1)
          
          expect(delay).toBe(expectedDelay)
          expect(delay).toBeGreaterThanOrEqual(initialDelay)
          
          // Verify exponential growth: delay for attempt N+1 should be multiplier times delay for attempt N
          if (attempt > 1) {
            const previousDelay = calculateBackoffDelay(attempt - 1, initialDelay, backoffMultiplier)
            expect(delay).toBe(previousDelay * backoffMultiplier)
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should respect max attempts limit for any retry configuration', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryOptionsArbitrary,
        recoverableErrorArbitrary,
        async (options, error) => {
          const fn = vi.fn().mockRejectedValue(error)
          const onRetry = vi.fn()

          const promise = retryWithBackoff(fn, { ...options, onRetry })

          // Fast-forward through all retry delays
          for (let attempt = 1; attempt < options.maxAttempts; attempt++) {
            const delay = calculateBackoffDelay(
              attempt,
              options.initialDelay,
              options.backoffMultiplier
            )
            await vi.advanceTimersByTimeAsync(delay)
          }

          await expect(promise).rejects.toEqual(error)
          
          // Verify function was called exactly maxAttempts times
          expect(fn).toHaveBeenCalledTimes(options.maxAttempts)
          
          // Verify onRetry was called maxAttempts - 1 times (not called after last attempt)
          expect(onRetry).toHaveBeenCalledTimes(options.maxAttempts - 1)
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should only retry on recoverable errors (5xx) for any error configuration', async () => {
    await fc.assert(
      fc.asyncProperty(
        recoverableErrorArbitrary,
        retryOptionsArbitrary,
        async (error, options) => {
          // Verify error is classified as recoverable
          expect(isRecoverableError(error)).toBe(true)
          
          const fn = vi
            .fn()
            .mockRejectedValueOnce(error)
            .mockResolvedValue('success')

          const onRetry = vi.fn()
          const promise = retryWithBackoff(fn, { ...options, onRetry })

          // Fast-forward through first retry delay
          const delay = calculateBackoffDelay(1, options.initialDelay, options.backoffMultiplier)
          await vi.advanceTimersByTimeAsync(delay)

          const result = await promise

          // Verify retry occurred
          expect(result).toBe('success')
          expect(fn).toHaveBeenCalledTimes(2)
          expect(onRetry).toHaveBeenCalledTimes(1)
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should not retry on non-recoverable errors (4xx) for any error configuration', async () => {
    await fc.assert(
      fc.asyncProperty(
        nonRecoverableErrorArbitrary,
        retryOptionsArbitrary,
        async (error, options) => {
          // Verify error is classified as non-recoverable
          expect(isRecoverableError(error)).toBe(false)
          
          const fn = vi.fn().mockRejectedValue(error)
          const onRetry = vi.fn()

          await expect(
            retryWithBackoff(fn, { ...options, onRetry })
          ).rejects.toEqual(error)

          // Verify no retry occurred
          expect(fn).toHaveBeenCalledTimes(1)
          expect(onRetry).not.toHaveBeenCalled()
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should apply exponentially increasing delays between retry attempts', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryOptionsArbitrary,
        recoverableErrorArbitrary,
        async (options, error) => {
          // Ensure we have at least 3 attempts to test exponential growth
          const maxAttempts = Math.max(options.maxAttempts, 3)
          const fn = vi.fn().mockRejectedValue(error)
          const delays: number[] = []
          
          const onRetry = vi.fn((attempt: number) => {
            const delay = calculateBackoffDelay(
              attempt,
              options.initialDelay,
              options.backoffMultiplier
            )
            delays.push(delay)
          })

          const promise = retryWithBackoff(fn, { 
            ...options, 
            maxAttempts,
            onRetry 
          })

          // Fast-forward through all retry delays
          for (let attempt = 1; attempt < maxAttempts; attempt++) {
            const delay = calculateBackoffDelay(
              attempt,
              options.initialDelay,
              options.backoffMultiplier
            )
            await vi.advanceTimersByTimeAsync(delay)
          }

          await expect(promise).rejects.toEqual(error)

          // Verify delays increase exponentially
          for (let i = 1; i < delays.length; i++) {
            const expectedRatio = options.backoffMultiplier
            const actualRatio = delays[i] / delays[i - 1]
            expect(actualRatio).toBe(expectedRatio)
          }

          // Verify first delay matches initial delay
          if (delays.length > 0) {
            expect(delays[0]).toBe(options.initialDelay)
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should succeed immediately on first attempt without retries for any configuration', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryOptionsArbitrary,
        fc.string(),
        async (options, successValue) => {
          const fn = vi.fn().mockResolvedValue(successValue)
          const onRetry = vi.fn()

          const result = await retryWithBackoff(fn, { ...options, onRetry })

          expect(result).toBe(successValue)
          expect(fn).toHaveBeenCalledTimes(1)
          expect(onRetry).not.toHaveBeenCalled()
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should eventually succeed after retries for any number of initial failures', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryOptionsArbitrary,
        fc.integer({ min: 1, max: 4 }), // failureCount (less than max attempts)
        recoverableErrorArbitrary,
        fc.string(),
        async (options, failureCount, error, successValue) => {
          // Ensure failureCount is less than maxAttempts
          const actualFailureCount = Math.min(failureCount, options.maxAttempts - 1)
          
          const fn = vi.fn()
          
          // Mock failures followed by success
          for (let i = 0; i < actualFailureCount; i++) {
            fn.mockRejectedValueOnce(error)
          }
          fn.mockResolvedValue(successValue)

          const onRetry = vi.fn()
          const promise = retryWithBackoff(fn, { ...options, onRetry })

          // Fast-forward through all retry delays
          for (let attempt = 1; attempt <= actualFailureCount; attempt++) {
            const delay = calculateBackoffDelay(
              attempt,
              options.initialDelay,
              options.backoffMultiplier
            )
            await vi.advanceTimersByTimeAsync(delay)
          }

          const result = await promise

          expect(result).toBe(successValue)
          expect(fn).toHaveBeenCalledTimes(actualFailureCount + 1)
          expect(onRetry).toHaveBeenCalledTimes(actualFailureCount)
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should call onRetry callback with correct attempt number and error for any retry sequence', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryOptionsArbitrary,
        fc.array(recoverableErrorArbitrary, { minLength: 1, maxLength: 4 }),
        async (options, errors) => {
          // Limit errors to maxAttempts - 1 (last attempt succeeds)
          const actualErrors = errors.slice(0, Math.min(errors.length, options.maxAttempts - 1))
          
          const fn = vi.fn()
          actualErrors.forEach(error => fn.mockRejectedValueOnce(error))
          fn.mockResolvedValue('success')

          const onRetry = vi.fn()
          const promise = retryWithBackoff(fn, { ...options, onRetry })

          // Fast-forward through all retry delays
          for (let attempt = 1; attempt <= actualErrors.length; attempt++) {
            const delay = calculateBackoffDelay(
              attempt,
              options.initialDelay,
              options.backoffMultiplier
            )
            await vi.advanceTimersByTimeAsync(delay)
          }

          await promise

          // Verify onRetry was called with correct attempt numbers
          expect(onRetry).toHaveBeenCalledTimes(actualErrors.length)
          for (let i = 0; i < actualErrors.length; i++) {
            expect(onRetry).toHaveBeenNthCalledWith(i + 1, i + 1, expect.any(Error))
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should handle mixed recoverable and non-recoverable errors correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryOptionsArbitrary,
        fc.oneof(recoverableErrorArbitrary, nonRecoverableErrorArbitrary),
        async (options, error) => {
          const fn = vi.fn().mockRejectedValue(error)
          const onRetry = vi.fn()

          const promise = retryWithBackoff(fn, { ...options, onRetry })

          if (isRecoverableError(error)) {
            // For recoverable errors, fast-forward through retries
            for (let attempt = 1; attempt < options.maxAttempts; attempt++) {
              const delay = calculateBackoffDelay(
                attempt,
                options.initialDelay,
                options.backoffMultiplier
              )
              await vi.advanceTimersByTimeAsync(delay)
            }

            await expect(promise).rejects.toEqual(error)
            expect(fn).toHaveBeenCalledTimes(options.maxAttempts)
            expect(onRetry).toHaveBeenCalledTimes(options.maxAttempts - 1)
          } else {
            // For non-recoverable errors, no retries should occur
            await expect(promise).rejects.toEqual(error)
            expect(fn).toHaveBeenCalledTimes(1)
            expect(onRetry).not.toHaveBeenCalled()
          }
        }
      ),
      { numRuns: 20 }
    )
  })
})
