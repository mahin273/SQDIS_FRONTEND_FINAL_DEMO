import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useRetry } from './useRetry'

describe('useRetry', () => {
  it('should execute function successfully', async () => {
    const fn = vi.fn().mockResolvedValue('success')
    const { result } = renderHook(() => useRetry(fn))

    expect(result.current.isRetrying).toBe(false)
    expect(result.current.error).toBe(null)

    let value: string | undefined
    await act(async () => {
      value = await result.current.execute()
    })

    expect(value).toBe('success')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(result.current.isRetrying).toBe(false)
  })

  it('should retry on recoverable errors', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce({ statusCode: 500, message: 'Server error' })
      .mockRejectedValueOnce({ statusCode: 503, message: 'Service unavailable' })
      .mockResolvedValue('success')

    const { result } = renderHook(() =>
      useRetry(fn, {
        maxAttempts: 3,
        initialDelay: 10,
        backoffMultiplier: 2,
      })
    )

    let value: string | undefined
    await act(async () => {
      value = await result.current.execute()
    })

    expect(value).toBe('success')
    expect(fn).toHaveBeenCalledTimes(3)
    expect(result.current.isRetrying).toBe(false)
  })

  it('should update retry state during retries', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce({ statusCode: 500 })
      .mockRejectedValueOnce({ statusCode: 500 })
      .mockResolvedValue('success')

    const { result } = renderHook(() =>
      useRetry(fn, {
        maxAttempts: 3,
        initialDelay: 10,
      })
    )

    expect(result.current.retryState.attempt).toBe(0)

    await act(async () => {
      await result.current.execute()
    })

    // After success, state should be reset
    expect(result.current.retryState.attempt).toBe(0)
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('should set error state on failure', async () => {
    const fn = vi.fn().mockRejectedValue({ statusCode: 500, message: 'Server error' })

    const { result } = renderHook(() =>
      useRetry(fn, {
        maxAttempts: 2,
        initialDelay: 10,
      })
    )

    await act(async () => {
      try {
        await result.current.execute()
      } catch (err) {
        // Expected to throw
      }
    })

    expect(result.current.error).toBeTruthy()
    expect(result.current.isRetrying).toBe(false)
  })

  it('should reset state on manual retry', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce({ statusCode: 500 })
      .mockResolvedValue('success')

    const { result } = renderHook(() =>
      useRetry(fn, {
        maxAttempts: 1,
        initialDelay: 10,
      })
    )

    // First execution fails
    await act(async () => {
      try {
        await result.current.execute()
      } catch (err) {
        // Expected to throw
      }
    })

    expect(result.current.error).toBeTruthy()

    // Manual retry should reset state
    let value: string | undefined
    await act(async () => {
      value = await result.current.retry()
    })

    expect(value).toBe('success')
    expect(result.current.error).toBe(null)
    expect(result.current.retryState.attempt).toBe(0)
  })

  it('should call onRetry callback', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce({ statusCode: 500 })
      .mockResolvedValue('success')

    const onRetry = vi.fn()

    const { result } = renderHook(() =>
      useRetry(fn, {
        maxAttempts: 2,
        initialDelay: 10,
        onRetry,
      })
    )

    await act(async () => {
      await result.current.execute()
    })

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onRetry).toHaveBeenCalledWith(1, expect.any(Error))
  })

  it('should reset error and state with reset function', async () => {
    const fn = vi.fn().mockRejectedValue({ statusCode: 500 })

    const { result } = renderHook(() =>
      useRetry(fn, {
        maxAttempts: 1,
        initialDelay: 10,
      })
    )

    await act(async () => {
      try {
        await result.current.execute()
      } catch (err) {
        // Expected to throw
      }
    })

    expect(result.current.error).toBeTruthy()

    act(() => {
      result.current.reset()
    })

    expect(result.current.error).toBe(null)
    expect(result.current.retryState.attempt).toBe(0)
    expect(result.current.isRetrying).toBe(false)
  })
})
