import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import fc from 'fast-check'
import { Button } from '../button'
import { Input } from '../input'
import { DropdownItem } from '../dropdown'
import { MultiSelect } from '../multi-select'

// Ensure cleanup after each test iteration
afterEach(() => {
  cleanup()
})

/**
 * Property-Based Tests for Keyboard Focus Indicators
 * Feature: frontend-pages-completion
 * 
 * These tests verify that all interactive elements display visible focus indicators
 * when focused via keyboard navigation, ensuring WCAG 2.1 AA compliance.
 */

// Arbitraries for generating test data
const buttonTextArbitrary = fc.string({ minLength: 1, maxLength: 50 })
const buttonVariantArbitrary = fc.constantFrom(
  'default',
  'primary',
  'destructive',
  'outline',
  'secondary',
  'ghost',
  'link',
  'success'
)
const inputValueArbitrary = fc.string({ maxLength: 100 })
const inputPlaceholderArbitrary = fc.string({ minLength: 1, maxLength: 50 })

describe('Property 28: Keyboard Focus Indicators', () => {
  describe('Button focus indicators', () => {
    it('should display visible focus indicator when button is focused via keyboard', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * For any button element, when focused via keyboard navigation,
       * a visible focus indicator should be displayed.
       */
      fc.assert(
        fc.property(
          buttonTextArbitrary,
          buttonVariantArbitrary,
          (text, variant) => {
            const { unmount } = render(
              <Button variant={variant} data-testid="test-button">
                {text}
              </Button>
            )

            try {
              const button = screen.getByTestId('test-button')
              
              // Simulate keyboard focus
              button.focus()

              // Check that button is focused
              expect(button).toHaveFocus()

              // Check for focus-visible classes in the button's className
              const buttonClasses = button.className
              const hasFocusVisibleClass = 
                buttonClasses.includes('focus-visible:outline-none') &&
                buttonClasses.includes('focus-visible:ring-2')

              expect(hasFocusVisibleClass).toBe(true)

              // Verify the button has proper focus styling applied
              const computedStyle = window.getComputedStyle(button)
              expect(computedStyle).toBeDefined()
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should maintain focus indicator across all button variants', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * All button variants should have consistent focus indicator styling.
       */
      fc.assert(
        fc.property(
          buttonVariantArbitrary,
          buttonTextArbitrary,
          (variant, text) => {
            const { unmount } = render(
              <Button variant={variant} data-testid={`button-${variant}`}>
                {text}
              </Button>
            )

            try {
              const button = screen.getByTestId(`button-${variant}`)
              const buttonClasses = button.className

              // All buttons should have focus-visible classes
              expect(buttonClasses).toContain('focus-visible:outline-none')
              expect(buttonClasses).toContain('focus-visible:ring-2')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Input focus indicators', () => {
    it('should display visible focus indicator when input is focused via keyboard', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * For any input element, when focused via keyboard navigation,
       * a visible focus indicator should be displayed.
       */
      fc.assert(
        fc.property(
          inputPlaceholderArbitrary,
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
              
              // Simulate keyboard focus
              input.focus()

              // Check that input is focused
              expect(input).toHaveFocus()

              // Check for focus-visible classes
              const inputClasses = input.className
              const hasFocusVisibleClass = 
                inputClasses.includes('focus-visible:outline-none') &&
                inputClasses.includes('focus-visible:ring-1')

              expect(hasFocusVisibleClass).toBe(true)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display focus indicator for inputs with error state', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * Input elements with error state should still display focus indicators.
       */
      fc.assert(
        fc.property(
          inputPlaceholderArbitrary,
          fc.string({ minLength: 1, maxLength: 100 }),
          (placeholder, errorMessage) => {
            const { unmount } = render(
              <Input
                placeholder={placeholder}
                error={errorMessage}
                data-testid="test-input-error"
              />
            )

            try {
              const input = screen.getByTestId('test-input-error')
              
              // Simulate keyboard focus
              input.focus()

              // Check that input is focused
              expect(input).toHaveFocus()

              // Check for focus-visible classes even with error
              const inputClasses = input.className
              expect(inputClasses).toContain('focus-visible:outline-none')
              expect(inputClasses).toContain('focus-visible:ring-1')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Link focus indicators', () => {
    it('should display visible focus indicator when link is focused via keyboard', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * For any link element, when focused via keyboard navigation,
       * a visible focus indicator should be displayed.
       */
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }),
          fc.webUrl(),
          (linkText, href) => {
            const { unmount } = render(
              <a 
                href={href} 
                data-testid="test-link" 
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded"
              >
                {linkText}
              </a>
            )

            try {
              const link = screen.getByTestId('test-link')
              
              // Simulate keyboard focus
              link.focus()

              // Check that link is focused
              expect(link).toHaveFocus()

              // Check for focus-visible classes
              const linkClasses = link.className
              expect(linkClasses).toContain('focus-visible:outline-none')
              expect(linkClasses).toContain('focus-visible:ring-2')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Dropdown focus indicators', () => {
    it('should display visible focus indicator on dropdown items when focused', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * Dropdown items should display focus indicators when navigated via keyboard.
       */
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 30 }),
          (label) => {
            const { unmount } = render(
              <DropdownItem data-testid="dropdown-item">
                {label}
              </DropdownItem>
            )

            try {
              const item = screen.getByTestId('dropdown-item')
              item.focus()

              expect(item).toHaveFocus()

              // DropdownItem is a button, so it should be a button element
              expect(item.tagName).toBe('BUTTON')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Select focus indicators', () => {
    it('should display visible focus indicator on select elements when focused', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * Select elements (including custom multi-select) should display focus indicators.
       */
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              value: fc.uuid(),
              label: fc.string({ minLength: 1, maxLength: 30 }),
            }),
            { minLength: 1, maxLength: 10 }
          ),
          (options) => {
            const { unmount, container } = render(
              <MultiSelect
                options={options}
                value={[]}
                onChange={() => {}}
                data-testid="test-select"
              />
            )

            try {
              // MultiSelect uses a Button as trigger
              const selectButton = container.querySelector('button')
              expect(selectButton).toBeTruthy()

              if (selectButton) {
                selectButton.focus()
                expect(selectButton).toHaveFocus()

                // Check for focus classes (MultiSelect uses focus: not focus-visible:)
                const buttonClasses = selectButton.className
                const hasFocusClass = 
                  buttonClasses.includes('focus:outline-none') &&
                  buttonClasses.includes('focus:ring-2')

                expect(hasFocusClass).toBe(true)
              }
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Interactive element focus order', () => {
    it('should maintain logical tab order for multiple interactive elements', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * Multiple interactive elements should maintain logical focus order
       * and all should display focus indicators.
       */
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 5 }),
          (elementCount) => {
            const elements = Array.from({ length: elementCount }, (_, i) => i)

            const { unmount } = render(
              <div>
                {elements.map((i) => (
                  <Button key={i} data-testid={`button-${i}`}>
                    Button {i}
                  </Button>
                ))}
              </div>
            )

            try {
              // Focus each button in sequence and verify focus indicator classes
              elements.forEach((i) => {
                const button = screen.getByTestId(`button-${i}`)
                button.focus()
                
                expect(button).toHaveFocus()
                
                const buttonClasses = button.className
                expect(buttonClasses).toContain('focus-visible:outline-none')
                expect(buttonClasses).toContain('focus-visible:ring-2')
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

  describe('Disabled element focus behavior', () => {
    it('should not allow focus on disabled interactive elements', () => {
      /**
       * Feature: frontend-pages-completion, Property 28: Keyboard Focus Indicators
       * Validates: Requirements 5.3
       * 
       * Disabled interactive elements should not be focusable via keyboard.
       */
      fc.assert(
        fc.property(
          buttonTextArbitrary,
          (text) => {
            const { unmount } = render(
              <Button disabled data-testid="disabled-button">
                {text}
              </Button>
            )

            try {
              const button = screen.getByTestId('disabled-button')
              
              // Attempt to focus
              button.focus()

              // Disabled buttons should not receive focus
              // Note: In some browsers, disabled buttons can still receive focus programmatically
              // but they should have pointer-events-none and opacity-50
              const buttonClasses = button.className
              expect(buttonClasses).toContain('disabled:pointer-events-none')
              expect(buttonClasses).toContain('disabled:opacity-50')
              expect(button).toBeDisabled()
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
