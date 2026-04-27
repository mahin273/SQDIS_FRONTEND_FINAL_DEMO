/**
 * Property-based tests for ComparisonModal component
 * 
 * **Feature: frontend-pages-completion, Property 19: Team Comparison Charts**
 * 
 * For any two or more teams selected for comparison, side-by-side comparison
 * charts should display with correct data for each team.
 * 
 * **Validates Requirements:** 3.9
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup, screen, within } from '@testing-library/react'
import fc from 'fast-check'
import { ComparisonModal } from './ComparisonModal'

// Mock recharts to avoid rendering issues in tests
vi.mock('recharts', () => ({
  BarChart: ({ children, data }: any) => (
    <div data-testid="bar-chart" data-chart-data={JSON.stringify(data)}>
      {children}
    </div>
  ),
  Bar: ({ dataKey, fill }: any) => (
    <div data-testid={`bar-${dataKey}`} data-fill={fill} />
  ),
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  ResponsiveContainer: ({ children }: any) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  Legend: () => <div data-testid="legend" />,
  RadarChart: ({ children, data }: any) => (
    <div data-testid="radar-chart" data-chart-data={JSON.stringify(data)}>
      {children}
    </div>
  ),
  PolarGrid: () => <div data-testid="polar-grid" />,
  PolarAngleAxis: () => <div data-testid="polar-angle-axis" />,
  PolarRadiusAxis: () => <div data-testid="polar-radius-axis" />,
  Radar: ({ name, dataKey, stroke, fill }: any) => (
    <div
      data-testid={`radar-${name}`}
      data-datakey={dataKey}
      data-stroke={stroke}
      data-fill={fill}
    />
  ),
}))

// Mock ExportButton
vi.mock('./ExportButton', () => ({
  ExportButton: ({ data, filename, format }: any) => (
    <button
      data-testid="export-button"
      data-filename={filename}
      data-format={format}
      data-item-count={data.length}
    >
      Export
    </button>
  ),
}))

describe('ComparisonModal - Property Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  // Arbitraries for generating test data
  const developerArbitrary = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length >= 1),
    dqs: fc.float({ min: 0, max: 100, noNaN: true }),
    totalCommits: fc.integer({ min: 0, max: 1000 }),
    reviewsCompleted: fc.integer({ min: 0, max: 500 }),
    bugsFixes: fc.option(fc.integer({ min: 0, max: 100 }), { nil: undefined }),
  })

  const teamArbitrary = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length >= 1),
    avgDqs: fc.float({ min: 0, max: 100, noNaN: true }),
    memberCount: fc.integer({ min: 1, max: 50 }),
  })

  const developersArrayArbitrary = fc.array(developerArbitrary, {
    minLength: 2,
    maxLength: 4,
  })

  const teamsArrayArbitrary = fc.array(teamArbitrary, {
    minLength: 2,
    maxLength: 4,
  })

  describe('Property 19: Team Comparison Charts', () => {
    it('should display comparison charts with correct data for any team entities', () => {
      fc.assert(
        fc.property(teamsArrayArbitrary, (teams) => {
          const { container } = render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={teams}
              type="team"
            />
          )

          // Verify modal is rendered
          const modal = screen.getByRole('dialog')
          expect(modal).toBeInTheDocument()

          // Verify title shows correct entity count
          expect(
            screen.getByText(`Comparing ${teams.length} teams`)
          ).toBeInTheDocument()

          // Verify bar chart is rendered
          const barChart = container.querySelector('[data-testid="bar-chart"]')
          expect(barChart).toBeInTheDocument()

          // Verify radar chart is rendered
          const radarChart = container.querySelector('[data-testid="radar-chart"]')
          expect(radarChart).toBeInTheDocument()

          // Verify each team has a corresponding bar in the chart
          teams.forEach((team) => {
            const bar = container.querySelector(`[data-testid="bar-${team.name}"]`)
            expect(bar).toBeInTheDocument()
          })

          // Verify each team has a corresponding radar in the chart
          teams.forEach((team) => {
            const radar = container.querySelector(`[data-testid="radar-${team.name}"]`)
            expect(radar).toBeInTheDocument()
          })

          // Verify export button is present with correct data count
          const exportButton = screen.getByTestId('export-button')
          expect(exportButton).toBeInTheDocument()
          expect(exportButton).toHaveAttribute('data-item-count', teams.length.toString())

          cleanup()
        }),
        { numRuns: 20 }
      )
    })

    it('should display comparison charts with correct data for any developer entities', () => {
      fc.assert(
        fc.property(developersArrayArbitrary, (developers) => {
          const { container } = render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={developers}
              type="developer"
            />
          )

          // Verify modal is rendered
          const modal = screen.getByRole('dialog')
          expect(modal).toBeInTheDocument()

          // Verify title shows correct entity count
          expect(
            screen.getByText(`Comparing ${developers.length} developers`)
          ).toBeInTheDocument()

          // Verify bar chart is rendered
          const barChart = container.querySelector('[data-testid="bar-chart"]')
          expect(barChart).toBeInTheDocument()

          // Verify radar chart is rendered
          const radarChart = container.querySelector('[data-testid="radar-chart"]')
          expect(radarChart).toBeInTheDocument()

          // Verify each developer has a corresponding bar in the chart
          developers.forEach((dev) => {
            const bar = container.querySelector(`[data-testid="bar-${dev.name}"]`)
            expect(bar).toBeInTheDocument()
          })

          // Verify each developer has a corresponding radar in the chart
          developers.forEach((dev) => {
            const radar = container.querySelector(`[data-testid="radar-${dev.name}"]`)
            expect(radar).toBeInTheDocument()
          })

          // Verify export button is present with correct data count
          const exportButton = screen.getByTestId('export-button')
          expect(exportButton).toBeInTheDocument()
          expect(exportButton).toHaveAttribute(
            'data-item-count',
            developers.length.toString()
          )

          cleanup()
        }),
        { numRuns: 20 }
      )
    })

    it('should display correct insights for team comparisons', () => {
      fc.assert(
        fc.property(teamsArrayArbitrary, (teams) => {
          render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={teams}
              type="team"
            />
          )

          // Find the team with highest DQS
          const maxDqs = Math.max(...teams.map((t) => t.avgDqs))
          const dqsWinner = teams.find((t) => t.avgDqs === maxDqs)

          // Find the team with most members
          const maxMembers = Math.max(...teams.map((t) => t.memberCount))
          const membersWinner = teams.find((t) => t.memberCount === maxMembers)

          // Verify insights section exists
          const insightsSection = screen.getByText('Key Insights')
          expect(insightsSection).toBeInTheDocument()

          // Verify DQS winner is displayed
          if (dqsWinner) {
            // Escape special regex characters in the name
            const escapedName = dqsWinner.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            expect(
              screen.getByText(
                new RegExp(`${escapedName}.*${dqsWinner.avgDqs.toFixed(1)}`, 'i')
              )
            ).toBeInTheDocument()
          }

          // Verify members winner is displayed
          if (membersWinner) {
            // Escape special regex characters in the name
            const escapedName = membersWinner.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            expect(
              screen.getByText(
                new RegExp(
                  `${escapedName}.*${membersWinner.memberCount}.*members`,
                  'i'
                )
              )
            ).toBeInTheDocument()
          }

          cleanup()
        }),
        { numRuns: 20 }
      )
    })

    it('should display correct insights for developer comparisons', () => {
      fc.assert(
        fc.property(developersArrayArbitrary, (developers) => {
          render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={developers}
              type="developer"
            />
          )

          // Find the developer with highest DQS
          const maxDqs = Math.max(...developers.map((d) => d.dqs))
          const dqsWinner = developers.find((d) => d.dqs === maxDqs)

          // Find the developer with most commits
          const maxCommits = Math.max(...developers.map((d) => d.totalCommits))
          const commitsWinner = developers.find((d) => d.totalCommits === maxCommits)

          // Find the developer with most reviews
          const maxReviews = Math.max(...developers.map((d) => d.reviewsCompleted))
          const reviewsWinner = developers.find((d) => d.reviewsCompleted === maxReviews)

          // Verify insights section exists
          const insightsSection = screen.getByText('Key Insights')
          expect(insightsSection).toBeInTheDocument()

          // Verify DQS winner is displayed
          if (dqsWinner) {
            // Escape special regex characters in the name
            const escapedName = dqsWinner.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            expect(
              screen.getByText(
                new RegExp(`${escapedName}.*${dqsWinner.dqs.toFixed(1)}`, 'i')
              )
            ).toBeInTheDocument()
          }

          // Verify commits winner is displayed
          if (commitsWinner) {
            // Escape special regex characters in the name
            const escapedName = commitsWinner.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            expect(
              screen.getByText(
                new RegExp(`${escapedName}.*${commitsWinner.totalCommits}`, 'i')
              )
            ).toBeInTheDocument()
          }

          // Verify reviews winner is displayed
          if (reviewsWinner) {
            // Escape special regex characters in the name
            const escapedName = reviewsWinner.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            expect(
              screen.getByText(
                new RegExp(`${escapedName}.*${reviewsWinner.reviewsCompleted}`, 'i')
              )
            ).toBeInTheDocument()
          }

          cleanup()
        }),
        { numRuns: 20 }
      )
    })

    it('should render charts with correct number of data series for any entity count', () => {
      fc.assert(
        fc.property(
          fc.oneof(developersArrayArbitrary, teamsArrayArbitrary),
          fc.constantFrom('developer', 'team'),
          (entities, type) => {
            const { container } = render(
              <ComparisonModal
                isOpen={true}
                onClose={() => {}}
                entities={entities as any}
                type={type}
              />
            )

            // Count the number of bars (one per entity)
            const bars = container.querySelectorAll('[data-testid^="bar-"]')
            // Each entity should have bars for each metric
            // For developers: DQS, Commits, Reviews (3 metrics)
            // For teams: Avg DQS, Members (2 metrics)
            const expectedBarsPerMetric = entities.length
            expect(bars.length).toBeGreaterThanOrEqual(expectedBarsPerMetric)

            // Count the number of radars (one per entity)
            const radars = container.querySelectorAll('[data-testid^="radar-"]')
            expect(radars.length).toBe(entities.length)

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle entities with zero or very low values correctly', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id: fc.uuid(),
              name: fc.string({ minLength: 1, maxLength: 50 }),
              avgDqs: fc.constantFrom(0, 0.1, 0.5),
              memberCount: fc.constantFrom(0, 1, 2),
            }),
            { minLength: 2, maxLength: 4 }
          ),
          (teams) => {
            const { container } = render(
              <ComparisonModal
                isOpen={true}
                onClose={() => {}}
                entities={teams}
                type="team"
              />
            )

            // Verify modal renders without errors
            const modal = screen.getByRole('dialog')
            expect(modal).toBeInTheDocument()

            // Verify charts are rendered
            const barChart = container.querySelector('[data-testid="bar-chart"]')
            expect(barChart).toBeInTheDocument()

            const radarChart = container.querySelector('[data-testid="radar-chart"]')
            expect(radarChart).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should not render when modal is closed', () => {
      fc.assert(
        fc.property(teamsArrayArbitrary, (teams) => {
          const { container } = render(
            <ComparisonModal
              isOpen={false}
              onClose={() => {}}
              entities={teams}
              type="team"
            />
          )

          // Modal should not be visible
          const modal = screen.queryByRole('dialog')
          expect(modal).not.toBeInTheDocument()

          cleanup()
        }),
        { numRuns: 50 }
      )
    })

    it('should render null when entities array is empty', () => {
      const { container } = render(
        <ComparisonModal isOpen={true} onClose={() => {}} entities={[]} type="team" />
      )

      // Component should return null for empty entities
      expect(container.firstChild).toBeNull()
    })
  })

  describe('Chart Data Integrity', () => {
    it('should preserve exact metric values in bar chart data for teams', () => {
      fc.assert(
        fc.property(teamsArrayArbitrary, (teams) => {
          const { container } = render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={teams}
              type="team"
            />
          )

          // Get the bar chart data
          const barChart = container.querySelector('[data-testid="bar-chart"]')
          const chartDataStr = barChart?.getAttribute('data-chart-data')
          
          if (chartDataStr) {
            const chartData = JSON.parse(chartDataStr)

            // Verify DQS values are preserved
            const dqsData = chartData.find((d: any) => d.metric === 'Avg DQS')
            if (dqsData) {
              teams.forEach((team) => {
                expect(dqsData[team.name]).toBe(team.avgDqs)
              })
            }

            // Verify member count values are preserved
            const membersData = chartData.find((d: any) => d.metric === 'Members')
            if (membersData) {
              teams.forEach((team) => {
                expect(membersData[team.name]).toBe(team.memberCount)
              })
            }
          }

          cleanup()
        }),
        { numRuns: 20 }
      )
    })

    it('should preserve exact metric values in bar chart data for developers', () => {
      fc.assert(
        fc.property(developersArrayArbitrary, (developers) => {
          const { container } = render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={developers}
              type="developer"
            />
          )

          // Get the bar chart data
          const barChart = container.querySelector('[data-testid="bar-chart"]')
          const chartDataStr = barChart?.getAttribute('data-chart-data')
          
          if (chartDataStr) {
            const chartData = JSON.parse(chartDataStr)

            // Verify DQS values are preserved
            const dqsData = chartData.find((d: any) => d.metric === 'DQS')
            if (dqsData) {
              developers.forEach((dev) => {
                expect(dqsData[dev.name]).toBe(dev.dqs)
              })
            }

            // Verify commit values are preserved
            const commitsData = chartData.find((d: any) => d.metric === 'Commits')
            if (commitsData) {
              developers.forEach((dev) => {
                expect(commitsData[dev.name]).toBe(dev.totalCommits)
              })
            }

            // Verify review values are preserved
            const reviewsData = chartData.find((d: any) => d.metric === 'Reviews')
            if (reviewsData) {
              developers.forEach((dev) => {
                expect(reviewsData[dev.name]).toBe(dev.reviewsCompleted)
              })
            }
          }

          cleanup()
        }),
        { numRuns: 20 }
      )
    })
  })

  describe('Export Functionality', () => {
    it('should provide export with correct filename format for teams', () => {
      fc.assert(
        fc.property(teamsArrayArbitrary, (teams) => {
          render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={teams}
              type="team"
            />
          )

          const exportButton = screen.getByTestId('export-button')
          const filename = exportButton.getAttribute('data-filename')

          // Verify filename contains 'team-comparison' and a date
          expect(filename).toMatch(/team-comparison-\d{4}-\d{2}-\d{2}/)

          cleanup()
        }),
        { numRuns: 50 }
      )
    })

    it('should provide export with correct filename format for developers', () => {
      fc.assert(
        fc.property(developersArrayArbitrary, (developers) => {
          render(
            <ComparisonModal
              isOpen={true}
              onClose={() => {}}
              entities={developers}
              type="developer"
            />
          )

          const exportButton = screen.getByTestId('export-button')
          const filename = exportButton.getAttribute('data-filename')

          // Verify filename contains 'developer-comparison' and a date
          expect(filename).toMatch(/developer-comparison-\d{4}-\d{2}-\d{2}/)

          cleanup()
        }),
        { numRuns: 50 }
      )
    })
  })
})
