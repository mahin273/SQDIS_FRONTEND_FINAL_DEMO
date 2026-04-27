import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ConnectivityBanner } from './ConnectivityBanner'
import * as useNetworkStatusModule from '@/hooks/useNetworkStatus'

vi.mock('@/hooks/useNetworkStatus')

describe('ConnectivityBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should not display banner when online', () => {
    vi.mocked(useNetworkStatusModule.useNetworkStatus).mockReturnValue({
      isOnline: true,
    })

    const { container } = render(<ConnectivityBanner />)
    
    // Banner should not be in the document
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(container.textContent).toBe('')
  })

  it('should display banner when offline', () => {
    vi.mocked(useNetworkStatusModule.useNetworkStatus).mockReturnValue({
      isOnline: false,
    })

    render(<ConnectivityBanner />)
    
    // Banner should be visible
    const alert = screen.getByRole('alert')
    expect(alert).toBeInTheDocument()
    expect(alert).toHaveAttribute('aria-live', 'assertive')
    expect(alert).toHaveAttribute('aria-atomic', 'true')
  })

  it('should display offline message', () => {
    vi.mocked(useNetworkStatusModule.useNetworkStatus).mockReturnValue({
      isOnline: false,
    })

    render(<ConnectivityBanner />)
    
    expect(screen.getByText(/you are currently offline/i)).toBeInTheDocument()
    expect(screen.getByText(/some features may be unavailable/i)).toBeInTheDocument()
  })

  it('should display wifi off icon when offline', () => {
    vi.mocked(useNetworkStatusModule.useNetworkStatus).mockReturnValue({
      isOnline: false,
    })

    const { container } = render(<ConnectivityBanner />)
    
    // Check for SVG icon element
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveClass('lucide-wifi-off')
  })

  it('should have proper styling for warning banner', () => {
    vi.mocked(useNetworkStatusModule.useNetworkStatus).mockReturnValue({
      isOnline: false,
    })

    render(<ConnectivityBanner />)
    
    const alert = screen.getByRole('alert')
    const bannerDiv = alert.querySelector('div')
    
    expect(bannerDiv).toHaveClass('bg-amber-500')
  })

  it('should be accessible with proper ARIA attributes', () => {
    vi.mocked(useNetworkStatusModule.useNetworkStatus).mockReturnValue({
      isOnline: false,
    })

    render(<ConnectivityBanner />)
    
    const alert = screen.getByRole('alert')
    expect(alert).toHaveAttribute('aria-live', 'assertive')
    expect(alert).toHaveAttribute('aria-atomic', 'true')
  })
})
