import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { calculateAggregatedMetrics } from './releaseMetrics'
import type { Sprint, SprintReport, Team } from '@/types'

/**
 * Property-Based Tests for Release Metrics Calculation
 * Feature: frontend-pages-completion
 */

// Arbitraries for generating test data
const teamArbitrary: fc.Arbitrary<Team> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 3, maxLength: 30 }).map(s => s.trim() || 'Team'),
  organizationId: fc.uuid(),
  memberCount: fc.integer({ min: 1, max: 50 }),
  avgDqs: fc.float({ min: 0, max: 100, noNaN: true }),
  createdAt: fc.integer({ min: new Date('2020-01-01').getTime(), max: new Date('2024-10-01').getTime() }).map(ts => new Date(ts).toISOString()),
})

const sprintReportArbitrary: fc.Arbitrary<SprintReport> = fc.record({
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
  status: fc.constantFrom('PLANNED', 'ACTIVE', 'COMPLETED'),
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

describe('Property-Based Tests: Release Metrics Calculation', () => {
  describe('Property 10: Aggregated Metrics Calculation', () => {
    it('should calculate total commits as sum of all sprint commits', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with sprint data, total commits should equal the sum of
       * totalCommits from all sprint reports
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary.filter(s => s.report !== undefined), { minLength: 1, maxLength: 10 }),
          (sprints) => {
            const result = calculateAggregatedMetrics(sprints)
            
            // Calculate expected total commits
            const expectedTotal = sprints.reduce((sum, sprint) => {
              return sum + (sprint.report?.totalCommits || 0)
            }, 0)
            
            expect(result.totalCommits).toBe(expectedTotal)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should calculate average DQS as arithmetic mean across all sprints', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with sprint data, average DQS should be the arithmetic mean
       * of avgDqs values from all sprint reports
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary.filter(s => s.report !== undefined), { minLength: 1, maxLength: 10 }),
          (sprints) => {
            const result = calculateAggregatedMetrics(sprints)
            
            // Calculate expected average DQS
            const dqsSum = sprints.reduce((sum, sprint) => {
              return sum + (sprint.report?.avgDqs || 0)
            }, 0)
            const expectedAvgDqs = dqsSum / sprints.length
            
            // Use toBeCloseTo for floating point comparison
            expect(result.avgDqs).toBeCloseTo(expectedAvgDqs, 10)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should calculate open bugs as sum of (bugsIntroduced - bugsFixed) across all sprints', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with sprint data, open bugs should be calculated as the sum of
       * (bugsIntroduced - bugsFixed) across all sprint reports
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary.filter(s => s.report !== undefined), { minLength: 1, maxLength: 10 }),
          (sprints) => {
            const result = calculateAggregatedMetrics(sprints)
            
            // Calculate expected open bugs
            const expectedOpenBugs = sprints.reduce((sum, sprint) => {
              const introduced = sprint.report?.bugsIntroduced || 0
              const fixed = sprint.report?.bugsFixed || 0
              return sum + (introduced - fixed)
            }, 0)
            
            // Open bugs should never be negative (clamped to 0)
            expect(result.openBugs).toBe(Math.max(0, expectedOpenBugs))
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should ensure open bugs count is never negative', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with sprint data, open bugs count should never be negative,
       * even when more bugs are fixed than introduced
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary.filter(s => s.report !== undefined), { minLength: 1, maxLength: 10 }),
          (sprints) => {
            const result = calculateAggregatedMetrics(sprints)
            
            // Open bugs should always be >= 0
            expect(result.openBugs).toBeGreaterThanOrEqual(0)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should calculate average coverage as arithmetic mean across all sprints', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with sprint data, average coverage should be the arithmetic mean
       * of avgCoverage values from all sprint reports
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary.filter(s => s.report !== undefined), { minLength: 1, maxLength: 10 }),
          (sprints) => {
            const result = calculateAggregatedMetrics(sprints)
            
            // Calculate expected average coverage
            const coverageSum = sprints.reduce((sum, sprint) => {
              return sum + (sprint.report?.avgCoverage || 0)
            }, 0)
            const expectedAvgCoverage = coverageSum / sprints.length
            
            // Use toBeCloseTo for floating point comparison
            expect(result.avgCoverage).toBeCloseTo(expectedAvgCoverage, 10)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should return zero values when no sprints have reports', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release where no sprints have reports, all aggregated metrics
       * should be zero
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary.filter(s => s.report === undefined), { minLength: 1, maxLength: 10 }),
          (sprints) => {
            const result = calculateAggregatedMetrics(sprints)
            
            expect(result.totalCommits).toBe(0)
            expect(result.avgDqs).toBe(0)
            expect(result.openBugs).toBe(0)
            expect(result.avgCoverage).toBe(0)
            expect(result.testsPassRate).toBe(0)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should return zero values when sprint array is empty', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with no sprints, all aggregated metrics should be zero
       */
      const result = calculateAggregatedMetrics([])
      
      expect(result.totalCommits).toBe(0)
      expect(result.avgDqs).toBe(0)
      expect(result.openBugs).toBe(0)
      expect(result.avgCoverage).toBe(0)
      expect(result.testsPassRate).toBe(0)
    })

    it('should only include sprints with reports in calculations', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with mixed sprints (some with reports, some without),
       * only sprints with reports should be included in metric calculations
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary.filter(s => s.report !== undefined), { minLength: 1, maxLength: 5 }),
          fc.array(sprintArbitrary.filter(s => s.report === undefined), { minLength: 1, maxLength: 5 }),
          (sprintsWithReports, sprintsWithoutReports) => {
            const allSprints = [...sprintsWithReports, ...sprintsWithoutReports]
            const result = calculateAggregatedMetrics(allSprints)
            
            // Calculate expected values using only sprints with reports
            const expectedTotal = sprintsWithReports.reduce((sum, sprint) => {
              return sum + (sprint.report?.totalCommits || 0)
            }, 0)
            
            const dqsSum = sprintsWithReports.reduce((sum, sprint) => {
              return sum + (sprint.report?.avgDqs || 0)
            }, 0)
            const expectedAvgDqs = dqsSum / sprintsWithReports.length
            
            expect(result.totalCommits).toBe(expectedTotal)
            expect(result.avgDqs).toBeCloseTo(expectedAvgDqs, 10)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle sprints with zero values correctly', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with sprints that have zero values in their reports,
       * calculations should still be correct
       */
      fc.assert(
        fc.property(
          fc.array(
            sprintArbitrary.chain(sprint => {
              if (sprint.report) {
                return fc.constant({
                  ...sprint,
                  report: {
                    ...sprint.report,
                    totalCommits: 0,
                    featureCommits: 0,
                    bugfixCommits: 0,
                    bugsIntroduced: 0,
                    bugsFixed: 0,
                    avgDqs: 0,
                    avgCoverage: 0,
                  }
                })
              }
              return fc.constant(sprint)
            }),
            { minLength: 1, maxLength: 5 }
          ),
          (sprints) => {
            const sprintsWithReports = sprints.filter(s => s.report !== undefined)
            
            if (sprintsWithReports.length === 0) {
              return // Skip if no sprints have reports
            }
            
            const result = calculateAggregatedMetrics(sprints)
            
            expect(result.totalCommits).toBe(0)
            expect(result.avgDqs).toBe(0)
            expect(result.openBugs).toBe(0)
            expect(result.avgCoverage).toBe(0)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should calculate correct metrics for single sprint', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with a single sprint, aggregated metrics should match
       * the sprint's report values exactly (except open bugs which may be clamped)
       */
      fc.assert(
        fc.property(
          sprintArbitrary.filter(s => s.report !== undefined),
          (sprint) => {
            const result = calculateAggregatedMetrics([sprint])
            
            const report = sprint.report!
            
            expect(result.totalCommits).toBe(report.totalCommits)
            expect(result.avgDqs).toBe(report.avgDqs)
            expect(result.avgCoverage).toBe(report.avgCoverage)
            
            // Open bugs should be max(0, introduced - fixed)
            const expectedOpenBugs = Math.max(0, report.bugsIntroduced - report.bugsFixed)
            expect(result.openBugs).toBe(expectedOpenBugs)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should maintain metric value ranges within valid bounds', () => {
      /**
       * Feature: frontend-pages-completion, Property 10: Aggregated Metrics Calculation
       * Validates: Requirements 2.3
       * 
       * For any release with sprint data, all calculated metrics should be within
       * valid ranges (non-negative, percentages 0-100)
       */
      fc.assert(
        fc.property(
          fc.array(sprintArbitrary, { minLength: 0, maxLength: 10 }),
          (sprints) => {
            const result = calculateAggregatedMetrics(sprints)
            
            // All metrics should be non-negative
            expect(result.totalCommits).toBeGreaterThanOrEqual(0)
            expect(result.avgDqs).toBeGreaterThanOrEqual(0)
            expect(result.openBugs).toBeGreaterThanOrEqual(0)
            expect(result.avgCoverage).toBeGreaterThanOrEqual(0)
            expect(result.testsPassRate).toBeGreaterThanOrEqual(0)
            
            // Percentage values should be <= 100
            expect(result.avgDqs).toBeLessThanOrEqual(100)
            expect(result.avgCoverage).toBeLessThanOrEqual(100)
            expect(result.testsPassRate).toBeLessThanOrEqual(100)
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
