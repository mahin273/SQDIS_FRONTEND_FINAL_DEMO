import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import fc from 'fast-check'
import { Input } from '../input'
import { Textarea } from '../textarea'

// Ensure cleanup after each test iteration
afterEach(() => {
  cleanup()
})

/**
 * Property-Based Tests for Form Validation Feedback
 * Feature: frontend-pages-completion
 * 
 * These tests verify that form fields with validation rules display clear error messages
 * with specific validation feedback, proper aria-invalid attributes, aria-describedby
 * associations, and appropriate ARIA roles.
 */

// Arbitraries for generating test data
// Filter out whitespace-only strings to avoid testing library normalization issues
const errorMessageArbitrary = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0)
const successMessageArbitrary = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0)
const inputValueArbitrary = fc.string({ maxLength: 100 })
const placeholderArbitrary = fc
  .string({ minLength: 1, maxLength: 50 })
  .filter((s) => s.trim().length > 0)
const textareaValueArbitrary = fc.string({ maxLength: 500 })

describe('Property 33: Form Validation Feedback', () => {
  describe('Input validation feedback', () => {
    it('should display error message with aria-invalid and aria-describedby for any error', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * For any form field with validation rules, invalid input should display clear
       * error messages with specific validation feedback, aria-invalid="true", and
       * aria-describedby pointing to the error message.
       */
      fc.assert(
        fc.property(
          errorMessageArbitrary,
          placeholderArbitrary,
          inputValueArbitrary,
          (errorMessage, placeholder, value) => {
            const { unmount } = render(
              <Input
                error={errorMessage}
                placeholder={placeholder}
                defaultValue={value}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')

              // Verify aria-invalid is set to true
              expect(input).toHaveAttribute('aria-invalid', 'true')

              // Verify aria-describedby points to error message
              const describedBy = input.getAttribute('aria-describedby')
              expect(describedBy).toBeTruthy()

              // Get error element by ID (avoids whitespace normalization issues)
              const errorElement = document.getElementById(describedBy!)
              expect(errorElement).toBeTruthy()
              expect(errorElement).toBeInTheDocument()

              // Verify error message content
              expect(errorElement!.textContent).toBe(errorMessage)

              // Verify error has role="alert" for screen readers
              expect(errorElement).toHaveAttribute('role', 'alert')

              // Verify error styling is applied
              const inputClasses = input.className
              expect(inputClasses).toContain('border-destructive')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display success feedback with aria-describedby for any success state', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * For any form field with successful validation, success feedback should be
       * displayed with aria-invalid="false" and aria-describedby pointing to the
       * success message.
       */
      fc.assert(
        fc.property(
          successMessageArbitrary,
          placeholderArbitrary,
          inputValueArbitrary,
          (successMessage, placeholder, value) => {
            const { unmount } = render(
              <Input
                success={true}
                successMessage={successMessage}
                placeholder={placeholder}
                defaultValue={value}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')

              // Verify aria-invalid is set to false
              expect(input).toHaveAttribute('aria-invalid', 'false')

              // Verify aria-describedby points to success message
              const describedBy = input.getAttribute('aria-describedby')
              expect(describedBy).toBeTruthy()

              // Get success element by ID (avoids whitespace normalization issues)
              const successElement = document.getElementById(describedBy!)
              expect(successElement).toBeTruthy()
              expect(successElement).toBeInTheDocument()

              // Verify success message content
              expect(successElement!.textContent).toBe(successMessage)

              // Verify success has role="status" for screen readers
              expect(successElement).toHaveAttribute('role', 'status')

              // Verify success styling is applied
              const inputClasses = input.className
              expect(inputClasses).toContain('border-green-500')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not have aria-describedby when no validation feedback is present', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * For any form field without validation feedback, aria-describedby should not
       * be present, and aria-invalid should be false.
       */
      fc.assert(
        fc.property(
          placeholderArbitrary,
          inputValueArbitrary,
          (placeholder, value) => {
            const { unmount } = render(
              <Input
                placeholder={placeholder}
                defaultValue={value}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')

              // Verify aria-invalid is false
              expect(input).toHaveAttribute('aria-invalid', 'false')

              // Verify aria-describedby is not present
              expect(input).not.toHaveAttribute('aria-describedby')

              // Verify no error or success styling
              const inputClasses = input.className
              expect(inputClasses).not.toContain('border-destructive')
              expect(inputClasses).not.toContain('border-green-500')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should prioritize error feedback over success feedback', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * When both error and success states are present, error feedback should take
       * precedence with aria-invalid="true" and aria-describedby pointing to error.
       */
      fc.assert(
        fc.property(
          errorMessageArbitrary,
          successMessageArbitrary,
          placeholderArbitrary,
          (errorMessage, successMessage, placeholder) => {
            const { unmount } = render(
              <Input
                error={errorMessage}
                success={true}
                successMessage={successMessage}
                placeholder={placeholder}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')

              // Verify aria-invalid is true (error takes precedence)
              expect(input).toHaveAttribute('aria-invalid', 'true')

              // Verify aria-describedby points to error
              const describedBy = input.getAttribute('aria-describedby')
              expect(describedBy).toBeTruthy()
              expect(describedBy).toContain('error')

              // Get error element by ID
              const errorElement = document.getElementById(describedBy!)
              expect(errorElement).toBeTruthy()
              expect(errorElement!.textContent).toBe(errorMessage)

              // Verify success message is NOT displayed (no element with success ID)
              const successId = describedBy!.replace('-error', '-success')
              const successElement = document.getElementById(successId)
              expect(successElement).toBeNull()

              // Verify error styling is applied
              const inputClasses = input.className
              expect(inputClasses).toContain('border-destructive')
              expect(inputClasses).not.toContain('border-green-500')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should maintain unique IDs for aria-describedby across multiple inputs', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * Multiple form fields with validation feedback should have unique IDs for
       * their error/success messages to ensure proper aria-describedby associations.
       */
      fc.assert(
        fc.property(
          fc.array(errorMessageArbitrary, { minLength: 2, maxLength: 5 }),
          (errorMessages) => {
            const { unmount } = render(
              <div>
                {errorMessages.map((error, index) => (
                  <Input
                    key={index}
                    error={error}
                    data-testid={`test-input-${index}`}
                  />
                ))}
              </div>
            )

            try {
              const describedByIds = new Set<string>()

              errorMessages.forEach((_, index) => {
                const input = screen.getByTestId(`test-input-${index}`)
                const describedBy = input.getAttribute('aria-describedby')

                expect(describedBy).toBeTruthy()

                // Verify each ID is unique
                expect(describedByIds.has(describedBy!)).toBe(false)
                describedByIds.add(describedBy!)

                // Verify the error element exists with this ID
                const errorElement = document.getElementById(describedBy!)
                expect(errorElement).toBeTruthy()
                expect(errorElement).toHaveAttribute('role', 'alert')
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

  describe('Textarea validation feedback', () => {
    it('should display error message with aria-invalid and aria-describedby for any error', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * Textarea elements should display validation feedback with proper ARIA attributes
       * just like input elements.
       */
      fc.assert(
        fc.property(
          errorMessageArbitrary,
          placeholderArbitrary,
          textareaValueArbitrary,
          (errorMessage, placeholder, value) => {
            const { unmount } = render(
              <Textarea
                error={errorMessage}
                placeholder={placeholder}
                defaultValue={value}
                data-testid="test-textarea"
              />
            )

            try {
              const textarea = screen.getByTestId('test-textarea')

              // Verify aria-invalid is set to true
              expect(textarea).toHaveAttribute('aria-invalid', 'true')

              // Verify aria-describedby points to error message
              const describedBy = textarea.getAttribute('aria-describedby')
              expect(describedBy).toBeTruthy()

              // Get error element by ID
              const errorElement = document.getElementById(describedBy!)
              expect(errorElement).toBeTruthy()
              expect(errorElement).toBeInTheDocument()

              // Verify error message content
              expect(errorElement!.textContent).toBe(errorMessage)

              // Verify error has role="alert"
              expect(errorElement).toHaveAttribute('role', 'alert')

              // Verify error styling is applied
              const textareaClasses = textarea.className
              expect(textareaClasses).toContain('border-destructive')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display success feedback with aria-describedby for any success state', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * Textarea elements should display success feedback with proper ARIA attributes.
       */
      fc.assert(
        fc.property(
          successMessageArbitrary,
          placeholderArbitrary,
          textareaValueArbitrary,
          (successMessage, placeholder, value) => {
            const { unmount } = render(
              <Textarea
                success={true}
                successMessage={successMessage}
                placeholder={placeholder}
                defaultValue={value}
                data-testid="test-textarea"
              />
            )

            try {
              const textarea = screen.getByTestId('test-textarea')

              // Verify aria-invalid is set to false
              expect(textarea).toHaveAttribute('aria-invalid', 'false')

              // Verify aria-describedby points to success message
              const describedBy = textarea.getAttribute('aria-describedby')
              expect(describedBy).toBeTruthy()

              // Get success element by ID
              const successElement = document.getElementById(describedBy!)
              expect(successElement).toBeTruthy()
              expect(successElement).toBeInTheDocument()

              // Verify success message content
              expect(successElement!.textContent).toBe(successMessage)

              // Verify success has role="status"
              expect(successElement).toHaveAttribute('role', 'status')

              // Verify success styling is applied
              const textareaClasses = textarea.className
              expect(textareaClasses).toContain('border-green-500')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not have aria-describedby when no validation feedback is present', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * Textarea without validation feedback should not have aria-describedby.
       */
      fc.assert(
        fc.property(
          placeholderArbitrary,
          textareaValueArbitrary,
          (placeholder, value) => {
            const { unmount } = render(
              <Textarea
                placeholder={placeholder}
                defaultValue={value}
                data-testid="test-textarea"
              />
            )

            try {
              const textarea = screen.getByTestId('test-textarea')

              // Verify aria-invalid is false
              expect(textarea).toHaveAttribute('aria-invalid', 'false')

              // Verify aria-describedby is not present
              expect(textarea).not.toHaveAttribute('aria-describedby')

              // Verify no error or success styling
              const textareaClasses = textarea.className
              expect(textareaClasses).not.toContain('border-destructive')
              expect(textareaClasses).not.toContain('border-green-500')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Validation feedback accessibility', () => {
    it('should use role="alert" for error messages to announce to screen readers', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * Error messages should use role="alert" to be announced immediately by
       * screen readers when they appear.
       */
      fc.assert(
        fc.property(
          errorMessageArbitrary,
          (errorMessage) => {
            const { unmount } = render(
              <Input error={errorMessage} data-testid="test-input" />
            )

            try {
              const input = screen.getByTestId('test-input')
              const describedBy = input.getAttribute('aria-describedby')
              expect(describedBy).toBeTruthy()

              // Get error element by ID
              const errorElement = document.getElementById(describedBy!)
              expect(errorElement).toBeTruthy()

              // Verify role="alert" is present
              expect(errorElement).toHaveAttribute('role', 'alert')

              // Verify error message content
              expect(errorElement!.textContent).toBe(errorMessage)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should use role="status" for success messages to announce to screen readers', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * Success messages should use role="status" to be announced politely by
       * screen readers without interrupting the user.
       */
      fc.assert(
        fc.property(
          successMessageArbitrary,
          (successMessage) => {
            const { unmount } = render(
              <Input
                success={true}
                successMessage={successMessage}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')
              const describedBy = input.getAttribute('aria-describedby')
              expect(describedBy).toBeTruthy()

              // Get success element by ID
              const successElement = document.getElementById(describedBy!)
              expect(successElement).toBeTruthy()

              // Verify role="status" is present
              expect(successElement).toHaveAttribute('role', 'status')

              // Verify success message content
              expect(successElement!.textContent).toBe(successMessage)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should maintain proper ID associations between inputs and feedback messages', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * The aria-describedby attribute should always point to an existing element
       * with the correct ID, ensuring screen readers can find and announce the
       * validation feedback.
       */
      fc.assert(
        fc.property(
          fc.oneof(
            fc.record({ type: fc.constant('error'), message: errorMessageArbitrary }),
            fc.record({ type: fc.constant('success'), message: successMessageArbitrary })
          ),
          (feedback) => {
            const props =
              feedback.type === 'error'
                ? { error: feedback.message }
                : { success: true, successMessage: feedback.message }

            const { unmount } = render(
              <Input {...props} data-testid="test-input" />
            )

            try {
              const input = screen.getByTestId('test-input')
              const describedBy = input.getAttribute('aria-describedby')

              // Verify aria-describedby is present
              expect(describedBy).toBeTruthy()

              // Verify the referenced element exists
              const feedbackElement = document.getElementById(describedBy!)
              expect(feedbackElement).toBeTruthy()
              expect(feedbackElement).toBeInTheDocument()

              // Verify the feedback message content matches
              expect(feedbackElement!.textContent).toBe(feedback.message)

              // Verify the correct role is used
              const expectedRole = feedback.type === 'error' ? 'alert' : 'status'
              expect(feedbackElement).toHaveAttribute('role', expectedRole)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Visual feedback consistency', () => {
    it('should apply consistent error styling across all form fields', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * All form fields with errors should have consistent visual styling to
       * indicate the error state.
       */
      fc.assert(
        fc.property(
          errorMessageArbitrary,
          (errorMessage) => {
            const { unmount: unmountInput } = render(
              <Input error={errorMessage} data-testid="test-input" />
            )
            const { unmount: unmountTextarea } = render(
              <Textarea error={errorMessage} data-testid="test-textarea" />
            )

            try {
              const input = screen.getByTestId('test-input')
              const textarea = screen.getByTestId('test-textarea')

              // Both should have error border styling
              expect(input.className).toContain('border-destructive')
              expect(textarea.className).toContain('border-destructive')

              // Both should have aria-invalid="true"
              expect(input).toHaveAttribute('aria-invalid', 'true')
              expect(textarea).toHaveAttribute('aria-invalid', 'true')

              // Both should have error messages with role="alert"
              const inputDescribedBy = input.getAttribute('aria-describedby')
              const textareaDescribedBy = textarea.getAttribute('aria-describedby')
              
              const inputError = document.getElementById(inputDescribedBy!)
              const textareaError = document.getElementById(textareaDescribedBy!)
              
              expect(inputError).toBeTruthy()
              expect(textareaError).toBeTruthy()
              expect(inputError).toHaveAttribute('role', 'alert')
              expect(textareaError).toHaveAttribute('role', 'alert')
              expect(inputError!.textContent).toBe(errorMessage)
              expect(textareaError!.textContent).toBe(errorMessage)
            } finally {
              unmountInput()
              unmountTextarea()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should apply consistent success styling across all form fields', () => {
      /**
       * Feature: frontend-pages-completion, Property 33: Form Validation Feedback
       * Validates: Requirements 5.9
       * 
       * All form fields with success state should have consistent visual styling.
       */
      fc.assert(
        fc.property(
          successMessageArbitrary,
          (successMessage) => {
            const { unmount: unmountInput } = render(
              <Input
                success={true}
                successMessage={successMessage}
                data-testid="test-input"
              />
            )
            const { unmount: unmountTextarea } = render(
              <Textarea
                success={true}
                successMessage={successMessage}
                data-testid="test-textarea"
              />
            )

            try {
              const input = screen.getByTestId('test-input')
              const textarea = screen.getByTestId('test-textarea')

              // Both should have success border styling
              expect(input.className).toContain('border-green-500')
              expect(textarea.className).toContain('border-green-500')

              // Both should have aria-invalid="false"
              expect(input).toHaveAttribute('aria-invalid', 'false')
              expect(textarea).toHaveAttribute('aria-invalid', 'false')

              // Both should have success messages with role="status"
              const inputDescribedBy = input.getAttribute('aria-describedby')
              const textareaDescribedBy = textarea.getAttribute('aria-describedby')
              
              const inputSuccess = document.getElementById(inputDescribedBy!)
              const textareaSuccess = document.getElementById(textareaDescribedBy!)
              
              expect(inputSuccess).toBeTruthy()
              expect(textareaSuccess).toBeTruthy()
              expect(inputSuccess).toHaveAttribute('role', 'status')
              expect(textareaSuccess).toHaveAttribute('role', 'status')
              expect(inputSuccess!.textContent).toBe(successMessage)
              expect(textareaSuccess!.textContent).toBe(successMessage)
            } finally {
              unmountInput()
              unmountTextarea()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
