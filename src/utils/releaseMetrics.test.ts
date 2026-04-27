import { describe, it, expect } from 'vitest'
import { calculateAggregatedMetrics } from './releaseMetrics'
import type { Sprint, Team } from '@/types'

// Helper to create a mock team
const createMockTeam = (): Team => ({
  id: 'team1',
  name: 'Team A',
  organizationId: 'org1',
  createdAt: '2024-01-01',
  memberCount: 5,
  avgDqs: 80
})

describe('calculateAggregatedMetrics', () => {
  it('should return zero values when no sprints are provided', () => {
    const result = calculateAggregatedMetrics([])
    
    expect(result).toEqual({
      totalCommits: 0,
      avgDqs: 0,
      openBugs: 0,
      avgCoverage: 0,
      testsPassRate: 0
    })
  })

  it('should return zero values when sprints have no reports', () => {
    const sprints: Sprint[] = [
      {
        id: '1',
        name: 'Sprint 1',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-01',
        endDate: '2024-01-14',
        status: 'COMPLETED'
      }
    ]
    
    const result = calculateAggregatedMetrics(sprints)
    
    expect(result).toEqual({
      totalCommits: 0,
      avgDqs: 0,
      openBugs: 0,
      avgCoverage: 0,
      testsPassRate: 0
    })
  })

  it('should calculate total commits from single sprint', () => {
    const sprints: Sprint[] = [
      {
        id: '1',
        name: 'Sprint 1',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-01',
        endDate: '2024-01-14',
        status: 'COMPLETED',
        report: {
          id: 'report1',
          sprintId: '1',
          totalCommits: 50,
          featureCommits: 30,
          bugfixCommits: 20,
          bugsIntroduced: 5,
          bugsFixed: 3,
          avgDqs: 85.5,
          avgCoverage: 78.2,
          generatedAt: '2024-01-14'
        }
      }
    ]
    
    const result = calculateAggregatedMetrics(sprints)
    
    expect(result.totalCommits).toBe(50)
    expect(result.avgDqs).toBe(85.5)
    expect(result.openBugs).toBe(2) // 5 introduced - 3 fixed
    expect(result.avgCoverage).toBe(78.2)
  })

  it('should calculate aggregated metrics from multiple sprints', () => {
    const sprints: Sprint[] = [
      {
        id: '1',
        name: 'Sprint 1',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-01',
        endDate: '2024-01-14',
        status: 'COMPLETED',
        report: {
          id: 'report1',
          sprintId: '1',
          totalCommits: 50,
          featureCommits: 30,
          bugfixCommits: 20,
          bugsIntroduced: 5,
          bugsFixed: 3,
          avgDqs: 80,
          avgCoverage: 75,
          generatedAt: '2024-01-14'
        }
      },
      {
        id: '2',
        name: 'Sprint 2',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-15',
        endDate: '2024-01-28',
        status: 'COMPLETED',
        report: {
          id: 'report2',
          sprintId: '2',
          totalCommits: 30,
          featureCommits: 20,
          bugfixCommits: 10,
          bugsIntroduced: 3,
          bugsFixed: 4,
          avgDqs: 90,
          avgCoverage: 85,
          generatedAt: '2024-01-28'
        }
      }
    ]
    
    const result = calculateAggregatedMetrics(sprints)
    
    expect(result.totalCommits).toBe(80) // 50 + 30
    expect(result.avgDqs).toBe(85) // (80 + 90) / 2
    expect(result.openBugs).toBe(1) // (5-3) + (3-4) = 2 + (-1) = 1
    expect(result.avgCoverage).toBe(80) // (75 + 85) / 2
  })

  it('should handle sprints with zero bugs fixed resulting in positive open bugs', () => {
    const sprints: Sprint[] = [
      {
        id: '1',
        name: 'Sprint 1',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-01',
        endDate: '2024-01-14',
        status: 'COMPLETED',
        report: {
          id: 'report1',
          sprintId: '1',
          totalCommits: 50,
          featureCommits: 30,
          bugfixCommits: 20,
          bugsIntroduced: 10,
          bugsFixed: 0,
          avgDqs: 85.5,
          avgCoverage: 78.2,
          generatedAt: '2024-01-14'
        }
      }
    ]
    
    const result = calculateAggregatedMetrics(sprints)
    
    expect(result.openBugs).toBe(10)
  })

  it('should ensure open bugs count is non-negative', () => {
    const sprints: Sprint[] = [
      {
        id: '1',
        name: 'Sprint 1',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-01',
        endDate: '2024-01-14',
        status: 'COMPLETED',
        report: {
          id: 'report1',
          sprintId: '1',
          totalCommits: 50,
          featureCommits: 30,
          bugfixCommits: 20,
          bugsIntroduced: 2,
          bugsFixed: 10,
          avgDqs: 85.5,
          avgCoverage: 78.2,
          generatedAt: '2024-01-14'
        }
      }
    ]
    
    const result = calculateAggregatedMetrics(sprints)
    
    expect(result.openBugs).toBe(0) // Should be 0, not -8
  })

  it('should handle mixed sprints with and without reports', () => {
    const sprints: Sprint[] = [
      {
        id: '1',
        name: 'Sprint 1',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-01',
        endDate: '2024-01-14',
        status: 'COMPLETED',
        report: {
          id: 'report1',
          sprintId: '1',
          totalCommits: 50,
          featureCommits: 30,
          bugfixCommits: 20,
          bugsIntroduced: 5,
          bugsFixed: 3,
          avgDqs: 80,
          avgCoverage: 75,
          generatedAt: '2024-01-14'
        }
      },
      {
        id: '2',
        name: 'Sprint 2',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-15',
        endDate: '2024-01-28',
        status: 'ACTIVE'
        // No report
      }
    ]
    
    const result = calculateAggregatedMetrics(sprints)
    
    // Should only calculate from Sprint 1
    expect(result.totalCommits).toBe(50)
    expect(result.avgDqs).toBe(80)
    expect(result.openBugs).toBe(2)
  })

  it('should handle undefined values in sprint reports', () => {
    const sprints: Sprint[] = [
      {
        id: '1',
        name: 'Sprint 1',
        teamId: 'team1',
        team: createMockTeam(),
        startDate: '2024-01-01',
        endDate: '2024-01-14',
        status: 'COMPLETED',
        report: {
          id: 'report1',
          sprintId: '1',
          totalCommits: 0,
          featureCommits: 0,
          bugfixCommits: 0,
          bugsIntroduced: 0,
          bugsFixed: 0,
          avgDqs: 0,
          avgCoverage: 0,
          generatedAt: '2024-01-14'
        }
      }
    ]
    
    const result = calculateAggregatedMetrics(sprints)
    
    expect(result.totalCommits).toBe(0)
    expect(result.avgDqs).toBe(0)
    expect(result.openBugs).toBe(0)
  })
})
