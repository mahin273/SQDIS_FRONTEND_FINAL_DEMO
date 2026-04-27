import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PeriodSelector, type TimePeriod } from '../period-selector'

describe('PeriodSelector', () => {
  it('renders all period options', () => {
    const onChange = vi.fn()
    render(<PeriodSelector value="month" onChange={onChange} />)

    expect(screen.getByRole('button', { name: 'Week' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Month' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quarter' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Year' })).toBeInTheDocument()
  })

  it('highlights the selected period', () => {
    const onChange = vi.fn()
    render(<PeriodSelector value="quarter" onChange={onChange} />)

    const quarterButton = screen.getByRole('button', { name: 'Quarter' })
    expect(quarterButton).toHaveAttribute('aria-pressed', 'true')
  })

  it('calls onChange when a period is clicked', () => {
    const onChange = vi.fn()
    render(<PeriodSelector value="month" onChange={onChange} />)

    const weekButton = screen.getByRole('button', { name: 'Week' })
    fireEvent.click(weekButton)

    expect(onChange).toHaveBeenCalledWith('week')
  })

  it('applies custom className', () => {
    const onChange = vi.fn()
    const { container } = render(
      <PeriodSelector value="month" onChange={onChange} className="custom-class" />
    )

    const group = container.querySelector('[role="group"]')
    expect(group).toHaveClass('custom-class')
  })

  it('has proper accessibility attributes', () => {
    const onChange = vi.fn()
    render(<PeriodSelector value="month" onChange={onChange} />)

    const group = screen.getByRole('group', { name: 'Time period selector' })
    expect(group).toBeInTheDocument()
  })

  it('updates selection when different period is clicked', () => {
    const onChange = vi.fn()
    const { rerender } = render(<PeriodSelector value="month" onChange={onChange} />)

    const yearButton = screen.getByRole('button', { name: 'Year' })
    fireEvent.click(yearButton)

    expect(onChange).toHaveBeenCalledWith('year')

    // Simulate parent component updating the value
    rerender(<PeriodSelector value="year" onChange={onChange} />)

    expect(yearButton).toHaveAttribute('aria-pressed', 'true')
  })
})
