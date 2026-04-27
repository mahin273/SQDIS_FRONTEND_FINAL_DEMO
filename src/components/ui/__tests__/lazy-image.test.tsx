import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LazyImage } from '../lazy-image'

// Mock the useLazyLoad hook
vi.mock('@/hooks/useLazyLoad', () => ({
  useLazyLoad: vi.fn(() => ({
    ref: { current: null },
    isIntersecting: false,
  })),
}))

import { useLazyLoad } from '@/hooks/useLazyLoad'

describe('LazyImage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render placeholder when not intersecting', () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: false,
    })

    render(<LazyImage src="/test-image.jpg" alt="Test image" />)
    
    // Should not render the actual image
    expect(screen.queryByAltText('Test image')).not.toBeInTheDocument()
    
    // Should render default placeholder (animated div)
    const placeholder = document.querySelector('.animate-pulse')
    expect(placeholder).toBeInTheDocument()
  })

  it('should render custom placeholder when provided', () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: false,
    })

    render(
      <LazyImage
        src="/test-image.jpg"
        alt="Test image"
        placeholder={<div data-testid="custom-placeholder">Loading...</div>}
      />
    )
    
    expect(screen.getByTestId('custom-placeholder')).toBeInTheDocument()
  })

  it('should render image when intersecting', () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: true,
    })

    render(<LazyImage src="/test-image.jpg" alt="Test image" />)
    
    const img = screen.getByAltText('Test image')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', '/test-image.jpg')
  })

  it('should add loading="lazy" attribute by default', () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: true,
    })

    render(<LazyImage src="/test-image.jpg" alt="Test image" />)
    
    const img = screen.getByAltText('Test image')
    expect(img).toHaveAttribute('loading', 'lazy')
  })

  it('should not add loading="lazy" when useNativeLazy is false', () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: true,
    })

    render(
      <LazyImage
        src="/test-image.jpg"
        alt="Test image"
        useNativeLazy={false}
      />
    )
    
    const img = screen.getByAltText('Test image')
    expect(img).not.toHaveAttribute('loading')
  })

  it('should apply custom className', () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: true,
    })

    render(
      <LazyImage
        src="/test-image.jpg"
        alt="Test image"
        className="custom-class"
      />
    )
    
    const img = screen.getByAltText('Test image')
    expect(img).toHaveClass('custom-class')
  })

  it('should handle image load event', async () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: true,
    })

    render(<LazyImage src="/test-image.jpg" alt="Test image" />)
    
    const img = screen.getByAltText('Test image') as HTMLImageElement
    
    // Initially should have opacity-0
    expect(img).toHaveClass('opacity-0')
    
    // Trigger load event
    img.dispatchEvent(new Event('load'))
    
    await waitFor(() => {
      expect(img).toHaveClass('opacity-100')
    })
  })

  it('should handle image error', async () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: true,
    })

    render(<LazyImage src="/invalid-image.jpg" alt="Test image" />)
    
    const img = screen.getByAltText('Test image') as HTMLImageElement
    
    // Trigger error event
    img.dispatchEvent(new Event('error'))
    
    await waitFor(() => {
      expect(screen.getByText('Failed to load image')).toBeInTheDocument()
    })
  })

  it('should pass custom rootMargin to useLazyLoad', () => {
    render(
      <LazyImage
        src="/test-image.jpg"
        alt="Test image"
        rootMargin="100px"
      />
    )
    
    expect(useLazyLoad).toHaveBeenCalledWith({
      rootMargin: '100px',
      threshold: 0.01,
      unobserveOnLoad: true,
    })
  })

  it('should pass custom threshold to useLazyLoad', () => {
    render(
      <LazyImage
        src="/test-image.jpg"
        alt="Test image"
        threshold={0.5}
      />
    )
    
    expect(useLazyLoad).toHaveBeenCalledWith({
      rootMargin: '50px',
      threshold: 0.5,
      unobserveOnLoad: true,
    })
  })

  it('should forward additional props to img element', () => {
    vi.mocked(useLazyLoad).mockReturnValue({
      ref: { current: null },
      isIntersecting: true,
    })

    render(
      <LazyImage
        src="/test-image.jpg"
        alt="Test image"
        data-testid="test-img"
        title="Test title"
      />
    )
    
    const img = screen.getByTestId('test-img')
    expect(img).toHaveAttribute('title', 'Test title')
  })
})
