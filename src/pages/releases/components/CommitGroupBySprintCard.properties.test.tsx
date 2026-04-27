import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import fc from 'fast-check'
import { CommitGroupBySprintCard } from './CommitGroupBySprintCard'
import type { Sprint, Commit } from '@/types'

/**
 * Property-Based Tests for CommitGroupBySprintCard
 * Feature: frontend-pages-completion
 */

describe('CommitGroupBySprintCard Property Tests', () => {
  describe('Property 11: Commit Grouping by Sprint', () => {
    /**
     * **Feature: frontend-pages-completion, Property 11: Commit Grouping by Sprint**
     * **Validates: Requirements 2.4**
     * 
     * For any release with commits, commits should be grouped by their associated sprint
     * with classification badges displayed.
     */
    it('should group commits by sprint based on commit date falling within sprint date range', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 5 }), // Number of sprints
          fc.integer({ min: 1, max: 10 }), // Number of commits per sprint
          fc.uuid(),
          (numSprints, commitsPerSprint, releaseId) => {
            // Create non-overlapping sprints
            const sprints: Sprint[] = []
            for (let i = 0; i < numSprints; i++) {
              const startDate = new Date(2024, i, 1)
              const endDate = new Date(2024, i, 28)
              
              sprints.push({
                id: `sprint-${i}`,
                name: `Sprint ${i + 1}`,
                teamId: 'team-1',
                team: {
                  id: 'team-1',
                  name: 'Team 1',
                  description: undefined,
                  organizationId: 'org-1',
                  leadId: undefined,
                  lead: undefined,
                  memberCount: 5,
                  avgDqs: 75,
                  createdAt: new Date().toISOString(),
                },
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                status: 'ACTIVE',
                report: undefined,
              })
            }

            // Create commits that fall within each sprint
            const commits: Commit[] = []
            sprints.forEach((sprint, sprintIndex) => {
              for (let i = 0; i < commitsPerSprint; i++) {
                const commitDate = new Date(2024, sprintIndex, 10 + i)
                commits.push({
                  id: `commit-${sprintIndex}-${i}`,
                  sha: `${sprintIndex}${i}`.padEnd(40, '0'),
                  message: `Commit ${i} for ${sprint.name}`,
                  authorEmail: 'test@example.com',
                  authorName: 'Test Author',
                  developerId: undefined,
                  developer: undefined,
                  repositoryId: 'repo-1',
                  repository: {
                    id: 'repo-1',
                    name: 'test-repo',
                    fullName: 'org/test-repo',
                    url: undefined,
                    isEnabled: true,
                    isPrivate: undefined,
                    defaultBranch: undefined,
                    lastSyncAt: undefined,
                  },
                  classification: ['FEATURE', 'BUGFIX', 'REFACTOR', 'TEST'][i % 4] as any,
                  linesAdded: 10 + i,
                  linesDeleted: 5 + i,
                  churnRatio: 0.5,
                  createdAt: commitDate.toISOString(),
                })
              }
            })

            const { container, unmount } = render(
              <CommitGroupBySprintCard
                releaseId={releaseId}
                sprints={sprints}
                commits={commits}
              />
            )

            // Verify that each sprint group is displayed
            sprints.forEach(sprint => {
              expect(container.textContent).toContain(sprint.name)
            })

            // Verify total commits count
            const totalCommits = numSprints * commitsPerSprint
            expect(container.textContent).toContain(`${totalCommits} total commits`)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display classification badges for grouped commits', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (releaseId) => {
            const sprint: Sprint = {
              id: 'sprint-1',
              name: 'Sprint 1',
              teamId: 'team-1',
              team: {
                id: 'team-1',
                name: 'Team 1',
                description: undefined,
                organizationId: 'org-1',
                leadId: undefined,
                lead: undefined,
                memberCount: 5,
                avgDqs: 75,
                createdAt: new Date().toISOString(),
              },
              startDate: new Date('2024-01-01').toISOString(),
              endDate: new Date('2024-01-31').toISOString(),
              status: 'ACTIVE',
              report: undefined,
            }

            const commits: Commit[] = [
              {
                id: 'commit-1',
                sha: '1'.padEnd(40, '0'),
                message: 'Feature commit',
                authorEmail: 'test@example.com',
                authorName: 'Test Author',
                developerId: undefined,
                developer: undefined,
                repositoryId: 'repo-1',
                repository: {
                  id: 'repo-1',
                  name: 'test-repo',
                  fullName: 'org/test-repo',
                  url: undefined,
                  isEnabled: true,
                  isPrivate: undefined,
                  defaultBranch: undefined,
                  lastSyncAt: undefined,
                },
                classification: 'FEATURE',
                linesAdded: 100,
                linesDeleted: 50,
                churnRatio: 0.5,
                createdAt: new Date('2024-01-15').toISOString(),
              },
              {
                id: 'commit-2',
                sha: '2'.padEnd(40, '0'),
                message: 'Bugfix commit',
                authorEmail: 'test@example.com',
                authorName: 'Test Author',
                developerId: undefined,
                developer: undefined,
                repositoryId: 'repo-1',
                repository: {
                  id: 'repo-1',
                  name: 'test-repo',
                  fullName: 'org/test-repo',
                  url: undefined,
                  isEnabled: true,
                  isPrivate: undefined,
                  defaultBranch: undefined,
                  lastSyncAt: undefined,
                },
                classification: 'BUGFIX',
                linesAdded: 50,
                linesDeleted: 25,
                churnRatio: 0.5,
                createdAt: new Date('2024-01-20').toISOString(),
              },
            ]

            const { container, unmount } = render(
              <CommitGroupBySprintCard
                releaseId={releaseId}
                sprints={[sprint]}
                commits={commits}
              />
            )

            // Verify classification badges are displayed
            expect(container.textContent).toContain('Feature')
            expect(container.textContent).toContain('Bugfix')

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should correctly count commits per sprint group', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          fc.uuid(),
          (commitCount, releaseId) => {
            const sprint: Sprint = {
              id: 'sprint-1',
              name: 'Test Sprint',
              teamId: 'team-1',
              team: {
                id: 'team-1',
                name: 'Team 1',
                description: undefined,
                organizationId: 'org-1',
                leadId: undefined,
                lead: undefined,
                memberCount: 5,
                avgDqs: 75,
                createdAt: new Date().toISOString(),
              },
              startDate: new Date('2024-01-01').toISOString(),
              endDate: new Date('2024-01-31').toISOString(),
              status: 'ACTIVE',
              report: undefined,
            }

            const commits: Commit[] = []
            for (let i = 0; i < commitCount; i++) {
              commits.push({
                id: `commit-${i}`,
                sha: `${i}`.padEnd(40, '0'),
                message: `Commit ${i}`,
                authorEmail: 'test@example.com',
                authorName: 'Test Author',
                developerId: undefined,
                developer: undefined,
                repositoryId: 'repo-1',
                repository: {
                  id: 'repo-1',
                  name: 'test-repo',
                  fullName: 'org/test-repo',
                  url: undefined,
                  isEnabled: true,
                  isPrivate: undefined,
                  defaultBranch: undefined,
                  lastSyncAt: undefined,
                },
                classification: 'FEATURE',
                linesAdded: 10,
                linesDeleted: 5,
                churnRatio: 0.5,
                createdAt: new Date('2024-01-15').toISOString(),
              })
            }

            const { container, unmount } = render(
              <CommitGroupBySprintCard
                releaseId={releaseId}
                sprints={[sprint]}
                commits={commits}
              />
            )

            // Verify commit count is displayed
            const expectedText = commitCount === 1 ? '1 commit' : `${commitCount} commits`
            expect(container.textContent).toContain(expectedText)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle empty commits array gracefully', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (releaseId) => {
            const sprint: Sprint = {
              id: 'sprint-1',
              name: 'Test Sprint',
              teamId: 'team-1',
              team: {
                id: 'team-1',
                name: 'Team 1',
                description: undefined,
                organizationId: 'org-1',
                leadId: undefined,
                lead: undefined,
                memberCount: 5,
                avgDqs: 75,
                createdAt: new Date().toISOString(),
              },
              startDate: new Date('2024-01-01').toISOString(),
              endDate: new Date('2024-01-31').toISOString(),
              status: 'ACTIVE',
              report: undefined,
            }

            const { container, unmount } = render(
              <CommitGroupBySprintCard
                releaseId={releaseId}
                sprints={[sprint]}
                commits={[]}
              />
            )

            // Should display empty state message
            expect(screen.getByText('No commits found for this release')).toBeInTheDocument()

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle empty sprints array gracefully', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (releaseId) => {
            const commit: Commit = {
              id: 'commit-1',
              sha: '1'.padEnd(40, '0'),
              message: 'Test commit',
              authorEmail: 'test@example.com',
              authorName: 'Test Author',
              developerId: undefined,
              developer: undefined,
              repositoryId: 'repo-1',
              repository: {
                id: 'repo-1',
                name: 'test-repo',
                fullName: 'org/test-repo',
                url: undefined,
                isEnabled: true,
                isPrivate: undefined,
                defaultBranch: undefined,
                lastSyncAt: undefined,
              },
              classification: 'FEATURE',
              linesAdded: 10,
              linesDeleted: 5,
              churnRatio: 0.5,
              createdAt: new Date('2024-01-15').toISOString(),
            }

            const { container, unmount } = render(
              <CommitGroupBySprintCard
                releaseId={releaseId}
                sprints={[]}
                commits={[commit]}
              />
            )

            // Should display empty state message (no sprints means no groups)
            expect(screen.getByText('No commits found for this release')).toBeInTheDocument()

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display total commits and sprint count in header', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 5 }),
          fc.integer({ min: 1, max: 10 }),
          fc.uuid(),
          (numSprints, commitsPerSprint, releaseId) => {
            const sprints: Sprint[] = []
            const commits: Commit[] = []

            for (let i = 0; i < numSprints; i++) {
              const sprint: Sprint = {
                id: `sprint-${i}`,
                name: `Sprint ${i + 1}`,
                teamId: 'team-1',
                team: {
                  id: 'team-1',
                  name: 'Team 1',
                  description: undefined,
                  organizationId: 'org-1',
                  leadId: undefined,
                  lead: undefined,
                  memberCount: 5,
                  avgDqs: 75,
                  createdAt: new Date().toISOString(),
                },
                startDate: new Date(2024, i, 1).toISOString(),
                endDate: new Date(2024, i, 28).toISOString(),
                status: 'ACTIVE',
                report: undefined,
              }
              sprints.push(sprint)

              for (let j = 0; j < commitsPerSprint; j++) {
                commits.push({
                  id: `commit-${i}-${j}`,
                  sha: `${i}${j}`.padEnd(40, '0'),
                  message: `Commit ${j}`,
                  authorEmail: 'test@example.com',
                  authorName: 'Test Author',
                  developerId: undefined,
                  developer: undefined,
                  repositoryId: 'repo-1',
                  repository: {
                    id: 'repo-1',
                    name: 'test-repo',
                    fullName: 'org/test-repo',
                    url: undefined,
                    isEnabled: true,
                    isPrivate: undefined,
                    defaultBranch: undefined,
                    lastSyncAt: undefined,
                  },
                  classification: 'FEATURE',
                  linesAdded: 10,
                  linesDeleted: 5,
                  churnRatio: 0.5,
                  createdAt: new Date(2024, i, 15).toISOString(),
                })
              }
            }

            const { container, unmount } = render(
              <CommitGroupBySprintCard
                releaseId={releaseId}
                sprints={sprints}
                commits={commits}
              />
            )

            const totalCommits = numSprints * commitsPerSprint
            expect(container.textContent).toContain(`${totalCommits} total commits`)
            expect(container.textContent).toContain(`${numSprints} sprints`)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should only group commits that fall within sprint date ranges', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (releaseId) => {
            const sprint1: Sprint = {
              id: 'sprint-1',
              name: 'Sprint 1',
              teamId: 'team-1',
              team: {
                id: 'team-1',
                name: 'Team 1',
                description: undefined,
                organizationId: 'org-1',
                leadId: undefined,
                lead: undefined,
                memberCount: 5,
                avgDqs: 75,
                createdAt: new Date().toISOString(),
              },
              startDate: new Date('2024-01-01').toISOString(),
              endDate: new Date('2024-01-14').toISOString(),
              status: 'COMPLETED',
              report: undefined,
            }

            const sprint2: Sprint = {
              id: 'sprint-2',
              name: 'Sprint 2',
              teamId: 'team-1',
              team: {
                id: 'team-1',
                name: 'Team 1',
                description: undefined,
                organizationId: 'org-1',
                leadId: undefined,
                lead: undefined,
                memberCount: 5,
                avgDqs: 75,
                createdAt: new Date().toISOString(),
              },
              startDate: new Date('2024-01-15').toISOString(),
              endDate: new Date('2024-01-31').toISOString(),
              status: 'ACTIVE',
              report: undefined,
            }

            // Commit in sprint 1
            const commit1: Commit = {
              id: 'commit-1',
              sha: '1'.padEnd(40, '0'),
              message: 'Commit in Sprint 1',
              authorEmail: 'test@example.com',
              authorName: 'Test Author',
              developerId: undefined,
              developer: undefined,
              repositoryId: 'repo-1',
              repository: {
                id: 'repo-1',
                name: 'test-repo',
                fullName: 'org/test-repo',
                url: undefined,
                isEnabled: true,
                isPrivate: undefined,
                defaultBranch: undefined,
                lastSyncAt: undefined,
              },
              classification: 'FEATURE',
              linesAdded: 100,
              linesDeleted: 50,
              churnRatio: 0.5,
              createdAt: new Date('2024-01-10').toISOString(),
            }

            // Commit in sprint 2
            const commit2: Commit = {
              id: 'commit-2',
              sha: '2'.padEnd(40, '0'),
              message: 'Commit in Sprint 2',
              authorEmail: 'test@example.com',
              authorName: 'Test Author',
              developerId: undefined,
              developer: undefined,
              repositoryId: 'repo-1',
              repository: {
                id: 'repo-1',
                name: 'test-repo',
                fullName: 'org/test-repo',
                url: undefined,
                isEnabled: true,
                isPrivate: undefined,
                defaultBranch: undefined,
                lastSyncAt: undefined,
              },
              classification: 'BUGFIX',
              linesAdded: 50,
              linesDeleted: 25,
              churnRatio: 0.5,
              createdAt: new Date('2024-01-20').toISOString(),
            }

            const { container, unmount } = render(
              <CommitGroupBySprintCard
                releaseId={releaseId}
                sprints={[sprint1, sprint2]}
                commits={[commit1, commit2]}
              />
            )

            // Both sprints should be displayed
            expect(container.textContent).toContain('Sprint 1')
            expect(container.textContent).toContain('Sprint 2')

            // Each sprint should show 1 commit
            const commitTexts = screen.getAllByText('1 commit')
            expect(commitTexts).toHaveLength(2)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
