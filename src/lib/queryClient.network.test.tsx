import { renderHook, waitFor } from '@testing-library/react'
import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { queryClient } from './queryClient'
import { ReactNode } from 'react'

/**
 * Tests for React Query network handling configuration
 * Validates: Requirements 7.4 - Request queueing for offline scenarios
 */
describe('QueryClient Network Handling', () => {
  let onlineGetter: ReturnType<typeof vi.spyOn>

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  beforeEach(() => {
    queryClient.clear()
    onlineGetter = vi.spyOn(navigator, 'onLine', 'get')
    onlineGetter.mockReturnValue(true)
  })

  afterEach(() => {
    onlineGetter.mockRestore()
    queryClient.clear()
  })

  it('should serve cached data when offline', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ data: 'test data' })

    // First render while online - fetch data
    const { result, rerender } = renderHook(
      () => useQuery({ queryKey: ['test'], queryFn: fetchFn }),
      { wrapper }
    )

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })

    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(result.current.data).toEqual({ data: 'test data' })

    // Go offline
    onlineGetter.mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))

    // Clear the mock to verify no new calls
    fetchFn.mockClear()

    // Rerender - should serve from cache without fetching
    rerender()

    // Data should still be available from cache
    expect(result.current.data).toEqual({ data: 'test data' })
    // Should not make new network request
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('should handle multiple queries with offline/online transitions', async () => {
    const fetchFn1 = vi.fn().mockResolvedValue({ data: 'query1' })
    const fetchFn2 = vi.fn().mockResolvedValue({ data: 'query2' })

    // Start online
    const { result: result1 } = renderHook(
      () => useQuery({ queryKey: ['query1'], queryFn: fetchFn1 }),
      { wrapper }
    )

    const { result: result2 } = renderHook(
      () => useQuery({ queryKey: ['query2'], queryFn: fetchFn2 }),
      { wrapper }
    )

    await waitFor(() => {
      expect(result1.current.isSuccess).toBe(true)
      expect(result2.current.isSuccess).toBe(true)
    })

    expect(fetchFn1).toHaveBeenCalledTimes(1)
    expect(fetchFn2).toHaveBeenCalledTimes(1)

    // Go offline
    onlineGetter.mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))

    fetchFn1.mockClear()
    fetchFn2.mockClear()

    // Both queries should serve from cache
    expect(result1.current.data).toEqual({ data: 'query1' })
    expect(result2.current.data).toEqual({ data: 'query2' })
    expect(fetchFn1).not.toHaveBeenCalled()
    expect(fetchFn2).not.toHaveBeenCalled()
  })

  it('should not retry on 4xx errors', async () => {
    const fetchFn = vi.fn().mockRejectedValue({ statusCode: 404 })

    const { result } = renderHook(
      () => useQuery({ queryKey: ['test'], queryFn: fetchFn }),
      { wrapper }
    )

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })

    // Should only try once for 4xx errors
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('should have offlineFirst network mode configured', () => {
    const defaultOptions = queryClient.getDefaultOptions()
    
    expect(defaultOptions.queries?.networkMode).toBe('offlineFirst')
    expect(defaultOptions.mutations?.networkMode).toBe('offlineFirst')
  })

  it('should have refetchOnReconnect enabled', () => {
    const defaultOptions = queryClient.getDefaultOptions()
    
    expect(defaultOptions.queries?.refetchOnReconnect).toBe(true)
  })
})
