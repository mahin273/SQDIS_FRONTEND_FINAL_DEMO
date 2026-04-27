import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import fc from 'fast-check'
import { SprintMetricsCard } from './SprintMetricsCard'
import type { Sprint, SprintStatus, Team } from '@/types'

/**
 * Property-Based Tests for SprintMetricsCard Component
 * Feature: frontend-pages-completion
 */

// Clean up after each test to prevent DOM accumulation
afterEach(() => {
  cleanup()
})

// Helper to wrap component with Router
function renderWithRouter(component: React.ReactElement) {
  return render(<BrowserRouter>{component}</BrowserRouter>)
}

// Arbitraries for generating test data
const sprintStatusArbitrary = fc.constantFrom<SprintStatus>('PLANNED', 'ACTIVE', 'COMPLETED')

const teamArbitrary: fc.Arbitrary<Team> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 3, maxLength: 30 }).map(s => s.trim() || 'Team'),
  organizationId: fc.uuid(),
  memberCount: fc.integer({ min: 1, max: 50 }),
  avgDqs: fc.float({ min: 0, max: 100, noNaN: true }),
  createdAt: fc.integer({ min: new Date('2020-01-01').getTime(), max: new Date('2024-10-01').getTime() }).map(ts => new Date(ts).toISOString()),
})

const sprintReportArbitrary = fc.record({
  id: fc.uuid(),
  sprintId: fc.uuid(),
  totalCommits: fc.integer({ min: 0, max: 500 }),
  featureCommits: fc.integer({ min: 0, max: 300 }),
  bugfixCommits: fc.integer({ min: 0, max: 200 }),
  bugsIntroduced: fc.integer({ min: 0, max: 50 }),
  bugsFixed: fc.integer({ min: 0, max: 50 }),
  avgDqs: fc.float({ min: 0, max: 100, noNaN: true }),
  avgCoverage: fc.float({ min: 0, max: 100, noNaN: true }),
  generatedAt: fc.integer({ min: new Date('2020-01-01').getTime(), max: new Date('2024-10-01').getTime() }).map(ts => new Date(ts).toISOString()),
}).chain(report => {
  // Ensure featureCommits + bugfixCommits <= totalCommits
  const maxFeature = Math.min(report.featureCommits, report.totalCommits)
  const maxBugfix = Math.min(report.bugfixCommits, report.totalCommits - maxFeature)
  
  return fc.constant({
    ...report,
    featureCommits: maxFeature,
    bugfixCommits: maxBugfix,
  })
})

const sprintArbitrary: fc.Arbitrary<Sprint> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.trim().replace(/\s+/g, ' ') || 'Sprint'),
  teamId: fc.uuid(),
  team: teamArbitrary,
  startDate: fc.integer({ min: new Date('2020-01-01').getTime(), max: new Date('2024-10-01').getTime() }).map(ts => new Date(ts).toISOString()),
  status: sprintStatusArbitrary,
  report: fc.option(sprintReportArbitrary, { nil: undefined }),
}).chain(sprint => {
  // Ensure endDate is after startDate
  const startTime = new Date(sprint.startDate).getTime()
  const minEndTime = startTime + 24 * 60 * 60 * 1000 // At least 1 day after start
  const maxEndTime = startTime + 90 * 24 * 60 * 60 * 1000 // Max 90 days after start
  
  return fc.integer({ min: minEndTime, max: maxEndTime }).map(endTime => ({
    ...sprint,
    endDate: new Date(endTime).toISOString(),
  }))
})

describe('Property-Based Tests: SprintMetricsCard', () => {
  describe('Property 8: Sprint Display Completeness', () => {
    it('should display all required sprint information for any sprint', () => {
      /**
       * Feature: frontend-pages-completion, Property 8: Sprint Display Completeness
       * Validates: Requirements 2.1, 2.5
       * 
       * For any sprint, all required information should be displayed:
       * - Sprint name
       * - Sprint status
       * - Date range
       * - Metrics (Avg DQS, Commits, Velocity)
       * - Navigation link
       */
      fc.assert(
        fc.property(
          sprintArbitrary,
          fc.uuid(),
          (sprint, releaseId) => {
            const { container, unmount } = renderWithRouter(<SprintMetricsCard sprint={sprint} releaseId={releaseId} />)
            
            try {
              // Sprint name should be displayed (normalize whitespace for comparison)
              const nameElement = container.querySelector('h3')
              const normalizedName = sprint.name.replace(/\s+/g, ' ').trim()
              const normalizedElementText = nameElement?.textContent?.replace(/\s+/g, ' ').trim() || ''
              expect(normalizedElementText).toBe(normalizedName)
              
              // Status badge should be displayed
              expect(container.textContent).toContain(sprint.status)
              
              // Date components should be present
              const startDate = new Date(sprint.startDate)
              const endDate = new Date(sprint.endDate)
              const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' })
              const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' })
              expect(container.textContent).toContain(startMonth)
              expect(container.textContent).toContain(endMonth)
              
              // All three metric labels should be present
              expect(container.textContent).toContain('Avg DQS')
              expect(container.textContent).toContain('Commits')
              expect(container.textContent).toContain('Velocity')
              
              // Navigation link should be present
              const link = container.querySelector(`a[href="/sprints/${sprint.id}"]`)
              expect(link).toBeInTheDocument()
              expect(link).toHaveTextContent('View Sprint Details')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display correct metric values for any sprint with report', () => {
      /**
       * Feature: frontend-pages-completion, Property 8: Sprint Display Completeness
       * Validates: Requirements 2.1, 2.5
       * 
       * For any sprint with a report, the correct metric values should be displayed
       */
      fc.assert(
        fc.property(
          sprintArbitrary.filter(s => s.report !== undefined),
          fc.uuid(),
          (sprint, releaseId) => {
            const { container, unmount } = renderWithRouter(<SprintMetricsCard sprint={sprint} releaseId={releaseId} />)
            
            try {
              const report = sprint.report!
              
              // Check Avg DQS is displayed
              expect(container.textContent).toContain(report.avgDqs.toFixed(1))
              
              // Check total commits is displayed
              expect(container.textContent).toContain(report.totalCommits.toString())
              
              // Velocity should be displayed (commits per day)
              const start = new Date(sprint.startDate)
              const end = new Date(sprint.endDate)
              const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
              const expectedVelocity = (report.totalCommits / days).toFixed(1)
              
              expect(container.textContent).toContain(expectedVelocity)
              expect(container.textContent).toContain('per day')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display commit breakdown when sprint has commits', () => {
      /**
       * Feature: frontend-pages-completion, Property 8: Sprint Display Completeness
       * Validates: Requirements 2.1, 2.5
       * 
       * For any sprint with commits, the commit breakdown section should be displayed
       */
      fc.assert(
        fc.property(
          sprintArbitrary.filter(s => s.report !== undefined && s.report.totalCommits > 0),
          fc.uuid(),
          (sprint, releaseId) => {
            const { container, unmount } = renderWithRouter(<SprintMetricsCard sprint={sprint} releaseId={releaseId} />)
            
            try {
              const report = sprint.report!
              
              // Commit breakdown section should be present
              expect(container.textContent).toContain('Commit Breakdown')
              
              // Check that commit counts are displayed
              if (report.featureCommits > 0) {
                expect(container.textContent).toContain('Feature')
                expect(container.textContent).toContain(report.featureCommits.toString())
              }
              
              if (report.bugfixCommits > 0) {
                expect(container.textContent).toContain('Bugfix')
                expect(container.textContent).toContain(report.bugfixCommits.toString())
              }
              
              // Other commits (Refactor) should be displayed if there are any
              const otherCommits = report.totalCommits - report.featureCommits - report.bugfixCommits
              if (otherCommits > 0) {
                expect(container.textContent).toContain('Refactor')
                expect(container.textContent).toContain(otherCommits.toString())
              }
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display bug metrics when bugs exist', () => {
      /**
       * Feature: frontend-pages-completion, Property 8: Sprint Display Completeness
       * Validates: Requirements 2.1, 2.5
       * 
       * For any sprint with bugs introduced or fixed, the bug metrics should be displayed
       */
      fc.assert(
        fc.property(
          sprintArbitrary.filter(s => 
            s.report !== undefined && 
            (s.report.bugsIntroduced > 0 || s.report.bugsFixed > 0)
          ),
          fc.uuid(),
          (sprint, releaseId) => {
            const { container, unmount } = renderWithRouter(<SprintMetricsCard sprint={sprint} releaseId={releaseId} />)
            
            try {
              const report = sprint.report!
              
              // Bug section should be present
              expect(container.textContent).toContain('Bugs')
              expect(container.textContent).toContain('Introduced:')
              expect(container.textContent).toContain('Fixed:')
              expect(container.textContent).toContain(report.bugsIntroduced.toString())
              expect(container.textContent).toContain(report.bugsFixed.toString())
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not display bug metrics when no bugs exist', () => {
      /**
       * Feature: frontend-pages-completion, Property 8: Sprint Display Completeness
       * Validates: Requirements 2.1, 2.5
       * 
       * For any sprint with no bugs, the bug metrics section should not be displayed
       */
      fc.assert(
        fc.property(
          sprintArbitrary.filter(s => 
            s.report !== undefined && 
            s.report.bugsIntroduced === 0 && 
            s.report.bugsFixed === 0
          ),
          fc.uuid(),
          (sprint, releaseId) => {
            const { container, unmount } = renderWithRouter(<SprintMetricsCard sprint={sprint} releaseId={releaseId} />)
            
            try {
              // Bug section should not be present (check for the specific "Bugs" heading with icon)
              const bugsText = container.textContent || ''
              const hasBugsSection = bugsText.includes('BugsIntroduced:') || bugsText.includes('Bugs Introduced:')
              expect(hasBugsSection).toBe(false)
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display DQS trend chart section for any sprint with report', () => {
      /**
       * Feature: frontend-pages-completion, Property 8: Sprint Display Completeness
       * Validates: Requirements 2.1, 2.5
       * 
       * For any sprint with a report, the DQS trend chart section should be displayed
       */
      fc.assert(
        fc.property(
          sprintArbitrary.filter(s => s.report !== undefined),
          fc.uuid(),
          (sprint, releaseId) => {
            const { container, unmount } = renderWithRouter(<SprintMetricsCard sprint={sprint} releaseId={releaseId} />)
            
            try {
              // DQS Trend section should be present
              expect(container.textContent).toContain('DQS Trend')
            } finally {
              unmount()
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle sprints without report data gracefully', () => {
      /**
       * Feature: frontend-pages-completion, Property 8: Sprint Display Completeness
       * Validates: Requirements 2.1, 2.5
       * 
       * For any sprint without a report, the component should still display basic information
       */
      fc.assert(
        fc.property(
          sprintArbitrary.filter(s => s.report === undefined),
          fc.uuid(),
          (sprint, releaseId) => {
            const { container, unmount } = renderWithRouter(<SprintMetricsCard sprint={sprint} releaseId={releaseId} />)
            
            try {
              // Basic information should still be displayed
              expect(container.textContent).toContain(sprint.name)
              expect(container.textContent).toContain(sprint.status)
              expect(container.textContent).toContain('Avg DQS')
              expect(container.textContent).toContain('Commits')
              expect(container.textContent).toContain('Velocity')
              
              // Should display 0 for metrics
              expect(container.textContent).toContain('0.0') // Avg DQS
              expect(container.textContent).toContain('0') // Commits
              
              // Navigation link should still be present
              const link = container.querySelector(`a[href="/sprints/${sprint.id}"]`)
              expect(link).toBeInTheDocument()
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
