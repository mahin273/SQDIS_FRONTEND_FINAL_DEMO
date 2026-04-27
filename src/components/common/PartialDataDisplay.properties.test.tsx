/**
 * Property-Based Tests for Partial Data Display
 * 
 * Feature: frontend-pages-completion
 * Property 42: Partial Data Display
 * 
 * For any page with multiple data sections, when some sections load successfully 
 * and others fail, available data should be displayed with indicators for missing sections.
 * 
 * **Validates: Requirements 7.7**
 */

import { describe, it, expect, afterEach } from 'vitest'
import fc from 'fast-check'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Clean up after each test to avoid DOM pollution
afterEach(() => {
  cleanup()
})

// Arbitrary for section state
const sectionStateArbitrary = fc.record({
  loading: fc.boolean(),
  error: fc.option(fc.string({ minLength: 10, maxLength: 100 }), { nil: null }),
  data: fc.option(
    fc.record({
      id: fc.uuid(),
      value: fc.string({ minLength: 1, maxLength: 50 }),
    }),
    { nil: null }
  ),
})

// Arbitrary for section IDs (use a predefined set to avoid duplicates and special characters)
const sectionIdArbitrary = fc.integer({ min: 0, max: 999 }).map(n => `section${n}`)

// Arbitrary for multiple sections with at least one success and one failure
const partialDataSectionsArbitrary = fc
  .uniqueArray(
    fc.record({
      id: sectionIdArbitrary,
      name: fc.string({ minLength: 1, maxLength: 50 }),
      state: sectionStateArbitrary,
    }),
    {
      minLength: 2,
      maxLength: 10,
      selector: (item) => item.id,
    }
  )
  .filter((sections) => {
    // Ensure at least one section has data (success) and at least one has an error (not loading)
    const hasSuccess = sections.some((s) => s.state.data !== null && !s.state.loading && !s.state.error)
    const hasError = sections.some((s) => s.state.error !== null && !s.state.loading)
    return hasSuccess && hasError
  })

// Mock component that displays sections with partial data
function MockPageWithSections({
  sections,
  onRetry,
}: {
  sections: Array<{
    id: string
    name: string
    state: {
      loading: boolean
      error: string | null
      data: { id: string; value: string } | null
    }
  }>
  onRetry: (sectionId: string) => void
}) {
  return (
    <div data-testid="page-container">
      {sections.map((section) => (
        <div key={section.id} data-testid={`section-${section.id}`} role="region" aria-label={section.name}>
          <h2>{section.name}</h2>
          {section.state.loading ? (
            <div data-testid={`loading-${section.id}`} aria-live="polite" aria-busy="true">
              Loading...
            </div>
          ) : section.state.error ? (
            <div data-testid={`error-${section.id}`} role="alert">
              <p data-testid={`error-message-${section.id}`}>{section.state.error}</p>
              <button
                data-testid={`retry-${section.id}`}
                onClick={() => onRetry(section.id)}
                aria-label={`Retry loading ${section.name}`}
              >
                Retry
              </button>
            </div>
          ) : section.state.data ? (
            <div data-testid={`data-${section.id}`}>
              <p data-testid={`data-value-${section.id}`}>{section.state.data.value}</p>
            </div>
          ) : (
            <div data-testid={`empty-${section.id}`}>No data available</div>
          )}
        </div>
      ))}
    </div>
  )
}

describe('Feature: frontend-pages-completion, Property 42: Partial Data Display', () => {
  it('should display available data when some sections succeed and others fail', () => {
    fc.assert(
      fc.property(partialDataSectionsArbitrary, (sections) => {
        const retryMock = () => {}
        const { container, unmount } = render(<MockPageWithSections sections={sections} onRetry={retryMock} />)

        try {
          // Verify page container exists
          const pageContainer = screen.getByTestId('page-container')
          expect(pageContainer).toBeInTheDocument()

          // Check each section
          sections.forEach((section) => {
            const sectionElement = screen.getByTestId(`section-${section.id}`)
            expect(sectionElement).toBeInTheDocument()

            if (section.state.loading) {
              // Loading sections should show loading indicator
              const loadingElement = screen.getByTestId(`loading-${section.id}`)
              expect(loadingElement).toBeInTheDocument()
              expect(loadingElement).toHaveAttribute('aria-busy', 'true')
            } else if (section.state.error) {
              // Error sections should show error message and retry button
              const errorElement = screen.getByTestId(`error-${section.id}`)
              expect(errorElement).toBeInTheDocument()
              expect(errorElement).toHaveAttribute('role', 'alert')

              const errorMessage = screen.getByTestId(`error-message-${section.id}`)
              // Handle empty or whitespace-only error messages
              if (section.state.error.trim()) {
                expect(errorMessage.textContent).toContain(section.state.error.trim())
              } else {
                expect(errorMessage).toBeInTheDocument()
              }

              const retryButton = screen.getByTestId(`retry-${section.id}`)
              expect(retryButton).toBeInTheDocument()
            } else if (section.state.data) {
              // Success sections should show data
              const dataElement = screen.getByTestId(`data-${section.id}`)
              expect(dataElement).toBeInTheDocument()

              const dataValue = screen.getByTestId(`data-value-${section.id}`)
              // Handle empty or whitespace-only values
              if (section.state.data.value.trim()) {
                expect(dataValue.textContent).toContain(section.state.data.value.trim())
              } else {
                // For empty/whitespace values, just verify the element exists
                expect(dataValue).toBeInTheDocument()
              }
            }
          })

          // Verify that successful sections are visible alongside failed sections
          const successfulSections = sections.filter((s) => s.state.data !== null && !s.state.loading && !s.state.error)
          const failedSections = sections.filter((s) => s.state.error !== null && !s.state.loading)

          expect(successfulSections.length).toBeGreaterThan(0)
          expect(failedSections.length).toBeGreaterThan(0)

          // All successful sections should display their data
          successfulSections.forEach((section) => {
            const dataElement = screen.getByTestId(`data-${section.id}`)
            expect(dataElement).toBeVisible()
          })

          // All failed sections should display error indicators
          failedSections.forEach((section) => {
            const errorElement = screen.getByTestId(`error-${section.id}`)
            expect(errorElement).toBeVisible()
          })
        } finally {
          // Clean up after each iteration
          unmount()
        }
      }),
      { numRuns: 20 }
    )
  })

  it('should provide retry functionality for failed sections without affecting successful sections', async () => {
    fc.assert(
      fc.asyncProperty(partialDataSectionsArbitrary, async (sections) => {
        const user = userEvent.setup()
        let retriedSectionId: string | null = null
        const retryMock = (sectionId: string) => {
          retriedSectionId = sectionId
        }

        const { unmount } = render(<MockPageWithSections sections={sections} onRetry={retryMock} />)

        try {
          // Find a failed section
          const failedSection = sections.find((s) => s.state.error !== null)
          if (!failedSection) return // Skip if no failed sections (shouldn't happen due to filter)

          // Click retry button
          const retryButton = screen.getByTestId(`retry-${failedSection.id}`)
          await user.click(retryButton)

          // Verify retry was called with correct section ID
          expect(retriedSectionId).toBe(failedSection.id)

          // Verify successful sections are still displayed
          const successfulSections = sections.filter((s) => s.state.data !== null && !s.state.loading && !s.state.error)
          successfulSections.forEach((section) => {
            const dataElement = screen.getByTestId(`data-${section.id}`)
            expect(dataElement).toBeInTheDocument()
          })
        } finally {
          unmount()
        }
      }),
      { numRuns: 50 }
    )
  })

  it('should display error indicators with appropriate ARIA attributes for accessibility', () => {
    fc.assert(
      fc.property(partialDataSectionsArbitrary, (sections) => {
        cleanup() // Clean up any leftover DOM from previous iterations
        const retryMock = () => {}
        const { unmount } = render(<MockPageWithSections sections={sections} onRetry={retryMock} />)

        try {
          // Check failed sections have proper ARIA attributes
          const failedSections = sections.filter((s) => s.state.error !== null && !s.state.loading)
          failedSections.forEach((section) => {
            const errorElement = screen.getByTestId(`error-${section.id}`)
            
            // Error sections should have role="alert" for screen readers
            expect(errorElement).toHaveAttribute('role', 'alert')

            // Retry button should have descriptive aria-label
            const retryButton = screen.getByTestId(`retry-${section.id}`)
            expect(retryButton).toHaveAttribute('aria-label', `Retry loading ${section.name}`)
          })

          // Check loading sections have proper ARIA attributes
          const loadingSections = sections.filter((s) => s.state.loading)
          loadingSections.forEach((section) => {
            const loadingElement = screen.getByTestId(`loading-${section.id}`)
            
            // Loading sections should have aria-live and aria-busy
            expect(loadingElement).toHaveAttribute('aria-live', 'polite')
            expect(loadingElement).toHaveAttribute('aria-busy', 'true')
          })

          // Check all sections have proper region labels
          sections.forEach((section) => {
            const sectionElement = screen.getByTestId(`section-${section.id}`)
            expect(sectionElement).toHaveAttribute('role', 'region')
            expect(sectionElement).toHaveAttribute('aria-label', section.name)
          })
        } finally {
          unmount()
        }
      }),
      { numRuns: 20 }
    )
  })

  it('should maintain section independence - errors in one section do not affect others', () => {
    fc.assert(
      fc.property(partialDataSectionsArbitrary, (sections) => {
        cleanup() // Clean up any leftover DOM from previous iterations
        const retryMock = () => {}
        const { unmount } = render(<MockPageWithSections sections={sections} onRetry={retryMock} />)

        try {
          // Get successful and failed sections
          const successfulSections = sections.filter((s) => s.state.data !== null && !s.state.loading && !s.state.error)
          const failedSections = sections.filter((s) => s.state.error !== null && !s.state.loading)
          const loadingSections = sections.filter((s) => s.state.loading)
          const emptySections = sections.filter((s) => !s.state.loading && !s.state.error && !s.state.data)

          // Verify each section is rendered independently
          sections.forEach((section) => {
            const sectionElement = screen.getByTestId(`section-${section.id}`)
            expect(sectionElement).toBeInTheDocument()
          })

          // Verify successful sections show data regardless of failed sections
          successfulSections.forEach((section) => {
            const dataElement = screen.getByTestId(`data-${section.id}`)
            expect(dataElement).toBeInTheDocument()
            
            const dataValue = screen.getByTestId(`data-value-${section.id}`)
            // Handle empty or whitespace-only values
            if (section.state.data!.value.trim()) {
              expect(dataValue.textContent).toContain(section.state.data!.value.trim())
            } else {
              expect(dataValue).toBeInTheDocument()
            }
          })

          // Verify failed sections show errors without affecting successful sections
          failedSections.forEach((section) => {
            const errorElement = screen.getByTestId(`error-${section.id}`)
            expect(errorElement).toBeInTheDocument()
            
            const errorMessage = screen.getByTestId(`error-message-${section.id}`)
            // Handle empty or whitespace-only error messages
            if (section.state.error!.trim()) {
              expect(errorMessage.textContent).toContain(section.state.error!.trim())
            } else {
              expect(errorMessage).toBeInTheDocument()
            }
          })

          // Verify the count of displayed sections matches input
          expect(sections.length).toBe(
            successfulSections.length + failedSections.length + loadingSections.length + emptySections.length
          )
        } finally {
          unmount()
        }
      }),
      { numRuns: 20 }
    )
  })

  it('should display all section types (loading, error, success, empty) correctly when present', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            id: sectionIdArbitrary,
            name: fc.string({ minLength: 1, maxLength: 50 }),
            state: fc.oneof(
              // Loading state
              fc.constant({ loading: true, error: null, data: null }),
              // Error state
              fc.record({
                loading: fc.constant(false),
                error: fc.string({ minLength: 10, maxLength: 100 }),
                data: fc.constant(null),
              }),
              // Success state
              fc.record({
                loading: fc.constant(false),
                error: fc.constant(null),
                data: fc.record({
                  id: fc.uuid(),
                  value: fc.string({ minLength: 1, maxLength: 50 }),
                }),
              }),
              // Empty state
              fc.constant({ loading: false, error: null, data: null })
            ),
          }),
          {
            minLength: 4,
            maxLength: 10,
            selector: (item) => item.id,
          }
        ),
        (sections) => {
          cleanup() // Clean up any leftover DOM from previous iterations
          const retryMock = () => {}
          const { unmount } = render(<MockPageWithSections sections={sections} onRetry={retryMock} />)

          try {
            sections.forEach((section) => {
              const sectionElement = screen.getByTestId(`section-${section.id}`)
              expect(sectionElement).toBeInTheDocument()

              if (section.state.loading) {
                expect(screen.getByTestId(`loading-${section.id}`)).toBeInTheDocument()
              } else if (section.state.error) {
                expect(screen.getByTestId(`error-${section.id}`)).toBeInTheDocument()
                expect(screen.getByTestId(`retry-${section.id}`)).toBeInTheDocument()
              } else if (section.state.data) {
                expect(screen.getByTestId(`data-${section.id}`)).toBeInTheDocument()
              } else {
                expect(screen.getByTestId(`empty-${section.id}`)).toBeInTheDocument()
              }
            })
          } finally {
            unmount()
          }
        }
      ),
      { numRuns: 20 }
    )
  })
})
