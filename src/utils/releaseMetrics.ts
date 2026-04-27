import type { Sprint } from '@/types'

/**
 * Aggregated metrics calculated from sprint data
 */
export interface AggregatedReleaseMetrics {
  totalCommits: number
  avgDqs: number
  openBugs: number
  avgCoverage: number
  testsPassRate: number
}

/**
 * Calculate aggregated metrics from sprint data
 * 
 * @param sprints - Array of sprints associated with a release
 * @returns Aggregated metrics calculated from sprint reports
 */
export function calculateAggregatedMetrics(sprints: Sprint[]): AggregatedReleaseMetrics {
  // Filter sprints that have reports
  const sprintsWithReports = sprints.filter(sprint => sprint.report !== undefined)
  
  // If no sprints have reports, return zero values
  if (sprintsWithReports.length === 0) {
    return {
      totalCommits: 0,
      avgDqs: 0,
      openBugs: 0,
      avgCoverage: 0,
      testsPassRate: 0
    }
  }

  // Calculate total commits by summing all sprint commits
  const totalCommits = sprintsWithReports.reduce(
    (sum, sprint) => sum + (sprint.report!.totalCommits || 0),
    0
  )

  // Calculate average DQS across all sprints
  const avgDqs = sprintsWithReports.reduce(
    (sum, sprint) => sum + (sprint.report!.avgDqs || 0),
    0
  ) / sprintsWithReports.length

  // Calculate open bugs (bugs introduced minus bugs fixed)
  const openBugs = sprintsWithReports.reduce(
    (sum, sprint) => {
      const introduced = sprint.report!.bugsIntroduced || 0
      const fixed = sprint.report!.bugsFixed || 0
      return sum + (introduced - fixed)
    },
    0
  )

  // Calculate average coverage across all sprints
  const avgCoverage = sprintsWithReports.reduce(
    (sum, sprint) => sum + (sprint.report!.avgCoverage || 0),
    0
  ) / sprintsWithReports.length

  // For testsPassRate, we'll use avgCoverage as a proxy since it's not in SprintReport
  // In a real scenario, this would come from test execution data
  const testsPassRate = avgCoverage

  return {
    totalCommits,
    avgDqs,
    openBugs: Math.max(0, openBugs), // Ensure non-negative
    avgCoverage,
    testsPassRate
  }
}
