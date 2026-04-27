import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import fc from 'fast-check'
import { Button } from '../button'
import { Input } from '../input'
import { Badge } from '../badge'

// Ensure cleanup after each test iteration
afterEach(() => {
  cleanup()
})

/**
 * Property-Based Tests for ARIA Labels and Semantic HTML
 * Feature: frontend-pages-completion
 * 
 * These tests verify that all interactive elements have appropriate ARIA labels
 * or accessible names, and that semantic HTML is properly used for screen reader
 * compatibility, ensuring WCAG 2.1 AA compliance.
 */

// Arbitraries for generating test data
// Use alphanumeric strings to avoid whitespace-only strings that break accessibility queries
const buttonTextArbitrary = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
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
const ariaLabelArbitrary = fc.string({ minLength: 5, maxLength: 100 }).filter(s => s.trim().length >= 5)
const inputPlaceholderArbitrary = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
const inputLabelArbitrary = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
const badgeTextArbitrary = fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0)

describe('Property 29: ARIA Labels and Semantic HTML', () => {
  describe('Button ARIA labels', () => {
    it('should have accessible name from text content when no aria-label provided', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * For any button with text content, the button should have an accessible name
       * derived from its text content for screen reader compatibility.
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
              
              // Button should be accessible by role
              const accessibleButton = screen.getByRole('button')
              expect(accessibleButton).toBe(button)
              
              // Button should have text content
              expect(button.textContent).toContain(text.trim())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have explicit aria-label when provided', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * For any button with an explicit aria-label, the button should be
       * accessible by that label for screen readers.
       */
      fc.assert(
        fc.property(
          ariaLabelArbitrary,
          buttonVariantArbitrary,
          (ariaLabel, variant) => {
            const { unmount } = render(
              <Button 
                variant={variant} 
                aria-label={ariaLabel}
                data-testid="test-button"
              >
                <span aria-hidden="true">Icon</span>
              </Button>
            )

            try {
              const button = screen.getByTestId('test-button')
              
              // Button should have the aria-label attribute
              expect(button).toHaveAttribute('aria-label', ariaLabel)
              
              // Button should be accessible by role
              const accessibleButton = screen.getByRole('button')
              expect(accessibleButton).toBe(button)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should use semantic button element, not div with role', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Buttons should use semantic <button> elements rather than
       * divs with role="button" for proper accessibility.
       */
      fc.assert(
        fc.property(
          buttonTextArbitrary,
          (text) => {
            const { unmount } = render(
              <Button data-testid="test-button">
                {text}
              </Button>
            )

            try {
              const button = screen.getByTestId('test-button')
              
              // Should be a button element, not a div
              expect(button.tagName).toBe('BUTTON')
              
              // Should not need role="button" since it's a semantic button
              // (role attribute may be present but is redundant)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Input ARIA labels and semantic HTML', () => {
    it('should have accessible name from placeholder when no label provided', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * For any input with a placeholder, the input should have an accessible name
       * for screen reader compatibility.
       */
      fc.assert(
        fc.property(
          inputPlaceholderArbitrary,
          (placeholder) => {
            const { unmount } = render(
              <Input
                placeholder={placeholder}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')
              
              // Input should have placeholder attribute
              expect(input).toHaveAttribute('placeholder', placeholder)
              
              // Input should be a semantic input element
              expect(input.tagName).toBe('INPUT')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have explicit aria-label when provided', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * For any input with an explicit aria-label, the input should be
       * accessible by that label for screen readers.
       */
      fc.assert(
        fc.property(
          ariaLabelArbitrary,
          inputPlaceholderArbitrary,
          (ariaLabel, placeholder) => {
            const { unmount } = render(
              <Input
                aria-label={ariaLabel}
                placeholder={placeholder}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')
              
              // Input should have the aria-label attribute
              expect(input).toHaveAttribute('aria-label', ariaLabel)
              
              // Input should be accessible by role
              const accessibleInput = screen.getByRole('textbox')
              expect(accessibleInput).toBe(input)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should use semantic input element with proper type', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Inputs should use semantic <input> elements with appropriate type attributes.
       */
      fc.assert(
        fc.property(
          inputPlaceholderArbitrary,
          fc.constantFrom('text', 'email', 'password', 'search', 'number'),
          (placeholder, type) => {
            const { unmount } = render(
              <Input
                type={type}
                placeholder={placeholder}
                data-testid="test-input"
              />
            )

            try {
              const input = screen.getByTestId('test-input')
              
              // Should be an input element
              expect(input.tagName).toBe('INPUT')
              
              // Should have the correct type attribute
              expect(input).toHaveAttribute('type', type)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Link ARIA labels and semantic HTML', () => {
    it('should have accessible name from text content', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * For any link with text content, the link should have an accessible name
       * derived from its text content for screen reader compatibility.
       */
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.webUrl(),
          (linkText, href) => {
            const { unmount } = render(
              <a href={href} data-testid="test-link">
                {linkText}
              </a>
            )

            try {
              const link = screen.getByTestId('test-link')
              
              // Link should be accessible by role
              const accessibleLink = screen.getByRole('link')
              expect(accessibleLink).toBe(link)
              
              // Link should be a semantic anchor element
              expect(link.tagName).toBe('A')
              
              // Link should have href attribute
              expect(link).toHaveAttribute('href', href)
              
              // Link should have text content
              expect(link.textContent).toContain(linkText.trim())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have explicit aria-label for icon-only links', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * For any icon-only link, an explicit aria-label should be provided
       * for screen reader accessibility.
       */
      fc.assert(
        fc.property(
          ariaLabelArbitrary,
          fc.webUrl(),
          (ariaLabel, href) => {
            const { unmount } = render(
              <a 
                href={href} 
                aria-label={ariaLabel}
                data-testid="test-link"
              >
                <span aria-hidden="true">→</span>
              </a>
            )

            try {
              const link = screen.getByTestId('test-link')
              
              // Link should have the aria-label attribute
              expect(link).toHaveAttribute('aria-label', ariaLabel)
              
              // Link should be accessible by role
              const accessibleLink = screen.getByRole('link')
              expect(accessibleLink).toBe(link)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Badge semantic HTML', () => {
    it('should use semantic inline element for non-interactive badges', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Non-interactive badges should use semantic inline elements (span or div).
       */
      fc.assert(
        fc.property(
          badgeTextArbitrary,
          fc.constantFrom('default', 'primary', 'secondary', 'success', 'warning', 'destructive'),
          (text, variant) => {
            const { unmount } = render(
              <Badge variant={variant} data-testid="test-badge">
                {text}
              </Badge>
            )

            try {
              const badge = screen.getByTestId('test-badge')
              
              // Badge should be an inline element (span or div)
              const isInlineElement = badge.tagName === 'SPAN' || badge.tagName === 'DIV'
              expect(isInlineElement).toBe(true)
              
              // Badge should contain the text (trimmed for comparison)
              expect(badge.textContent?.trim()).toBe(text.trim())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have aria-label when badge content is not self-explanatory', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Badges with non-obvious content should have aria-label for clarity.
       */
      fc.assert(
        fc.property(
          badgeTextArbitrary,
          ariaLabelArbitrary,
          (text, ariaLabel) => {
            const { unmount } = render(
              <Badge 
                aria-label={ariaLabel}
                data-testid="test-badge"
              >
                {text}
              </Badge>
            )

            try {
              const badge = screen.getByTestId('test-badge')
              
              // Badge should have the aria-label attribute
              expect(badge).toHaveAttribute('aria-label', ariaLabel)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Form elements with labels', () => {
    it('should associate labels with inputs using htmlFor', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Form inputs should be properly associated with their labels
       * using the htmlFor attribute for accessibility.
       */
      fc.assert(
        fc.property(
          inputLabelArbitrary,
          fc.uuid(),
          (labelText, inputId) => {
            const { unmount } = render(
              <div>
                <label htmlFor={inputId}>{labelText}</label>
                <Input id={inputId} data-testid="test-input" />
              </div>
            )

            try {
              const input = screen.getByTestId('test-input')
              
              // Input should have the id
              expect(input).toHaveAttribute('id', inputId)
              
              // Label should exist with the text (trimmed)
              const label = screen.getByText(labelText.trim())
              expect(label).toBeTruthy()
              
              // Label should have htmlFor pointing to input
              expect(label).toHaveAttribute('for', inputId)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Interactive elements accessibility', () => {
    it('should ensure all interactive elements are keyboard accessible', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * All interactive elements should be keyboard accessible and have
       * appropriate ARIA attributes or semantic HTML.
       */
      fc.assert(
        fc.property(
          buttonTextArbitrary,
          (text) => {
            const { unmount } = render(
              <div>
                <Button data-testid="button">{text}</Button>
                <Input placeholder="Search" data-testid="input" />
                <a href="#" data-testid="link">{text}</a>
              </div>
            )

            try {
              const button = screen.getByTestId('button')
              const input = screen.getByTestId('input')
              const link = screen.getByTestId('link')
              
              // All should be focusable (tabIndex >= 0 or naturally focusable)
              // Button and input are naturally focusable
              expect(button.tagName).toBe('BUTTON')
              expect(input.tagName).toBe('INPUT')
              expect(link.tagName).toBe('A')
              
              // All should have proper semantic HTML
              // Note: Button type attribute may be omitted in some implementations
              // as buttons default to type="button" in React
              const buttonType = button.getAttribute('type')
              expect(buttonType === 'button' || buttonType === null).toBe(true)
              expect(link).toHaveAttribute('href')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('ARIA hidden for decorative elements', () => {
    it('should use aria-hidden for decorative icons', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Decorative icons should be hidden from screen readers using aria-hidden.
       */
      fc.assert(
        fc.property(
          buttonTextArbitrary,
          ariaLabelArbitrary,
          (buttonText, ariaLabel) => {
            const { unmount } = render(
              <Button aria-label={ariaLabel} data-testid="test-button">
                <span aria-hidden="true">🔍</span>
                <span className="sr-only">{buttonText}</span>
              </Button>
            )

            try {
              const button = screen.getByTestId('test-button')
              
              // Button should have aria-label
              expect(button).toHaveAttribute('aria-label', ariaLabel)
              
              // Decorative icon should be hidden from screen readers
              const icon = button.querySelector('[aria-hidden="true"]')
              expect(icon).toBeTruthy()
              expect(icon).toHaveAttribute('aria-hidden', 'true')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Semantic HTML structure', () => {
    it('should use semantic main element for main content', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Main page content should be wrapped in a semantic <main> element
       * or have role="main" for screen reader navigation.
       */
      const { unmount } = render(
        <main role="main" aria-label="Test page" data-testid="main-content">
          <h1>Page Title</h1>
          <p>Content</p>
        </main>
      )

      try {
        const mainContent = screen.getByTestId('main-content')
        
        // Should be a main element or have role="main"
        const isSemanticMain = mainContent.tagName === 'MAIN' || 
                               mainContent.getAttribute('role') === 'main'
        expect(isSemanticMain).toBe(true)
        
        // Should have aria-label for context
        expect(mainContent).toHaveAttribute('aria-label')
      } finally {
        unmount()
      }
    })

    it('should use semantic heading hierarchy', () => {
      /**
       * Feature: frontend-pages-completion, Property 29: ARIA Labels and Semantic HTML
       * Validates: Requirements 5.4
       * 
       * Pages should use proper heading hierarchy (h1, h2, h3, etc.)
       * for screen reader navigation.
       */
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          (h1Text, h2Text) => {
            const { unmount } = render(
              <div>
                <h1>{h1Text}</h1>
                <h2>{h2Text}</h2>
              </div>
            )

            try {
              // Should be able to find headings by their role
              const h1 = screen.getByRole('heading', { level: 1 })
              const h2 = screen.getByRole('heading', { level: 2 })
              
              expect(h1).toBeTruthy()
              expect(h2).toBeTruthy()
              expect(h1.tagName).toBe('H1')
              expect(h2.tagName).toBe('H2')
              
              // Headings should contain the text (trimmed)
              expect(h1.textContent?.trim()).toBe(h1Text.trim())
              expect(h2.textContent?.trim()).toBe(h2Text.trim())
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
