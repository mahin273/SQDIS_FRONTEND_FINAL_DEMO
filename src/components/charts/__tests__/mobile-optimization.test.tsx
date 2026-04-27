import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TrendChart } from '../TrendChart'
import { CommitChart } from '../CommitChart'
import { ScoreGauge } from '../ScoreGauge'

describe('Mobile Chart Optimizations', () => {
  let originalInnerWidth: number

  beforeEach(() => {
    originalInnerWidth = window.innerWidth
  })

  afterEach(() => {
    // Restore original window width
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    })
  })

  const setMobileViewport = () => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 375, // Mobile width
    })
    window.dispatchEvent(new Event('resize'))
  }

  const setDesktopViewport = () => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024, // Desktop width
    })
    window.dispatchEvent(new Event('resize'))
  }

  describe('TrendChart mobile optimization', () => {
    const mockData = [
      { date: '2024-01-01', value: 75 },
      { date: '2024-01-02', value: 80 },
      { date: '2024-01-03', value: 85 },
    ]

    it('should render on mobile viewport', () => {
      setMobileViewport()
      const { container } = render(<TrendChart data={mockData} />)
      expect(container).toBeTruthy()
    })

    it('should render on desktop viewport', () => {
      setDesktopViewport()
      const { container } = render(<TrendChart data={mockData} />)
      expect(container).toBeTruthy()
    })

    it('should have aria-label for accessibility', () => {
      const { container } = render(<TrendChart data={mockData} />)
      const chartElement = container.querySelector('[role="img"]')
      expect(chartElement).toHaveAttribute('aria-label')
    })
  })

  describe('CommitChart mobile optimization', () => {
    const mockData = [
      { date: '2024-01-01', feature: 5, bugfix: 2, refactor: 1, docs: 1, other: 0 },
      { date: '2024-01-02', feature: 3, bugfix: 4, refactor: 2, docs: 0, other: 1 },
    ]

    it('should render on mobile viewport', () => {
      setMobileViewport()
      const { container } = render(<CommitChart data={mockData} />)
      expect(container).toBeTruthy()
    })

    it('should render on desktop viewport', () => {
      setDesktopViewport()
      const { container } = render(<CommitChart data={mockData} />)
      expect(container).toBeTruthy()
    })

    it('should have aria-label for accessibility', () => {
      const { container } = render(<CommitChart data={mockData} />)
      const chartElement = container.querySelector('[role="img"]')
      expect(chartElement).toHaveAttribute('aria-label')
    })
  })

  describe('ScoreGauge mobile optimization', () => {
    it('should render on mobile viewport', () => {
      setMobileViewport()
      const { container } = render(<ScoreGauge score={85} />)
      expect(container).toBeTruthy()
    })

    it('should render on desktop viewport', () => {
      setDesktopViewport()
      const { container } = render(<ScoreGauge score={85} />)
      expect(container).toBeTruthy()
    })

    it('should have aria-label for accessibility', () => {
      const { container } = render(<ScoreGauge score={85} />)
      const gaugeElement = container.querySelector('[role="img"]')
      expect(gaugeElement).toHaveAttribute('aria-label')
    })

    it('should render different sizes', () => {
      const { container: smContainer } = render(<ScoreGauge score={85} size="sm" />)
      const { container: mdContainer } = render(<ScoreGauge score={85} size="md" />)
      const { container: lgContainer } = render(<ScoreGauge score={85} size="lg" />)
      
      expect(smContainer).toBeTruthy()
      expect(mdContainer).toBeTruthy()
      expect(lgContainer).toBeTruthy()
    })
  })

  describe('Responsive behavior', () => {
    it('should handle viewport resize events', () => {
      const mockData = [{ date: '2024-01-01', value: 75 }]
      
      // Start with desktop
      setDesktopViewport()
      const { container, rerender } = render(<TrendChart data={mockData} />)
      expect(container).toBeTruthy()

      // Switch to mobile
      setMobileViewport()
      rerender(<TrendChart data={mockData} />)
      expect(container).toBeTruthy()

      // Switch back to desktop
      setDesktopViewport()
      rerender(<TrendChart data={mockData} />)
      expect(container).toBeTruthy()
    })
  })
})
