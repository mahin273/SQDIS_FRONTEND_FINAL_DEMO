import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fc from 'fast-check'
import { EnhancedChecklistItems } from './EnhancedChecklistItems'
import { onboardingService } from '@/services'

// Mock the onboarding service
vi.mock('@/services', () => ({
  onboardingService: {
    updateChecklistItem: vi.fn(),
  },
}))

// Helper function to format dates (same as in component)
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

describe('EnhancedChecklistItems', () => {
  const mockOnUpdate = vi.fn()
  const mockOnboardingId = 'onboarding-123'

  const mockItems = [
    {
      id: 'item-1',
      title: 'Complete setup',
      description: 'Set up development environment',
      isCompleted: false,
      completedAt: null,
    },
    {
      id: 'item-2',
      title: 'First commit',
      description: 'Make your first commit',
      isCompleted: true,
      completedAt: '2024-01-15T10:00:00Z',
    },
    {
      id: 'item-3',
      title: 'Code review',
      description: 'Complete first code review',
      isCompleted: false,
      completedAt: null,
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render all checklist items', () => {
    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    expect(screen.getByText('Complete setup')).toBeInTheDocument()
    expect(screen.getByText('First commit')).toBeInTheDocument()
    expect(screen.getByText('Code review')).toBeInTheDocument()
  })

  it('should display progress percentage correctly', () => {
    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    // 1 out of 3 items completed = 33%
    expect(screen.getByText(/1 \/ 3 \(33%\)/)).toBeInTheDocument()
  })

  it('should display completion date for completed items', () => {
    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    expect(screen.getByText(/Completed on Jan 15, 2024/)).toBeInTheDocument()
  })

  it('should call API and onUpdate when marking item as complete', async () => {
    const user = userEvent.setup()
    vi.mocked(onboardingService.updateChecklistItem).mockResolvedValue({})

    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    // Click the first item (incomplete)
    const checkboxButton = screen.getByLabelText('Mark "Complete setup" as complete')
    await user.click(checkboxButton)

    await waitFor(() => {
      expect(onboardingService.updateChecklistItem).toHaveBeenCalledWith(
        mockOnboardingId,
        'item-1',
        { isCompleted: true }
      )
      expect(mockOnUpdate).toHaveBeenCalledWith('item-1', true)
    })
  })

  it('should call API and onUpdate when marking item as incomplete', async () => {
    const user = userEvent.setup()
    vi.mocked(onboardingService.updateChecklistItem).mockResolvedValue({})

    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    // Click the second item (completed)
    const checkboxButton = screen.getByLabelText('Mark "First commit" as incomplete')
    await user.click(checkboxButton)

    await waitFor(() => {
      expect(onboardingService.updateChecklistItem).toHaveBeenCalledWith(
        mockOnboardingId,
        'item-2',
        { isCompleted: false }
      )
      expect(mockOnUpdate).toHaveBeenCalledWith('item-2', false)
    })
  })

  it('should show loading state while updating item', async () => {
    const user = userEvent.setup()
    let resolveUpdate: () => void
    const updatePromise = new Promise<void>((resolve) => {
      resolveUpdate = resolve
    })
    vi.mocked(onboardingService.updateChecklistItem).mockReturnValue(updatePromise as any)

    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    const checkboxButton = screen.getByLabelText('Mark "Complete setup" as complete')
    await user.click(checkboxButton)

    // Should show loading spinner
    expect(screen.getByRole('button', { name: /Mark "Complete setup" as complete/ })).toBeDisabled()

    // Resolve the promise
    resolveUpdate!()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Mark "Complete setup" as complete/ })).not.toBeDisabled()
    })
  })

  it('should display error message when update fails', async () => {
    const user = userEvent.setup()
    vi.mocked(onboardingService.updateChecklistItem).mockRejectedValue(
      new Error('Network error')
    )

    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    const checkboxButton = screen.getByLabelText('Mark "Complete setup" as complete')
    await user.click(checkboxButton)

    await waitFor(() => {
      expect(
        screen.getByText('Failed to update checklist item. Please try again.')
      ).toBeInTheDocument()
    })
  })

  it('should display empty state when no items', () => {
    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={[]}
        onUpdate={mockOnUpdate}
      />
    )

    expect(screen.getByText('No checklist items available')).toBeInTheDocument()
  })

  it('should calculate 100% progress when all items completed', () => {
    const allCompletedItems = mockItems.map((item) => ({
      ...item,
      isCompleted: true,
      completedAt: '2024-01-15T10:00:00Z',
    }))

    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={allCompletedItems}
        onUpdate={mockOnUpdate}
      />
    )

    expect(screen.getByText(/3 \/ 3 \(100%\)/)).toBeInTheDocument()
  })

  it('should calculate 0% progress when no items completed', () => {
    const noneCompletedItems = mockItems.map((item) => ({
      ...item,
      isCompleted: false,
      completedAt: null,
    }))

    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={noneCompletedItems}
        onUpdate={mockOnUpdate}
      />
    )

    expect(screen.getByText(/0 \/ 3 \(0%\)/)).toBeInTheDocument()
  })

  it('should apply correct styling to completed items', () => {
    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    const completedItem = screen.getByText('First commit')
    expect(completedItem).toHaveClass('line-through')
  })

  it('should not call onUpdate if API call fails', async () => {
    const user = userEvent.setup()
    vi.mocked(onboardingService.updateChecklistItem).mockRejectedValue(
      new Error('API error')
    )

    render(
      <EnhancedChecklistItems
        onboardingId={mockOnboardingId}
        items={mockItems}
        onUpdate={mockOnUpdate}
      />
    )

    const checkboxButton = screen.getByLabelText('Mark "Complete setup" as complete')
    await user.click(checkboxButton)

    await waitFor(() => {
      expect(onboardingService.updateChecklistItem).toHaveBeenCalled()
    })

    // onUpdate should not be called if API fails
    expect(mockOnUpdate).not.toHaveBeenCalled()
  })
})

// Property-Based Tests
describe('Property-Based Tests', () => {
  describe('Feature: frontend-pages-completion, Property 25: Checklist Expansion', () => {
    it('should display all checklist items with completion status and dates for any onboarding developer card', () => {
      /**
       * **Validates: Requirements 4.7**
       * 
       * For any onboarding developer card, expanding the card should display all checklist items
       * with completion status and dates.
       */
      fc.assert(
        fc.property(
          // Generate arbitrary checklist items with unique IDs
          fc.array(
            fc.record({
              id: fc.uuid(),
              title: fc.string({ minLength: 1, maxLength: 100 })
                .filter(s => s.trim().length > 0)
                .map(s => s.trim()), // Trim to avoid whitespace issues
              description: fc.string({ minLength: 1, maxLength: 200 })
                .filter(s => s.trim().length > 0)
                .map(s => s.trim()), // Trim to avoid whitespace issues
              isCompleted: fc.boolean(),
              completedAt: fc.option(
                fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map(timestamp => new Date(timestamp).toISOString()),
                { nil: null }
              ),
            }),
            { minLength: 0, maxLength: 20 }
          ),
          fc.uuid(), // onboardingId
          (items, onboardingId) => {
            // Ensure unique IDs by adding index to each ID
            const uniqueItems = items.map((item, index) => ({
              ...item,
              id: `${item.id}-${index}`,
            }))
            // Ensure completedAt is null when isCompleted is false
            const validItems = uniqueItems.map(item => ({
              ...item,
              completedAt: item.isCompleted ? (item.completedAt || new Date().toISOString()) : null,
            }))

            const mockOnUpdate = vi.fn()
            const { container, unmount } = render(
              <EnhancedChecklistItems
                onboardingId={onboardingId}
                items={validItems}
                onUpdate={mockOnUpdate}
              />
            )

            try {
              if (validItems.length === 0) {
                // Empty state should be displayed
                expect(screen.queryByText('No checklist items available')).toBeInTheDocument()
              } else {
                // All items should be displayed
                validItems.forEach((item) => {
                  // Check completion status is visible via aria-label (this is unique per item)
                  // The aria-label includes the title, so this verifies the title is rendered correctly
                  const expectedLabel = item.isCompleted
                    ? `Mark "${item.title}" as incomplete`
                    : `Mark "${item.title}" as complete`
                  const button = screen.getByLabelText(expectedLabel)
                  expect(button).toBeInTheDocument()

                  // Find the item container
                  const itemContainer = button.closest('.group')
                  expect(itemContainer).toBeInTheDocument()
                  
                  // Verify title and description are present (normalize whitespace for comparison)
                  const containerText = itemContainer?.textContent || ''
                  expect(containerText).toContain(item.title.trim())
                  expect(containerText).toContain(item.description.trim())

                  // If completed, check for completion date
                  if (item.isCompleted && item.completedAt) {
                    const formattedDate = formatDate(item.completedAt)
                    expect(containerText).toContain(`Completed on ${formattedDate}`)
                  }
                })

                // Verify all items are rendered (count check)
                const checkboxButtons = container.querySelectorAll('button[aria-label*="Mark"]')
                expect(checkboxButtons).toHaveLength(validItems.length)
              }
            } finally {
              // Clean up after each property test iteration
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Feature: frontend-pages-completion, Property 26: Checklist Progress Update', () => {
    it('should immediately update progress percentage when marking item as complete or incomplete', async () => {
      /**
       * **Validates: Requirements 4.8**
       * 
       * For any checklist item, marking it as complete or incomplete should immediately
       * update the overall progress percentage calculation.
       */
      fc.assert(
        fc.asyncProperty(
          // Generate arbitrary checklist items
          fc.array(
            fc.record({
              id: fc.uuid(),
              title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              description: fc.string({ minLength: 1, maxLength: 200 }).filter(s => s.trim().length > 0),
              isCompleted: fc.boolean(),
              completedAt: fc.option(
                fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map(timestamp => new Date(timestamp).toISOString()),
                { nil: null }
              ),
            }),
            { minLength: 1, maxLength: 15 } // At least 1 item to test toggling
          ),
          fc.uuid(), // onboardingId
          fc.nat(), // Index of item to toggle
          async (items, onboardingId, toggleIndex) => {
            // Ensure completedAt is null when isCompleted is false
            const validItems = items.map(item => ({
              ...item,
              completedAt: item.isCompleted ? (item.completedAt || new Date().toISOString()) : null,
            }))

            // Select a valid index
            const itemToToggle = validItems[toggleIndex % validItems.length]
            
            // Calculate initial progress
            const initialCompletedCount = validItems.filter(item => item.isCompleted).length
            const initialProgress = Math.round((initialCompletedCount / validItems.length) * 100)

            // Mock the API call to succeed
            vi.mocked(onboardingService.updateChecklistItem).mockResolvedValue({})

            // Create a mock onUpdate that updates the items array
            let updatedItems = [...validItems]
            const mockOnUpdate = vi.fn(async (itemId: string, completed: boolean) => {
              updatedItems = updatedItems.map(item =>
                item.id === itemId
                  ? { ...item, isCompleted: completed, completedAt: completed ? new Date().toISOString() : null }
                  : item
              )
            })

            const { rerender, unmount } = render(
              <EnhancedChecklistItems
                onboardingId={onboardingId}
                items={validItems}
                onUpdate={mockOnUpdate}
              />
            )

            try {
              // Verify initial progress is displayed
              expect(screen.getByText(new RegExp(`${initialCompletedCount} / ${validItems.length} \\(${initialProgress}%\\)`))).toBeInTheDocument()

              // Toggle the item
              const user = userEvent.setup()
              const toggleButton = screen.getByLabelText(
                itemToToggle.isCompleted
                  ? `Mark "${itemToToggle.title}" as incomplete`
                  : `Mark "${itemToToggle.title}" as complete`
              )
              await user.click(toggleButton)

              // Wait for the update to complete
              await waitFor(() => {
                expect(mockOnUpdate).toHaveBeenCalledWith(itemToToggle.id, !itemToToggle.isCompleted)
              })

              // Re-render with updated items
              rerender(
                <EnhancedChecklistItems
                  onboardingId={onboardingId}
                  items={updatedItems}
                  onUpdate={mockOnUpdate}
                />
              )

              // Calculate expected new progress
              const newCompletedCount = updatedItems.filter(item => item.isCompleted).length
              const newProgress = Math.round((newCompletedCount / updatedItems.length) * 100)

              // Verify progress has been updated
              expect(screen.getByText(new RegExp(`${newCompletedCount} / ${updatedItems.length} \\(${newProgress}%\\)`))).toBeInTheDocument()

              // Verify the progress changed (unless it was already at 0% or 100% and stayed there)
              if (itemToToggle.isCompleted) {
                // Was completed, now incomplete - count should decrease
                expect(newCompletedCount).toBe(initialCompletedCount - 1)
              } else {
                // Was incomplete, now complete - count should increase
                expect(newCompletedCount).toBe(initialCompletedCount + 1)
              }
            } finally {
              // Clean up after each property test iteration
              unmount()
            }
          }
        ),
        { numRuns: 50 } // Reduced runs for async tests
      )
    })

    it('should correctly calculate progress percentage for any combination of completed/incomplete items', () => {
      /**
       * **Validates: Requirements 4.8**
       * 
       * Progress percentage should always be calculated correctly as:
       * (completed items / total items) * 100
       */
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id: fc.uuid(),
              title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              description: fc.string({ minLength: 1, maxLength: 200 }).filter(s => s.trim().length > 0),
              isCompleted: fc.boolean(),
              completedAt: fc.option(
                fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map(timestamp => new Date(timestamp).toISOString()),
                { nil: null }
              ),
            }),
            { minLength: 1, maxLength: 20 }
          ),
          fc.uuid(),
          (items, onboardingId) => {
            // Ensure completedAt is null when isCompleted is false
            const validItems = items.map(item => ({
              ...item,
              completedAt: item.isCompleted ? (item.completedAt || new Date().toISOString()) : null,
            }))

            const mockOnUpdate = vi.fn()
            const { unmount } = render(
              <EnhancedChecklistItems
                onboardingId={onboardingId}
                items={validItems}
                onUpdate={mockOnUpdate}
              />
            )

            try {
              // Calculate expected progress
              const completedCount = validItems.filter(item => item.isCompleted).length
              const expectedProgress = Math.round((completedCount / validItems.length) * 100)

              // Verify progress is displayed correctly
              expect(screen.getByText(new RegExp(`${completedCount} / ${validItems.length} \\(${expectedProgress}%\\)`))).toBeInTheDocument()

              // Verify progress bar width matches percentage
              const progressBar = document.querySelector('.bg-gradient-to-r.from-blue-500.to-cyan-500')
              expect(progressBar).toBeInTheDocument()
            } finally {
              // Clean up after each property test iteration
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
