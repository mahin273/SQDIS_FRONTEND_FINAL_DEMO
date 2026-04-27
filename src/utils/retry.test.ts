import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  calculateBackoffDelay,
  isRecoverableError,
  retryWithBackoff,
  createRetryState,
  updateRetryState,
  resetRetryState,
} from './retry'

describe('retry utilities', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  describe('calculateBackoffDelay', () => {
    it('should calculate exponential backoff delay correctly', () => {
      expect(calculateBackoffDelay(1, 1000, 2)).toBe(1000) // 1000 * 2^0
      expect(calculateBackoffDelay(2, 1000, 2)).toBe(2000) // 1000 * 2^1
      expect(calculateBackoffDelay(3, 1000, 2)).toBe(4000) // 1000 * 2^2
      expect(calculateBackoffDelay(4, 1000, 2)).toBe(8000) // 1000 * 2^3
    })

    it('should handle different initial delays', () => {
      expect(calculateBackoffDelay(1, 500, 2)).toBe(500)
      expect(calculateBackoffDelay(2, 500, 2)).toBe(1000)
      expect(calculateBackoffDelay(3, 500, 2)).toBe(2000)
    })

    it('should handle different backoff multipliers', () => {
      expect(calculateBackoffDelay(1, 1000, 3)).toBe(1000) // 1000 * 3^0
      expect(calculateBackoffDelay(2, 1000, 3)).toBe(3000) // 1000 * 3^1
      expect(calculateBackoffDelay(3, 1000, 3)).toBe(9000) // 1000 * 3^2
    })
  })

  describe('isRecoverableError', () => {
    it('should return true for 5xx errors', () => {
      expect(isRecoverableError({ statusCode: 500 })).toBe(true)
      expect(isRecoverableError({ statusCode: 502 })).toBe(true)
      expect(isRecoverableError({ statusCode: 503 })).toBe(true)
      expect(isRecoverableError({ statusCode: 599 })).toBe(true)
    })

    it('should return false for 4xx errors', () => {
      expect(isRecoverableError({ statusCode: 400 })).toBe(false)
      expect(isRecoverableError({ statusCode: 401 })).toBe(false)
      expect(isRecoverableError({ statusCode: 404 })).toBe(false)
      expect(isRecoverableError({ statusCode: 499 })).toBe(false)
    })

    it('should return false for errors without statusCode', () => {
      expect(isRecoverableError(new Error('Network error'))).toBe(false)
      expect(isRecoverableError('string error')).toBe(false)
      expect(isRecoverableError(null)).toBe(false)
      expect(isRecoverableError(undefined)).toBe(false)
    })
  })

  describe('retryWithBackoff', () => {
    it('should succeed on first attempt', async () => {
      const fn = vi.fn().mockResolvedValue('success')

      const result = await retryWithBackoff(fn)

      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('should retry on recoverable errors', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce({ statusCode: 500, message: 'Server error' })
        .mockRejectedValueOnce({ statusCode: 503, message: 'Service unavailable' })
        .mockResolvedValue('success')

      const onRetry = vi.fn()

      const promise = retryWithBackoff(fn, {
        maxAttempts: 3,
        initialDelay: 100,
        backoffMultiplier: 2,
        onRetry,
      })

      // Fast-forward through delays
      await vi.advanceTimersByTimeAsync(100) // First retry delay
      await vi.advanceTimersByTimeAsync(200) // Second retry delay

      const result = await promise

      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(3)
      expect(onRetry).toHaveBeenCalledTimes(2)
    })

    it('should not retry on non-recoverable errors', async () => {
      const fn = vi.fn().mockRejectedValue({ statusCode: 404, message: 'Not found' })

      await expect(
        retryWithBackoff(fn, { maxAttempts: 3 })
      ).rejects.toEqual({ statusCode: 404, message: 'Not found' })

      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('should throw after max attempts', async () => {
      const fn = vi.fn().mockRejectedValue({ statusCode: 500, message: 'Server error' })

      const promise = retryWithBackoff(fn, {
        maxAttempts: 3,
        initialDelay: 100,
        backoffMultiplier: 2,
      })

      // Fast-forward through all retry delays
      await vi.advanceTimersByTimeAsync(100) // First retry
      await vi.advanceTimersByTimeAsync(200) // Second retry

      await expect(promise).rejects.toEqual({ statusCode: 500, message: 'Server error' })
      expect(fn).toHaveBeenCalledTimes(3)
    })

    it('should use default options', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce({ statusCode: 500 })
        .mockRejectedValueOnce({ statusCode: 500 })
        .mockResolvedValue('success')

      const promise = retryWithBackoff(fn)

      // Default: initialDelay=1000, backoffMultiplier=2
      await vi.advanceTimersByTimeAsync(1000) // First retry
      await vi.advanceTimersByTimeAsync(2000) // Second retry

      const result = await promise

      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(3)
    })

    it('should call onRetry callback with attempt number and error', async () => {
      const error1 = { statusCode: 500, message: 'Error 1' }
      const error2 = { statusCode: 503, message: 'Error 2' }
      const fn = vi
        .fn()
        .mockRejectedValueOnce(error1)
        .mockRejectedValueOnce(error2)
        .mockResolvedValue('success')

      const onRetry = vi.fn()

      const promise = retryWithBackoff(fn, {
        maxAttempts: 3,
        initialDelay: 100,
        onRetry,
      })

      await vi.advanceTimersByTimeAsync(100)
      await vi.advanceTimersByTimeAsync(200)

      await promise

      expect(onRetry).toHaveBeenCalledTimes(2)
      expect(onRetry).toHaveBeenNthCalledWith(1, 1, expect.any(Error))
      expect(onRetry).toHaveBeenNthCalledWith(2, 2, expect.any(Error))
    })
  })

  describe('retry state management', () => {
    it('should create initial retry state', () => {
      const state = createRetryState(3)

      expect(state).toEqual({
        attempt: 0,
        maxAttempts: 3,
        canRetry: true,
      })
    })

    it('should update retry state', () => {
      let state = createRetryState(3)

      state = updateRetryState(state)
      expect(state).toEqual({
        attempt: 1,
        maxAttempts: 3,
        canRetry: true,
      })

      state = updateRetryState(state)
      expect(state).toEqual({
        attempt: 2,
        maxAttempts: 3,
        canRetry: true,
      })

      state = updateRetryState(state)
      expect(state).toEqual({
        attempt: 3,
        maxAttempts: 3,
        canRetry: false,
      })
    })

    it('should reset retry state', () => {
      let state = createRetryState(3)
      state = updateRetryState(state)
      state = updateRetryState(state)

      expect(state.attempt).toBe(2)

      state = resetRetryState(state)

      expect(state).toEqual({
        attempt: 0,
        maxAttempts: 3,
        canRetry: true,
      })
    })
  })
})
