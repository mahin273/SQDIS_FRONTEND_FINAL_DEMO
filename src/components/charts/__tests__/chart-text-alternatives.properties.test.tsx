import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import fc from 'fast-check'
import { TrendChart } from '../TrendChart'
import { CommitChart } from '../CommitChart'
import { ScoreGauge } from '../ScoreGauge'
import { HeatmapChart } from '../HeatmapChart'

/**
 * Property-Based Tests for Chart Text Alternatives
 * Feature: frontend-pages-completion
 * Property 30: Chart Text Alternatives
 * **Validates: Requirements 5.5**
 */

// Arbitraries for generating test data
const dataPointArbitrary = fc.record({
  date: fc.integer({ min: 1, max: 365 }).map(d => `2024-${String(Math.floor(d / 30) + 1).padStart(2, '0')}-${String((d % 30) + 1).padStart(2, '0')}`),
  value: fc.integer({ min: 0, max: 100 }),
  label: fc.option(fc.string(), { nil: undefined }),
})

const commitDataArbitrary = fc.record({
  date: fc.integer({ min: 1, max: 365 }).map(d => `2024-${String(Math.floor(d / 30) + 1).padStart(2, '0')}-${String((d % 30) + 1).padStart(2, '0')}`),
  feature: fc.integer({ min: 0, max: 50 }),
  bugfix: fc.integer({ min: 0, max: 50 }),
  refactor: fc.integer({ min: 0, max: 50 }),
  docs: fc.integer({ min: 0, max: 50 }),
  other: fc.integer({ min: 0, max: 50 }),
})

const heatmapCellArbitrary = fc.record({
  x: fc.string({ minLength: 1, maxLength: 10 }),
  y: fc.string({ minLength: 1, maxLength: 10 }),
  value: fc.integer({ min: 0, max: 100 }),
  label: fc.option(fc.string(), { nil: undefined }),
})

describe('Feature: frontend-pages-completion, Property 30: Chart Text Alternatives', () => {
  describe('TrendChart accessibility', () => {
    it('should have aria-label for any trend chart with data', () => {
      fc.assert(
        fc.property(
          fc.array(dataPointArbitrary, { minLength: 1, maxLength: 20 }),
          (data) => {
            const { container } = render(<TrendChart data={data} />)
            
            // Find element with role="img"
            const chartElement = container.querySelector('[role="img"]')
            expect(chartElement).toBeTruthy()
            
            // Verify aria-label exists and is descriptive
            const ariaLabel = chartElement?.getAttribute('aria-label')
            expect(ariaLabel).toBeTruthy()
            expect(ariaLabel).toContain('chart')
            expect(ariaLabel).toContain(data.length.toString())
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have aria-describedby with data summary for any trend chart', () => {
      fc.assert(
        fc.property(
          fc.array(dataPointArbitrary, { minLength: 1, maxLength: 20 }),
          (data) => {
            const { container } = render(<TrendChart data={data} />)
            
            // Find element with role="img"
            const chartElement = container.querySelector('[role="img"]')
            expect(chartElement).toBeTruthy()
            
            // Verify aria-describedby exists
            const describedBy = chartElement?.getAttribute('aria-describedby')
            expect(describedBy).toBeTruthy()
            
            // Verify the description element exists
            const descriptionElement = container.querySelector(`#${describedBy}`)
            expect(descriptionElement).toBeTruthy()
            
            // Verify description contains data summary
            const descriptionText = descriptionElement?.textContent
            expect(descriptionText).toBeTruthy()
            expect(descriptionText).toContain('Data ranges')
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should provide data table alternative when showDataTable is true', () => {
      fc.assert(
        fc.property(
          fc.array(dataPointArbitrary, { minLength: 1, maxLength: 10 }),
          (data) => {
            const { container } = render(<TrendChart data={data} showDataTable={true} />)
            
            // Verify details/summary element exists
            const details = container.querySelector('details')
            expect(details).toBeTruthy()
            
            // Verify table exists
            const table = container.querySelector('table')
            expect(table).toBeTruthy()
            
            // Verify table has correct number of rows (header + data rows)
            const rows = container.querySelectorAll('tbody tr')
            expect(rows.length).toBe(data.length)
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('CommitChart accessibility', () => {
    it('should have aria-label for any commit chart with data', () => {
      fc.assert(
        fc.property(
          fc.array(commitDataArbitrary, { minLength: 1, maxLength: 20 }),
          (data) => {
            const { container } = render(<CommitChart data={data} />)
            
            // Find element with role="img"
            const chartElement = container.querySelector('[role="img"]')
            expect(chartElement).toBeTruthy()
            
            // Verify aria-label exists and is descriptive
            const ariaLabel = chartElement?.getAttribute('aria-label')
            expect(ariaLabel).toBeTruthy()
            expect(ariaLabel).toContain('chart')
            expect(ariaLabel).toContain('commit')
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have aria-describedby with commit breakdown summary', () => {
      fc.assert(
        fc.property(
          fc.array(commitDataArbitrary, { minLength: 1, maxLength: 20 }),
          (data) => {
            const { container } = render(<CommitChart data={data} />)
            
            // Find element with role="img"
            const chartElement = container.querySelector('[role="img"]')
            expect(chartElement).toBeTruthy()
            
            // Verify aria-describedby exists
            const describedBy = chartElement?.getAttribute('aria-describedby')
            expect(describedBy).toBeTruthy()
            
            // Verify the description element exists
            const descriptionElement = container.querySelector(`#${describedBy}`)
            expect(descriptionElement).toBeTruthy()
            
            // Verify description contains commit breakdown
            const descriptionText = descriptionElement?.textContent
            expect(descriptionText).toBeTruthy()
            expect(descriptionText).toContain('Total commits')
            expect(descriptionText).toContain('Features')
            expect(descriptionText).toContain('Bug fixes')
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should provide data table alternative when showDataTable is true', () => {
      fc.assert(
        fc.property(
          fc.array(commitDataArbitrary, { minLength: 1, maxLength: 10 }),
          (data) => {
            const { container } = render(<CommitChart data={data} showDataTable={true} />)
            
            // Verify details/summary element exists
            const details = container.querySelector('details')
            expect(details).toBeTruthy()
            
            // Verify table exists
            const table = container.querySelector('table')
            expect(table).toBeTruthy()
            
            // Verify table has correct columns (Date + 5 commit types + Total)
            const headerCells = container.querySelectorAll('thead th')
            expect(headerCells.length).toBe(7)
            
            // Verify table has correct number of rows
            const rows = container.querySelectorAll('tbody tr')
            expect(rows.length).toBe(data.length)
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('ScoreGauge accessibility', () => {
    it('should have aria-label for any score gauge', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 100 }),
          (score) => {
            const { container } = render(<ScoreGauge score={score} />)
            
            // Find element with role="img"
            const gaugeElement = container.querySelector('[role="img"]')
            expect(gaugeElement).toBeTruthy()
            
            // Verify aria-label exists and contains score
            const ariaLabel = gaugeElement?.getAttribute('aria-label')
            expect(ariaLabel).toBeTruthy()
            expect(ariaLabel).toContain(score.toString())
            expect(ariaLabel).toContain('gauge')
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should include score rating in aria-label', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 100 }),
          (score) => {
            const { container } = render(<ScoreGauge score={score} />)
            
            // Find element with role="img"
            const gaugeElement = container.querySelector('[role="img"]')
            const ariaLabel = gaugeElement?.getAttribute('aria-label')
            
            // Verify aria-label includes rating description
            expect(ariaLabel).toBeTruthy()
            
            // Check that it contains a rating word based on getScoreLabel
            const hasRating = 
              ariaLabel!.toLowerCase().includes('excellent') ||
              ariaLabel!.toLowerCase().includes('good') ||
              ariaLabel!.toLowerCase().includes('average') ||
              ariaLabel!.toLowerCase().includes('needs improvement')
            
            expect(hasRating).toBe(true)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should hide decorative SVG from screen readers', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 100 }),
          (score) => {
            const { container } = render(<ScoreGauge score={score} />)
            
            // Verify SVG has aria-hidden
            const svg = container.querySelector('svg')
            expect(svg).toBeTruthy()
            expect(svg?.getAttribute('aria-hidden')).toBe('true')
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('HeatmapChart accessibility', () => {
    it('should have aria-label for any heatmap chart', () => {
      fc.assert(
        fc.property(
          fc.array(heatmapCellArbitrary, { minLength: 1, maxLength: 20 }),
          fc.array(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 1, maxLength: 5 }),
          fc.array(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 1, maxLength: 5 }),
          (data, xLabels, yLabels) => {
            const { container } = render(
              <HeatmapChart 
                data={data} 
                xLabels={xLabels} 
                yLabels={yLabels} 
              />
            )
            
            // Find element with role="img"
            const chartElement = container.querySelector('[role="img"]')
            expect(chartElement).toBeTruthy()
            
            // Verify aria-label exists and is descriptive
            const ariaLabel = chartElement?.getAttribute('aria-label')
            expect(ariaLabel).toBeTruthy()
            expect(ariaLabel).toContain('Heatmap')
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have aria-describedby with data summary', () => {
      fc.assert(
        fc.property(
          fc.array(heatmapCellArbitrary, { minLength: 1, maxLength: 20 }),
          fc.array(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 1, maxLength: 5 }),
          fc.array(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 1, maxLength: 5 }),
          (data, xLabels, yLabels) => {
            const { container } = render(
              <HeatmapChart 
                data={data} 
                xLabels={xLabels} 
                yLabels={yLabels} 
              />
            )
            
            // Find element with role="img"
            const chartElement = container.querySelector('[role="img"]')
            expect(chartElement).toBeTruthy()
            
            // Verify aria-describedby exists
            const describedBy = chartElement?.getAttribute('aria-describedby')
            expect(describedBy).toBeTruthy()
            
            // Verify the description element exists
            const descriptionElement = container.querySelector(`#${describedBy}`)
            expect(descriptionElement).toBeTruthy()
            
            // Verify description contains data summary
            const descriptionText = descriptionElement?.textContent
            expect(descriptionText).toBeTruthy()
            expect(descriptionText).toContain('Heatmap')
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should provide data table alternative when showDataTable is true', () => {
      fc.assert(
        fc.property(
          fc.array(heatmapCellArbitrary, { minLength: 1, maxLength: 10 }),
          fc.array(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 2, maxLength: 3 }),
          fc.array(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 2, maxLength: 3 }),
          (data, xLabels, yLabels) => {
            const { container } = render(
              <HeatmapChart 
                data={data} 
                xLabels={xLabels} 
                yLabels={yLabels}
                showDataTable={true}
              />
            )
            
            // Verify details/summary element exists
            const details = container.querySelector('details')
            expect(details).toBeTruthy()
            
            // Verify table exists
            const table = container.querySelector('table')
            expect(table).toBeTruthy()
            
            // Verify table has correct number of columns (1 for row label + xLabels)
            const headerCells = container.querySelectorAll('thead th')
            expect(headerCells.length).toBe(xLabels.length + 1)
            
            // Verify table has correct number of rows
            const rows = container.querySelectorAll('tbody tr')
            expect(rows.length).toBe(yLabels.length)
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('Custom aria-label support', () => {
    it('should use custom aria-label when provided for TrendChart', () => {
      const customLabel = 'Custom trend chart description'
      const data = [{ date: '2024-01-01', value: 50 }]
      
      const { container } = render(<TrendChart data={data} ariaLabel={customLabel} />)
      
      const chartElement = container.querySelector('[role="img"]')
      expect(chartElement?.getAttribute('aria-label')).toBe(customLabel)
    })

    it('should use custom aria-label when provided for CommitChart', () => {
      const customLabel = 'Custom commit chart description'
      const data = [{ date: '2024-01-01', feature: 5, bugfix: 3, refactor: 2, docs: 1, other: 0 }]
      
      const { container } = render(<CommitChart data={data} ariaLabel={customLabel} />)
      
      const chartElement = container.querySelector('[role="img"]')
      expect(chartElement?.getAttribute('aria-label')).toBe(customLabel)
    })

    it('should use custom aria-label when provided for ScoreGauge', () => {
      const customLabel = 'Custom score gauge description'
      
      const { container } = render(<ScoreGauge score={75} ariaLabel={customLabel} />)
      
      const gaugeElement = container.querySelector('[role="img"]')
      expect(gaugeElement?.getAttribute('aria-label')).toBe(customLabel)
    })

    it('should use custom aria-label when provided for HeatmapChart', () => {
      const customLabel = 'Custom heatmap description'
      const data = [{ x: 'A', y: 'B', value: 10 }]
      
      const { container } = render(
        <HeatmapChart 
          data={data} 
          xLabels={['A']} 
          yLabels={['B']}
          ariaLabel={customLabel}
        />
      )
      
      const chartElement = container.querySelector('[role="img"]')
      expect(chartElement?.getAttribute('aria-label')).toBe(customLabel)
    })
  })
})
