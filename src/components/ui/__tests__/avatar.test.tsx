import { render, screen, waitFor, act } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Avatar } from '../avatar'

describe('Avatar', () => {
  it('should render with initials when no src provided', () => {
    render(<Avatar alt="John Doe" />)
    
    expect(screen.getByText('JD')).toBeInTheDocument()
  })

  it('should render with fallback text', () => {
    render(<Avatar fallback="AB" />)
    
    expect(screen.getByText('AB')).toBeInTheDocument()
  })

  it('should render image when src is provided', () => {
    render(<Avatar src="/avatar.jpg" alt="John Doe" />)
    
    const img = screen.getByAltText('John Doe')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', '/avatar.jpg')
  })

  it('should have loading="lazy" attribute on image', () => {
    render(<Avatar src="/avatar.jpg" alt="John Doe" />)
    
    const img = screen.getByAltText('John Doe')
    expect(img).toHaveAttribute('loading', 'lazy')
  })

  it('should show initials on image error', async () => {
    const { rerender } = render(<Avatar src="/invalid.jpg" alt="John Doe" />)
    
    const img = screen.getByAltText('John Doe') as HTMLImageElement
    
    // Trigger error
    act(() => {
      img.dispatchEvent(new Event('error'))
    })

    // Re-render to see the updated state
    rerender(<Avatar src="/invalid.jpg" alt="John Doe" />)
    
    // Should show initials after error
    await waitFor(() => {
      expect(screen.getByText('JD')).toBeInTheDocument()
    })
  })

  it('should apply size classes correctly', () => {
    const { container: smContainer } = render(
      <Avatar src="/avatar.jpg" alt="Small" size="sm" />
    )
    expect(smContainer.firstChild).toHaveClass('h-8', 'w-8')

    const { container: mdContainer } = render(
      <Avatar src="/avatar.jpg" alt="Medium" size="md" />
    )
    expect(mdContainer.firstChild).toHaveClass('h-10', 'w-10')

    const { container: lgContainer } = render(
      <Avatar src="/avatar.jpg" alt="Large" size="lg" />
    )
    expect(lgContainer.firstChild).toHaveClass('h-12', 'w-12')

    const { container: xlContainer } = render(
      <Avatar src="/avatar.jpg" alt="Extra Large" size="xl" />
    )
    expect(xlContainer.firstChild).toHaveClass('h-16', 'w-16')
  })

  it('should apply custom className', () => {
    const { container } = render(
      <Avatar src="/avatar.jpg" alt="Test" className="custom-class" />
    )
    
    expect(container.firstChild).toHaveClass('custom-class')
  })

  it('should generate initials from alt text', () => {
    render(<Avatar alt="Alice Bob" />)
    expect(screen.getByText('AB')).toBeInTheDocument()

    render(<Avatar alt="Charlie" />)
    expect(screen.getByText('CH')).toBeInTheDocument()
  })

  it('should show question mark when no alt or fallback', () => {
    render(<Avatar />)
    expect(screen.getByText('?')).toBeInTheDocument()
  })
})
