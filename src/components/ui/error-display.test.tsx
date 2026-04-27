import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorDisplay, InlineErrorDisplay } from './error-display'

describe('ErrorDisplay', () => {
  it('should render error message', () => {
    render(<ErrorDisplay error="Test error message" />)

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    expect(screen.getByText(/An error occurred while loading data/)).toBeInTheDocument()
    expect(screen.getByText('Test error message')).toBeInTheDocument()
  })

  it('should render custom title and description', () => {
    render(
      <ErrorDisplay
        error="Test error"
        title="Custom Title"
        description="Custom description"
      />
    )

    expect(screen.getByText('Custom Title')).toBeInTheDocument()
    expect(screen.getByText('Custom description')).toBeInTheDocument()
  })

  it('should render retry button when onRetry is provided', () => {
    const onRetry = vi.fn()
    render(<ErrorDisplay error="Test error" onRetry={onRetry} />)

    const retryButton = screen.getByRole('button', { name: /retry/i })
    expect(retryButton).toBeInTheDocument()
  })

  it('should call onRetry when retry button is clicked', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<ErrorDisplay error="Test error" onRetry={onRetry} />)

    const retryButton = screen.getByRole('button', { name: /retry/i })
    await user.click(retryButton)

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('should show retry count when retryCount > 0', () => {
    const onRetry = vi.fn()
    render(<ErrorDisplay error="Test error" onRetry={onRetry} retryCount={2} maxRetries={3} />)

    expect(screen.getByText('Retry attempt 2 of 3')).toBeInTheDocument()
  })

  it('should not show retry button when max retries reached', () => {
    const onRetry = vi.fn()
    render(<ErrorDisplay error="Test error" onRetry={onRetry} retryCount={3} maxRetries={3} />)

    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument()
    expect(screen.getByText('Max retry attempts reached')).toBeInTheDocument()
  })

  it('should not show retry button when onRetry is not provided', () => {
    render(<ErrorDisplay error="Test error" />)

    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument()
  })

  it('should hide error details when showErrorDetails is false', () => {
    render(<ErrorDisplay error="Test error message" showErrorDetails={false} />)

    expect(screen.queryByText('Test error message')).not.toBeInTheDocument()
  })

  it('should render Error object message', () => {
    const error = new Error('Error object message')
    render(<ErrorDisplay error={error} />)

    expect(screen.getByText('Error object message')).toBeInTheDocument()
  })
})

describe('InlineErrorDisplay', () => {
  it('should render inline error message', () => {
    render(<InlineErrorDisplay error="Inline error message" />)

    expect(screen.getByText('Inline error message')).toBeInTheDocument()
  })

  it('should render retry button when onRetry is provided', () => {
    const onRetry = vi.fn()
    render(<InlineErrorDisplay error="Test error" onRetry={onRetry} />)

    const retryButton = screen.getByRole('button', { name: /retry/i })
    expect(retryButton).toBeInTheDocument()
  })

  it('should call onRetry when retry button is clicked', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<InlineErrorDisplay error="Test error" onRetry={onRetry} />)

    const retryButton = screen.getByRole('button', { name: /retry/i })
    await user.click(retryButton)

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('should show retry count when retryCount > 0', () => {
    const onRetry = vi.fn()
    render(<InlineErrorDisplay error="Test error" onRetry={onRetry} retryCount={1} maxRetries={3} />)

    expect(screen.getByText('Retry attempt 1 of 3')).toBeInTheDocument()
  })

  it('should not show retry button when max retries reached', () => {
    const onRetry = vi.fn()
    render(<InlineErrorDisplay error="Test error" onRetry={onRetry} retryCount={3} maxRetries={3} />)

    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument()
  })

  it('should render Error object message', () => {
    const error = new Error('Inline error object')
    render(<InlineErrorDisplay error={error} />)

    expect(screen.getByText('Inline error object')).toBeInTheDocument()
  })
})
