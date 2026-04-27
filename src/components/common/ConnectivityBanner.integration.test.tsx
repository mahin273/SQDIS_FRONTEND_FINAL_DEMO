import { render, screen, waitFor, act } from '@testing-library/react'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ConnectivityBanner } from './ConnectivityBanner'

/**
 * Integration tests for ConnectivityBanner
 * Tests the complete flow of network connectivity detection
 * Validates: Requirements 7.4
 */
describe('ConnectivityBanner Integration', () => {
  let onlineGetter: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    // Mock navigator.onLine
    onlineGetter = vi.spyOn(navigator, 'onLine', 'get')
    onlineGetter.mockReturnValue(true)
  })

  afterEach(() => {
    onlineGetter.mockRestore()
  })

  it('should show banner when network goes offline and hide when back online', async () => {
    const { container } = render(<ConnectivityBanner />)

    // Initially online - no banner
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    // Simulate going offline
    act(() => {
      window.dispatchEvent(new Event('offline'))
    })

    // Banner should appear
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText(/you are currently offline/i)).toBeInTheDocument()
    })

    // Simulate going back online
    act(() => {
      window.dispatchEvent(new Event('online'))
    })

    // Banner should disappear
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('should handle rapid online/offline transitions', async () => {
    render(<ConnectivityBanner />)

    // Initially online
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    // Go offline
    act(() => {
      window.dispatchEvent(new Event('offline'))
    })

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    // Go online
    act(() => {
      window.dispatchEvent(new Event('online'))
    })

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    // Go offline again
    act(() => {
      window.dispatchEvent(new Event('offline'))
    })

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    // Go online again
    act(() => {
      window.dispatchEvent(new Event('online'))
    })

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('should start with banner visible if initially offline', () => {
    onlineGetter.mockReturnValue(false)

    render(<ConnectivityBanner />)

    // Banner should be visible immediately
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/you are currently offline/i)).toBeInTheDocument()
  })

  it('should maintain accessibility during transitions', async () => {
    render(<ConnectivityBanner />)

    // Go offline
    act(() => {
      window.dispatchEvent(new Event('offline'))
    })

    await waitFor(() => {
      const alert = screen.getByRole('alert')
      expect(alert).toHaveAttribute('aria-live', 'assertive')
      expect(alert).toHaveAttribute('aria-atomic', 'true')
    })
  })
})
