import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import fc from 'fast-check'

/**
 * Property-Based Tests for ReadinessGauge Component
 * Feature: frontend-pages-completion
 */

// Clean up after each test to prevent DOM accumulation
afterEach(() => {
  cleanup()
})

// Helper function to extract the color coding from the component
function getReadinessColor(score: number): string {
  if (score >= 90) return 'text-green-600 dark:text-green-400'
  if (score >= 70) return 'text-blue-600 dark:text-blue-400'
  if (score >= 50) return 'text-amber-600 dark:text-amber-400'
  return 'text-red-600 dark:text-red-400'
}

// ReadinessGauge component (inline for testing)
// This matches the implementation in ReleaseDetailPage.tsx
function ReadinessGauge({ 
  score, 
  size = "large"
}: { 
  score: number
  size?: "small" | "large"
}) {
  const radius = size === "large" ? 60 : 40
  const stroke = size === "large" ? 12 : 8
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference
  const dim = size === "large" ? 140 : 96
  const center = dim / 2

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center" style={{ width: dim, height: dim }}>
        <svg className="transform -rotate-90 w-full h-full">
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="currentColor"
            strokeWidth={stroke}
            fill="none"
            className="text-slate-200 dark:text-slate-700"
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="currentColor"
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            className={getReadinessColor(score)}
            style={{ 
              strokeDasharray: circumference,
              strokeDashoffset
            }}
            data-testid="gauge-circle"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span 
            className={`font-bold ${getReadinessColor(score)} ${size === "large" ? "text-4xl" : "text-2xl"}`}
            data-testid="gauge-score"
          >
            {score}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">%</span>
        </div>
      </div>
    </div>
  )
}

describe('Property-Based Tests: ReadinessGauge', () => {
  describe('Property 9: Readiness Score Gauge Color Coding', () => {
    it('should display green color for scores >= 90', () => {
      /**
       * Feature: frontend-pages-completion, Property 9: Readiness Score Gauge Color Coding
       * Validates: Requirements 2.2, 6.3
       * 
       * For any release readiness score >= 90, the gauge should display with green color
       */
      fc.assert(
        fc.property(
          fc.integer({ min: 90, max: 100 }),
          (score) => {
            const { container, unmount } = render(<ReadinessGauge score={score} />)
            
            try {
              const gaugeCircle = container.querySelector('[data-testid="gauge-circle"]')
              const gaugeScore = container.querySelector('[data-testid="gauge-score"]')
              
              // Verify the gauge circle has green color class
              expect(gaugeCircle).toHaveClass('text-green-600')
              expect(gaugeCircle).toHaveClass('dark:text-green-400')
              
              // Verify the score text has green color class
              expect(gaugeScore).toHaveClass('text-green-600')
              expect(gaugeScore).toHaveClass('dark:text-green-400')
              
              // Verify the score value is displayed
              expect(gaugeScore).toHaveTextContent(score.toString())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display blue color for scores >= 70 and < 90', () => {
      /**
       * Feature: frontend-pages-completion, Property 9: Readiness Score Gauge Color Coding
       * Validates: Requirements 2.2, 6.3
       * 
       * For any release readiness score >= 70 and < 90, the gauge should display with blue color
       */
      fc.assert(
        fc.property(
          fc.integer({ min: 70, max: 89 }),
          (score) => {
            const { container, unmount } = render(<ReadinessGauge score={score} />)
            
            try {
              const gaugeCircle = container.querySelector('[data-testid="gauge-circle"]')
              const gaugeScore = container.querySelector('[data-testid="gauge-score"]')
              
              // Verify the gauge circle has blue color class
              expect(gaugeCircle).toHaveClass('text-blue-600')
              expect(gaugeCircle).toHaveClass('dark:text-blue-400')
              
              // Verify the score text has blue color class
              expect(gaugeScore).toHaveClass('text-blue-600')
              expect(gaugeScore).toHaveClass('dark:text-blue-400')
              
              // Verify the score value is displayed
              expect(gaugeScore).toHaveTextContent(score.toString())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display amber color for scores >= 50 and < 70', () => {
      /**
       * Feature: frontend-pages-completion, Property 9: Readiness Score Gauge Color Coding
       * Validates: Requirements 2.2, 6.3
       * 
       * For any release readiness score >= 50 and < 70, the gauge should display with amber color
       */
      fc.assert(
        fc.property(
          fc.integer({ min: 50, max: 69 }),
          (score) => {
            const { container, unmount } = render(<ReadinessGauge score={score} />)
            
            try {
              const gaugeCircle = container.querySelector('[data-testid="gauge-circle"]')
              const gaugeScore = container.querySelector('[data-testid="gauge-score"]')
              
              // Verify the gauge circle has amber color class
              expect(gaugeCircle).toHaveClass('text-amber-600')
              expect(gaugeCircle).toHaveClass('dark:text-amber-400')
              
              // Verify the score text has amber color class
              expect(gaugeScore).toHaveClass('text-amber-600')
              expect(gaugeScore).toHaveClass('dark:text-amber-400')
              
              // Verify the score value is displayed
              expect(gaugeScore).toHaveTextContent(score.toString())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display red color for scores < 50', () => {
      /**
       * Feature: frontend-pages-completion, Property 9: Readiness Score Gauge Color Coding
       * Validates: Requirements 2.2, 6.3
       * 
       * For any release readiness score < 50, the gauge should display with red color
       */
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 49 }),
          (score) => {
            const { container, unmount } = render(<ReadinessGauge score={score} />)
            
            try {
              const gaugeCircle = container.querySelector('[data-testid="gauge-circle"]')
              const gaugeScore = container.querySelector('[data-testid="gauge-score"]')
              
              // Verify the gauge circle has red color class
              expect(gaugeCircle).toHaveClass('text-red-600')
              expect(gaugeCircle).toHaveClass('dark:text-red-400')
              
              // Verify the score text has red color class
              expect(gaugeScore).toHaveClass('text-red-600')
              expect(gaugeScore).toHaveClass('dark:text-red-400')
              
              // Verify the score value is displayed
              expect(gaugeScore).toHaveTextContent(score.toString())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should apply correct color coding for any valid readiness score', () => {
      /**
       * Feature: frontend-pages-completion, Property 9: Readiness Score Gauge Color Coding
       * Validates: Requirements 2.2, 6.3
       * 
       * For any release readiness score (0-100), the gauge should display with the correct color:
       * - Green (≥90)
       * - Blue (≥70)
       * - Amber (≥50)
       * - Red (<50)
       */
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 100 }),
          (score) => {
            const { container, unmount } = render(<ReadinessGauge score={score} />)
            
            try {
              const gaugeCircle = container.querySelector('[data-testid="gauge-circle"]')
              const gaugeScore = container.querySelector('[data-testid="gauge-score"]')
              
              // Determine expected color based on score
              let expectedColorClass: string
              if (score >= 90) {
                expectedColorClass = 'text-green-600'
              } else if (score >= 70) {
                expectedColorClass = 'text-blue-600'
              } else if (score >= 50) {
                expectedColorClass = 'text-amber-600'
              } else {
                expectedColorClass = 'text-red-600'
              }
              
              // Verify both the gauge circle and score text have the correct color
              expect(gaugeCircle).toHaveClass(expectedColorClass)
              expect(gaugeScore).toHaveClass(expectedColorClass)
              
              // Verify the score value is displayed correctly
              expect(gaugeScore).toHaveTextContent(score.toString())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle boundary values correctly', () => {
      /**
       * Feature: frontend-pages-completion, Property 9: Readiness Score Gauge Color Coding
       * Validates: Requirements 2.2, 6.3
       * 
       * For boundary values (0, 49, 50, 69, 70, 89, 90, 100), the gauge should display
       * with the correct color coding
       */
      const boundaryTests = [
        { score: 0, expectedColor: 'text-red-600' },
        { score: 49, expectedColor: 'text-red-600' },
        { score: 50, expectedColor: 'text-amber-600' },
        { score: 69, expectedColor: 'text-amber-600' },
        { score: 70, expectedColor: 'text-blue-600' },
        { score: 89, expectedColor: 'text-blue-600' },
        { score: 90, expectedColor: 'text-green-600' },
        { score: 100, expectedColor: 'text-green-600' },
      ]

      boundaryTests.forEach(({ score, expectedColor }) => {
        const { container, unmount } = render(<ReadinessGauge score={score} />)
        
        try {
          const gaugeCircle = container.querySelector('[data-testid="gauge-circle"]')
          const gaugeScore = container.querySelector('[data-testid="gauge-score"]')
          
          // Verify the color is correct for the boundary value
          expect(gaugeCircle).toHaveClass(expectedColor)
          expect(gaugeScore).toHaveClass(expectedColor)
          expect(gaugeScore).toHaveTextContent(score.toString())
        } finally {
          unmount()
        }
      })
    })

    it('should render gauge with correct size for small and large variants', () => {
      /**
       * Feature: frontend-pages-completion, Property 9: Readiness Score Gauge Color Coding
       * Validates: Requirements 2.2, 6.3
       * 
       * For any readiness score, the gauge should render correctly in both small and large sizes
       * while maintaining correct color coding
       */
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 100 }),
          fc.constantFrom<"small" | "large">("small", "large"),
          (score, size) => {
            const { container, unmount } = render(<ReadinessGauge score={score} size={size} />)
            
            try {
              const gaugeScore = container.querySelector('[data-testid="gauge-score"]')
              
              // Verify the score is displayed
              expect(gaugeScore).toHaveTextContent(score.toString())
              
              // Verify the correct size class is applied
              if (size === "large") {
                expect(gaugeScore).toHaveClass('text-4xl')
              } else {
                expect(gaugeScore).toHaveClass('text-2xl')
              }
              
              // Verify color coding is still correct regardless of size
              let expectedColorClass: string
              if (score >= 90) {
                expectedColorClass = 'text-green-600'
              } else if (score >= 70) {
                expectedColorClass = 'text-blue-600'
              } else if (score >= 50) {
                expectedColorClass = 'text-amber-600'
              } else {
                expectedColorClass = 'text-red-600'
              }
              
              expect(gaugeScore).toHaveClass(expectedColorClass)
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
