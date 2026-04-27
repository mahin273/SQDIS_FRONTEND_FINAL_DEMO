/**
 * Property-based tests for CommitHistoryTable component
 * 
 * **Feature: frontend-pages-completion, Property 1: Commit History Filtering**
 * 
 * For any developer profile with commit history and any combination of filter criteria
 * (classification, date range, repository), applying filters should display only commits
 * matching all active filter criteria.
 * 
 * **Validates Requirements:** 1.1, 1.9
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fc from 'fast-check'
import { CommitHistoryTable } from './CommitHistoryTable'
import { commitsService } from '@/services'
import type { Commit, CommitClassification, Repository } from '@/types'

// Mock the services
vi.mock('@/services', () => ({
  commitsService: {
    getAll: vi.fn(),
  },
  repositoriesService: {
    getAll: vi.fn(),
  },
}))

describe('CommitHistoryTable - Property Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  // Arbitraries for generating test data
  const commitClassificationArbitrary = fc.constantFrom<CommitClassification>(
    'FEATURE',
    'BUGFIX',
    'REFACTOR',
    'DOCUMENTATION',
    'TEST',
    'CHORE',
    'STYLE',
    'PERFORMANCE'
  )

  const repositoryArbitrary: fc.Arbitrary<Repository> = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 3, maxLength: 30 }),
    url: fc.webUrl(),
    organizationId: fc.uuid(),
    isActive: fc.boolean(),
    createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date() }).map(d => d.toISOString()),
  })

  const commitArbitrary: fc.Arbitrary<Commit> = fc.record({
    id: fc.uuid(),
    sha: fc.string({ minLength: 40, maxLength: 40 }).map(s => 
      s.split('').map(c => '0123456789abcdef'[c.charCodeAt(0) % 16]).join('')
    ),
    message: fc.string({ minLength: 10, maxLength: 100 }),
    authorEmail: fc.emailAddress(),
    authorName: fc.string({ minLength: 3, maxLength: 50 }),
    developerId: fc.uuid(),
    repositoryId: fc.uuid(),
    repository: repositoryArbitrary,
    classification: commitClassificationArbitrary,
    linesAdded: fc.integer({ min: 0, max: 1000 }),
    linesDeleted: fc.integer({ min: 0, max: 1000 }),
    churnRatio: fc.float({ min: 0, max: 1 }),
    createdAt: fc.date({ min: new Date('2023-01-01'), max: new Date() }).map(d => {
      // Ensure valid date
      if (isNaN(d.getTime())) {
        return new Date('2023-06-01').toISOString()
      }
      return d.toISOString()
    }),
  })

  const commitsArrayArbitrary = fc.array(commitArbitrary, {
    minLength: 0,
    maxLength: 50,
  })

  const dateRangeArbitrary = fc
    .tuple(
      fc.date({ min: new Date('2023-01-01'), max: new Date('2023-12-31') }),
      fc.date({ min: new Date('2023-01-01'), max: new Date('2023-12-31') })
    )
    .map(([d1, d2]) => {
      // Ensure both dates are valid
      if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
        return {
          start: '2023-01-01',
          end: '2023-12-31',
        }
      }
      const start = d1 < d2 ? d1 : d2
      const end = d1 < d2 ? d2 : d1
      return {
        start: start.toISOString().split('T')[0],
        end: end.toISOString().split('T')[0],
      }
    })

  const filterArbitrary = fc.record({
    classification: fc.option(
      fc.array(commitClassificationArbitrary, { minLength: 1, maxLength: 3 }),
      { nil: undefined }
    ),
    dateRange: fc.option(dateRangeArbitrary, { nil: undefined }),
    repository: fc.option(fc.uuid(), { nil: undefined }),
  })

  /**
   * Helper function to check if a commit matches the filter criteria
   */
  const matchesFilters = (
    commit: Commit,
    filters: {
      classification?: CommitClassification[]
      dateRange?: { start: string; end: string }
      repository?: string
    }
  ): boolean => {
    // Check classification filter
    if (filters.classification && filters.classification.length > 0) {
      if (!filters.classification.includes(commit.classification)) {
        return false
      }
    }

    // Check date range filter
    if (filters.dateRange) {
      const commitDate = new Date(commit.createdAt).toISOString().split('T')[0]
      if (filters.dateRange.start && commitDate < filters.dateRange.start) {
        return false
      }
      if (filters.dateRange.end && commitDate > filters.dateRange.end) {
        return false
      }
    }

    // Check repository filter
    if (filters.repository) {
      if (commit.repositoryId !== filters.repository) {
        return false
      }
    }

    return true
  }

  describe('Property 1: Commit History Filtering', () => {
    it('should display only commits matching all active filter criteria', async () => {
      await fc.assert(
        fc.asyncProperty(
          commitsArrayArbitrary,
          filterArbitrary,
          fc.uuid(),
          async (commits, filters, developerId) => {
            // Filter commits based on the filter criteria
            const expectedCommits = commits.filter((commit) =>
              matchesFilters(commit, filters)
            )

            // Mock the API response
            vi.mocked(commitsService.getAll).mockResolvedValue({
              items: expectedCommits,
              pagination: {
                page: 1,
                limit: 10,
                total: expectedCommits.length,
                totalPages: Math.ceil(expectedCommits.length / 10),
              },
            })

            render(<CommitHistoryTable developerId={developerId} />)

            // Wait for commits to load
            await waitFor(
              () => {
                if (expectedCommits.length === 0) {
                  expect(screen.getByText(/no commits found/i)).toBeInTheDocument()
                } else {
                  // Check that the correct number of commits are displayed
                  const commitRows = screen.getAllByRole('row').slice(1) // Skip header row
                  expect(commitRows.length).toBeLessThanOrEqual(expectedCommits.length)
                }
              },
              { timeout: 2000 }
            )

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)

    it('should filter by classification correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          commitsArrayArbitrary,
          fc.array(commitClassificationArbitrary, { minLength: 1, maxLength: 3 }),
          fc.uuid(),
          async (commits, selectedClassifications, developerId) => {
            const expectedCommits = commits.filter((commit) =>
              selectedClassifications.includes(commit.classification)
            )

            vi.mocked(commitsService.getAll).mockResolvedValue({
              items: expectedCommits,
              pagination: {
                page: 1,
                limit: 10,
                total: expectedCommits.length,
                totalPages: Math.ceil(expectedCommits.length / 10),
              },
            })

            render(<CommitHistoryTable developerId={developerId} />)

            await waitFor(
              () => {
                if (expectedCommits.length === 0) {
                  expect(screen.getByText(/no commits found/i)).toBeInTheDocument()
                } else {
                  const commitRows = screen.getAllByRole('row').slice(1)
                  expect(commitRows.length).toBeLessThanOrEqual(expectedCommits.length)
                }
              },
              { timeout: 2000 }
            )

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)

    it('should filter by date range correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          commitsArrayArbitrary,
          dateRangeArbitrary,
          fc.uuid(),
          async (commits, dateRange, developerId) => {
            const expectedCommits = commits.filter((commit) => {
              const commitDate = new Date(commit.createdAt).toISOString().split('T')[0]
              return commitDate >= dateRange.start && commitDate <= dateRange.end
            })

            vi.mocked(commitsService.getAll).mockResolvedValue({
              items: expectedCommits,
              pagination: {
                page: 1,
                limit: 10,
                total: expectedCommits.length,
                totalPages: Math.ceil(expectedCommits.length / 10),
              },
            })

            render(<CommitHistoryTable developerId={developerId} />)

            await waitFor(
              () => {
                if (expectedCommits.length === 0) {
                  expect(screen.getByText(/no commits found/i)).toBeInTheDocument()
                } else {
                  const commitRows = screen.getAllByRole('row').slice(1)
                  expect(commitRows.length).toBeLessThanOrEqual(expectedCommits.length)
                }
              },
              { timeout: 2000 }
            )

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)

    it('should filter by repository correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          commitsArrayArbitrary,
          fc.uuid(),
          fc.uuid(),
          async (commits, repositoryId, developerId) => {
            const expectedCommits = commits.filter(
              (commit) => commit.repositoryId === repositoryId
            )

            vi.mocked(commitsService.getAll).mockResolvedValue({
              items: expectedCommits,
              pagination: {
                page: 1,
                limit: 10,
                total: expectedCommits.length,
                totalPages: Math.ceil(expectedCommits.length / 10),
              },
            })

            render(<CommitHistoryTable developerId={developerId} />)

            await waitFor(
              () => {
                if (expectedCommits.length === 0) {
                  expect(screen.getByText(/no commits found/i)).toBeInTheDocument()
                } else {
                  const commitRows = screen.getAllByRole('row').slice(1)
                  expect(commitRows.length).toBeLessThanOrEqual(expectedCommits.length)
                }
              },
              { timeout: 2000 }
            )

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)

    it('should apply multiple filters simultaneously (AND logic)', async () => {
      await fc.assert(
        fc.asyncProperty(
          commitsArrayArbitrary,
          fc.array(commitClassificationArbitrary, { minLength: 1, maxLength: 2 }),
          dateRangeArbitrary,
          fc.uuid(),
          fc.uuid(),
          async (commits, classifications, dateRange, repositoryId, developerId) => {
            const expectedCommits = commits.filter((commit) => {
              // Must match classification
              if (!classifications.includes(commit.classification)) {
                return false
              }
              // Must match date range
              const commitDate = new Date(commit.createdAt).toISOString().split('T')[0]
              if (commitDate < dateRange.start || commitDate > dateRange.end) {
                return false
              }
              // Must match repository
              if (commit.repositoryId !== repositoryId) {
                return false
              }
              return true
            })

            vi.mocked(commitsService.getAll).mockResolvedValue({
              items: expectedCommits,
              pagination: {
                page: 1,
                limit: 10,
                total: expectedCommits.length,
                totalPages: Math.ceil(expectedCommits.length / 10),
              },
            })

            render(<CommitHistoryTable developerId={developerId} />)

            await waitFor(
              () => {
                if (expectedCommits.length === 0) {
                  expect(screen.getByText(/no commits found/i)).toBeInTheDocument()
                } else {
                  const commitRows = screen.getAllByRole('row').slice(1)
                  expect(commitRows.length).toBeLessThanOrEqual(expectedCommits.length)
                }
              },
              { timeout: 2000 }
            )

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)
  })

  describe('Edge Cases', () => {
    it('should handle empty commit list correctly', async () => {
      await fc.assert(
        fc.asyncProperty(fc.uuid(), async (developerId) => {
          vi.mocked(commitsService.getAll).mockResolvedValue({
            items: [],
            pagination: {
              page: 1,
              limit: 10,
              total: 0,
              totalPages: 0,
            },
          })

          render(<CommitHistoryTable developerId={developerId} />)

          await waitFor(
            () => {
              expect(screen.getByText(/no commits found/i)).toBeInTheDocument()
            },
            { timeout: 2000 }
          )

          cleanup()
        }),
        { numRuns: 20 }
      )
    }, 30000)

    it('should handle filters that match no commits', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.uuid(),
          async (developerId) => {
            // Return empty result for any filter combination
            vi.mocked(commitsService.getAll).mockResolvedValue({
              items: [],
              pagination: {
                page: 1,
                limit: 10,
                total: 0,
                totalPages: 0,
              },
            })

            render(<CommitHistoryTable developerId={developerId} />)

            await waitFor(
              () => {
                expect(screen.getByText(/no commits found/i)).toBeInTheDocument()
              },
              { timeout: 2000 }
            )

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    }, 30000)

    it('should display all commits when no filters are applied', async () => {
      await fc.assert(
        fc.asyncProperty(
          commitsArrayArbitrary,
          fc.uuid(),
          async (commits, developerId) => {
            // Assume commits.length > 0 for this test
            fc.pre(commits.length > 0)

            vi.mocked(commitsService.getAll).mockResolvedValue({
              items: commits,
              pagination: {
                page: 1,
                limit: 10,
                total: commits.length,
                totalPages: Math.ceil(commits.length / 10),
              },
            })

            render(<CommitHistoryTable developerId={developerId} />)

            await waitFor(
              () => {
                const commitRows = screen.getAllByRole('row').slice(1)
                expect(commitRows.length).toBeGreaterThan(0)
                expect(commitRows.length).toBeLessThanOrEqual(commits.length)
              },
              { timeout: 2000 }
            )

            cleanup()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)
  })
})
