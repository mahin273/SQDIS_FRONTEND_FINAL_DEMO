import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { StaleDataIndicator } from '../StaleDataIndicator'

describe('StaleDataIndicator', () => {
  describe('Visibility', () => {
    it('should not render when isStale is false', () => {
      const { container } = render(
        <StaleDataIndicator
          isStale={false}
          onRefresh={vi.fn()}
        />
      )
      
      expect(container.firstChild).toBeNull()
    })

    it('should render when isStale is true', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
        />
      )
      
      expect(screen.getByRole('status')).toBeInTheDocument()
    })
  })

  describe('Banner Variant', () => {
    it('should display default message in banner variant', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
        />
      )
      
      expect(screen.getByText('This data may be outdated')).toBeInTheDocument()
    })

    it('should display custom message when provided', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          message="Custom stale message"
        />
      )
      
      expect(screen.getByText('Custom stale message')).toBeInTheDocument()
    })

    it('should display last updated time when provided', () => {
      const lastUpdated = new Date(Date.now() - 5 * 60 * 1000) // 5 minutes ago
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          lastUpdated={lastUpdated}
        />
      )
      
      expect(screen.getByText(/Last updated 5 minutes ago/)).toBeInTheDocument()
    })

    it('should display refresh button in banner variant', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
        />
      )
      
      const refreshButton = screen.getByRole('button', { name: /refresh data/i })
      expect(refreshButton).toBeInTheDocument()
      expect(refreshButton).toHaveTextContent('Refresh')
    })

    it('should call onRefresh when refresh button is clicked', () => {
      const onRefresh = vi.fn()
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={onRefresh}
          variant="banner"
        />
      )
      
      const refreshButton = screen.getByRole('button', { name: /refresh data/i })
      fireEvent.click(refreshButton)
      
      expect(onRefresh).toHaveBeenCalledTimes(1)
    })

    it('should disable refresh button when isRefreshing is true', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          isRefreshing={true}
        />
      )
      
      const refreshButton = screen.getByRole('button', { name: /refresh data/i })
      expect(refreshButton).toBeDisabled()
      expect(refreshButton).toHaveTextContent('Refreshing...')
    })
  })

  describe('Inline Variant', () => {
    it('should render compact button in inline variant', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="inline"
        />
      )
      
      const refreshButton = screen.getByRole('button', { name: /refresh stale data/i })
      expect(refreshButton).toBeInTheDocument()
      expect(refreshButton).toHaveTextContent('Refresh')
    })

    it('should call onRefresh when inline button is clicked', () => {
      const onRefresh = vi.fn()
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={onRefresh}
          variant="inline"
        />
      )
      
      const refreshButton = screen.getByRole('button', { name: /refresh stale data/i })
      fireEvent.click(refreshButton)
      
      expect(onRefresh).toHaveBeenCalledTimes(1)
    })

    it('should show refreshing state in inline variant', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="inline"
          isRefreshing={true}
        />
      )
      
      const refreshButton = screen.getByRole('button', { name: /refresh stale data/i })
      expect(refreshButton).toBeDisabled()
      expect(refreshButton).toHaveTextContent('Refreshing...')
    })
  })

  describe('Time Formatting', () => {
    it('should format time as "just now" for very recent updates', () => {
      const lastUpdated = new Date(Date.now() - 30 * 1000) // 30 seconds ago
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          lastUpdated={lastUpdated}
        />
      )
      
      expect(screen.getByText(/Last updated just now/)).toBeInTheDocument()
    })

    it('should format time in minutes for recent updates', () => {
      const lastUpdated = new Date(Date.now() - 3 * 60 * 1000) // 3 minutes ago
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          lastUpdated={lastUpdated}
        />
      )
      
      expect(screen.getByText(/Last updated 3 minutes ago/)).toBeInTheDocument()
    })

    it('should format time in hours for older updates', () => {
      const lastUpdated = new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          lastUpdated={lastUpdated}
        />
      )
      
      expect(screen.getByText(/Last updated 2 hours ago/)).toBeInTheDocument()
    })

    it('should format time in days for very old updates', () => {
      const lastUpdated = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          lastUpdated={lastUpdated}
        />
      )
      
      expect(screen.getByText(/Last updated 3 days ago/)).toBeInTheDocument()
    })

    it('should handle string date format', () => {
      const lastUpdated = new Date(Date.now() - 5 * 60 * 1000).toISOString() // 5 minutes ago
      
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          lastUpdated={lastUpdated}
        />
      )
      
      expect(screen.getByText(/Last updated 5 minutes ago/)).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA attributes for banner variant', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
        />
      )
      
      const status = screen.getByRole('status')
      expect(status).toHaveAttribute('aria-live', 'polite')
    })

    it('should have accessible button labels', () => {
      render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
        />
      )
      
      const refreshButton = screen.getByRole('button', { name: /refresh data/i })
      expect(refreshButton).toHaveAccessibleName()
    })

    it('should hide decorative icons from screen readers', () => {
      const { container } = render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
        />
      )
      
      const icons = container.querySelectorAll('[aria-hidden="true"]')
      expect(icons.length).toBeGreaterThan(0)
    })
  })

  describe('Custom Styling', () => {
    it('should apply custom className', () => {
      const { container } = render(
        <StaleDataIndicator
          isStale={true}
          onRefresh={vi.fn()}
          variant="banner"
          className="custom-class"
        />
      )
      
      expect(container.firstChild).toHaveClass('custom-class')
    })
  })
})
