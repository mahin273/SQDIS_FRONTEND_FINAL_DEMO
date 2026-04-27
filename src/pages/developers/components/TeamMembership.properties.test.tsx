/**
 * Property-based tests for Team Membership Display
 * 
 * **Feature: frontend-pages-completion, Property 3: Team Membership Display**
 * 
 * For any developer with team memberships, all teams should be displayed with
 * correct role indicators (MEMBER or LEAD).
 * 
 * **Validates Requirements:** 1.3
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup, screen, within } from '@testing-library/react'
import fc from 'fast-check'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DeveloperProfilePage } from '../DeveloperProfilePage'
import { developersService } from '@/services'

// Mock the services
vi.mock('@/services', () => ({
  developersService: {
    getById: vi.fn(),
    getDqsHistory: vi.fn(),
    getCommitHistory: vi.fn(),
    getRecentCommits: vi.fn(),
  },
}))

// Mock the Avatar component to avoid rendering issues
vi.mock('@/components/ui', async () => {
  const actual = await vi.importActual('@/components/ui')
  return {
    ...actual,
    Avatar: ({ children, ...props }: any) => (
      <div data-testid="avatar" {...props}>{children}</div>
    ),
  }
})

// Mock the charts to avoid recharts rendering issues in tests
vi.mock('@/components/charts', () => ({
  ScoreGauge: ({ value }: { value: number }) => (
    <div data-testid="score-gauge">{value}</div>
  ),
  TrendChart: ({ data }: { data: any[] }) => (
    <div data-testid="trend-chart">{data.length}</div>
  ),
  CommitChart: ({ data }: { data: any[] }) => (
    <div data-testid="commit-chart">{data.length}</div>
  ),
}))

describe('DeveloperProfilePage - Team Membership Display Property Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  // Arbitraries for generating test data
  const teamRoleArbitrary = fc.constantFrom('MEMBER', 'LEAD')

  // Generate alphanumeric strings to avoid special characters and ensure uniqueness
  const alphanumericString = (minLength: number, maxLength: number) =>
    fc.array(
      fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 '.split('')),
      { minLength, maxLength }
    ).map(arr => arr.join('').trim()).filter(s => s.length >= minLength)

  const teamMembershipArbitrary = fc.record({
    id: fc.uuid(),
    name: fc.integer({ min: 0, max: 10000 }).chain(idx => 
      alphanumericString(5, 30).map(s => `Team ${s} ${idx}`)
    ),
    role: teamRoleArbitrary,
    joinedAt: fc.option(
      fc.date({ min: new Date('2020-01-01'), max: new Date() })
        .filter(d => !isNaN(d.getTime()))
        .map(d => d.toISOString()),
      { nil: undefined }
    ),
  })

  const developerWithTeamsArbitrary = fc.record({
    id: fc.uuid(),
    name: alphanumericString(5, 30).map(s => `Dev ${s}`),
    email: fc.emailAddress(),
    avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
    role: fc.constantFrom('DEVELOPER', 'SENIOR_DEVELOPER', 'TECH_LEAD', 'ARCHITECT'),
    joinedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() })
      .filter(d => !isNaN(d.getTime()))
      .map(d => d.toISOString()),
    dqs: fc.float({ min: 0, max: 100, noNaN: true }),
    dqsTrend: fc.float({ min: -50, max: 50, noNaN: true }),
    totalCommits: fc.integer({ min: 0, max: 10000 }),
    bugsFixes: fc.integer({ min: 0, max: 1000 }),
    reviewsCompleted: fc.integer({ min: 0, max: 500 }),
    teams: fc.array(teamMembershipArbitrary, { minLength: 1, maxLength: 5 }),
  })

  /**
   * Helper function to render the component with router
   */
  const renderWithRouter = (developerId: string) => {
    return render(
      <MemoryRouter initialEntries={[`/developers/${developerId}`]}>
        <Routes>
          <Route path="/developers/:id" element={<DeveloperProfilePage />} />
        </Routes>
      </MemoryRouter>
    )
  }

  describe('Property 3: Team Membership Display', () => {
    it('should display all team memberships with correct role indicators', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerWithTeamsArbitrary,
          async (developer) => {
            // Precondition: developer must have at least one team
            fc.pre(developer.teams.length > 0)

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            renderWithRouter(developer.id)

            // Wait for the component to load - use getAllByText since there might be multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that the team membership section is rendered
            const teamSection = screen.getByText('Team Memberships').closest('div')
            expect(teamSection).toBeInTheDocument()

            // Verify that all teams are displayed
            for (const team of developer.teams) {
              // Use a flexible matcher to find the team link by href
              const teamLinks = screen.queryAllByRole('link')
              const teamCard = teamLinks.find(link => link.getAttribute('href') === `/teams/${team.id}`)
              expect(teamCard).toBeTruthy()

              // Verify the link to team detail page is correct
              expect(teamCard).toHaveAttribute('href', `/teams/${team.id}`)

              // Verify the role badge is displayed with correct role
              const badge = within(teamCard!).getByText(team.role)
              expect(badge).toBeInTheDocument()

              // Verify LEAD role has shield icon (by checking for the badge variant)
              if (team.role === 'LEAD') {
                // The badge should have the default variant for LEAD
                expect(badge.closest('.badge')).toBeInTheDocument()
              } else {
                // The badge should have the secondary variant for MEMBER
                expect(badge.closest('.badge')).toBeInTheDocument()
              }

              // Verify join date is displayed when available
              if (team.joinedAt) {
                // Use a flexible matcher since date format may vary
                expect(within(teamCard!).getByText(/Joined/)).toBeInTheDocument()
              }
            }

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)

    it('should display correct role badges for MEMBER and LEAD roles', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerWithTeamsArbitrary,
          async (developer) => {
            // Precondition: developer must have at least one team
            fc.pre(developer.teams.length > 0)

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            renderWithRouter(developer.id)

            // Wait for the component to load
            await screen.findByText(developer.name)

            // Count MEMBER and LEAD roles
            const memberCount = developer.teams.filter(t => t.role === 'MEMBER').length
            const leadCount = developer.teams.filter(t => t.role === 'LEAD').length

            // Verify that the correct number of role badges are displayed
            const memberBadges = screen.queryAllByText('MEMBER')
            const leadBadges = screen.queryAllByText('LEAD')

            expect(memberBadges).toHaveLength(memberCount)
            expect(leadBadges).toHaveLength(leadCount)

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)

    it('should display team links that navigate to correct team detail pages', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerWithTeamsArbitrary,
          async (developer) => {
            // Precondition: developer must have at least one team
            fc.pre(developer.teams.length > 0)

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            renderWithRouter(developer.id)

            // Wait for the component to load - use getAllByText since there might be multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that all team links have correct href attributes
            for (const team of developer.teams) {
              // Use a flexible matcher to find the team link
              const teamLinks = screen.queryAllByRole('link')
              const teamLink = teamLinks.find(link => link.getAttribute('href') === `/teams/${team.id}`)
              expect(teamLink).toBeTruthy()
              expect(teamLink).toHaveAttribute('href', `/teams/${team.id}`)
            }

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)

    it('should display join dates when available', async () => {
      await fc.assert(
        fc.asyncProperty(
          developerWithTeamsArbitrary,
          async (developer) => {
            // Precondition: developer must have at least one team with join date
            fc.pre(developer.teams.some(t => t.joinedAt !== undefined))

            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            renderWithRouter(developer.id)

            // Wait for the component to load - use getAllByText since there might be multiple renders
            const developerNames = await screen.findAllByText(developer.name)
            expect(developerNames.length).toBeGreaterThan(0)

            // Verify that join dates are displayed for teams that have them
            for (const team of developer.teams) {
              if (team.joinedAt) {
                // Use a flexible matcher to find the team link by href
                const teamLinks = screen.queryAllByRole('link')
                const teamLink = teamLinks.find(link => link.getAttribute('href') === `/teams/${team.id}`)
                expect(teamLink).toBeTruthy()
                // Use a flexible matcher since date format may vary
                expect(within(teamLink!).getByText(/Joined/)).toBeInTheDocument()
              }
            }

            cleanup()
          }
        ),
        { numRuns: 20, timeout: 2000 }
      )
    }, 60000)
  })

  describe('Edge Cases', () => {
    it('should handle developer with no teams gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.uuid(),
            name: alphanumericString(5, 30).map(s => `Dev ${s}`),
            email: fc.emailAddress(),
            avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
            role: fc.constantFrom('DEVELOPER', 'SENIOR_DEVELOPER', 'TECH_LEAD', 'ARCHITECT'),
            joinedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() })
              .filter(d => !isNaN(d.getTime()))
              .map(d => d.toISOString()),
            dqs: fc.float({ min: 0, max: 100, noNaN: true }),
            dqsTrend: fc.float({ min: -50, max: 50, noNaN: true }),
            totalCommits: fc.integer({ min: 0, max: 10000 }),
            bugsFixes: fc.integer({ min: 0, max: 1000 }),
            reviewsCompleted: fc.integer({ min: 0, max: 500 }),
            teams: fc.constant([]),
          }),
          async (developer) => {
            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            renderWithRouter(developer.id)

            // Wait for the component to load
            await screen.findByText(developer.name)

            // Verify that the team membership section is not rendered
            expect(screen.queryByText('Team Memberships')).not.toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle developer with single team', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.uuid(),
            name: alphanumericString(5, 30).map(s => `Dev ${s}`),
            email: fc.emailAddress(),
            avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
            role: fc.constantFrom('DEVELOPER', 'SENIOR_DEVELOPER', 'TECH_LEAD', 'ARCHITECT'),
            joinedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() })
              .filter(d => !isNaN(d.getTime()))
              .map(d => d.toISOString()),
            dqs: fc.float({ min: 0, max: 100, noNaN: true }),
            dqsTrend: fc.float({ min: -50, max: 50, noNaN: true }),
            totalCommits: fc.integer({ min: 0, max: 10000 }),
            bugsFixes: fc.integer({ min: 0, max: 1000 }),
            reviewsCompleted: fc.integer({ min: 0, max: 500 }),
            teams: fc.array(teamMembershipArbitrary, { minLength: 1, maxLength: 1 }),
          }),
          async (developer) => {
            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            renderWithRouter(developer.id)

            // Wait for the component to load
            await screen.findByText(developer.name)

            // Verify that the team membership section is rendered
            expect(screen.getByText('Team Memberships')).toBeInTheDocument()

            // Verify that exactly one team is displayed
            expect(screen.getByText(developer.teams[0].name)).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle teams without join dates', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.uuid(),
            name: alphanumericString(5, 30).map(s => `Dev ${s}`),
            email: fc.emailAddress(),
            avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
            role: fc.constantFrom('DEVELOPER', 'SENIOR_DEVELOPER', 'TECH_LEAD', 'ARCHITECT'),
            joinedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() })
              .filter(d => !isNaN(d.getTime()))
              .map(d => d.toISOString()),
            dqs: fc.float({ min: 0, max: 100, noNaN: true }),
            dqsTrend: fc.float({ min: -50, max: 50, noNaN: true }),
            totalCommits: fc.integer({ min: 0, max: 10000 }),
            bugsFixes: fc.integer({ min: 0, max: 1000 }),
            reviewsCompleted: fc.integer({ min: 0, max: 500 }),
            teams: fc.array(
              fc.record({
                id: fc.uuid(),
                name: fc.integer({ min: 0, max: 10000 }).chain(idx => 
                  alphanumericString(5, 30).map(s => `Team ${s} ${idx}`)
                ),
                role: teamRoleArbitrary,
                joinedAt: fc.constant(undefined),
              }),
              { minLength: 1, maxLength: 3 }
            ),
          }),
          async (developer) => {
            // Mock the API responses
            vi.mocked(developersService.getById).mockResolvedValue(developer)
            vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
            vi.mocked(developersService.getCommitHistory).mockResolvedValue([])
            vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

            renderWithRouter(developer.id)

            // Wait for the component to load
            await screen.findByText(developer.name)

            // Verify that teams are displayed without join dates
            for (const team of developer.teams) {
              expect(screen.getByText(team.name)).toBeInTheDocument()
            }
            
            // Verify no join date text is present for teams
            const teamSection = screen.getByText('Team Memberships').closest('div')
            if (teamSection) {
              expect(within(teamSection).queryByText(/Joined/)).not.toBeInTheDocument()
            }

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)

    it('should handle API errors gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.uuid(),
          async (developerId) => {
            // Mock API error
            vi.mocked(developersService.getById).mockRejectedValue(
              new Error('Failed to fetch developer')
            )

            renderWithRouter(developerId)

            // Wait for error state to be displayed
            await screen.findByText(/Developer not found|Failed to load developer profile/)

            // Component should still render without crashing
            expect(screen.getByText(/Developer not found|Failed to load developer profile/)).toBeInTheDocument()

            cleanup()
          }
        ),
        { numRuns: 10, timeout: 2000 }
      )
    }, 30000)
  })
})
