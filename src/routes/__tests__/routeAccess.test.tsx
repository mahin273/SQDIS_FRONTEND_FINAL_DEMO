import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from '../ProtectedRoute'
import { useAuthStore } from '@/stores/authStore'
import { useOrganizationStore } from '@/stores/organizationStore'
import { organizationService } from '@/services'
import type { User, Organization, UserRole } from '@/types'

// Mock the stores
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(),
}))

vi.mock('@/stores/organizationStore', () => ({
  useOrganizationStore: vi.fn(),
}))

// Mock the organization service
vi.mock('@/services', () => ({
  organizationService: {
    getMyOrganizations: vi.fn(),
  },
}))

// Mock PageLoader component
vi.mock('@/components/common/PageLoader', () => ({
  PageLoader: () => <div>Loading...</div>,
}))

describe('Route Access Control', () => {
  const mockOrganization: Organization = {
    id: 'org-1',
    name: 'Test Organization',
    slug: 'test-org',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  const createMockUser = (role: UserRole): User => ({
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    role,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  })

  // Helper to mock useAuthStore with selector support
  const mockAuthStore = (isAuthenticated: boolean, user: User | null) => {
    vi.mocked(useAuthStore).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({ isAuthenticated, user })
      }
      return { isAuthenticated, user }
    })
  }

  // Helper to mock useOrganizationStore with selector support
  const mockOrgStore = (
    currentOrganization: Organization | null,
    organizations: Organization[] = [],
    isHydrated: boolean = true
  ) => {
    const setOrganizations = vi.fn()
    const setCurrentOrganization = vi.fn()

    vi.mocked(useOrganizationStore).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          currentOrganization,
          organizations,
          isHydrated,
          setOrganizations,
          setCurrentOrganization,
        })
      }
      return {
        currentOrganization,
        organizations,
        isHydrated,
        setOrganizations,
        setCurrentOrganization,
      }
    })

    return { setOrganizations, setCurrentOrganization }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockOrgStore(mockOrganization, [mockOrganization])
    vi.mocked(organizationService.getMyOrganizations).mockResolvedValue([mockOrganization])
  })

  describe('Organization Settings Routes', () => {
    it('should allow OWNER to access organization settings', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/settings/organization']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/organization" element={<div>Organization Settings</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Organization Settings')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow ADMIN to access organization settings', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/settings/organization']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/organization" element={<div>Organization Settings</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Organization Settings')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block TEAM_LEAD from accessing organization settings', async () => {
      const teamLeadUser = createMockUser('TEAM_LEAD')
      mockAuthStore(true, teamLeadUser)

      render(
        <MemoryRouter initialEntries={['/settings/organization']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/organization" element={<div>Organization Settings</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Organization Settings')).not.toBeInTheDocument()
    })

    it('should block DEVELOPER from accessing organization settings', async () => {
      const developerUser = createMockUser('DEVELOPER')
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/settings/organization']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/organization" element={<div>Organization Settings</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Organization Settings')).not.toBeInTheDocument()
    })

    it('should block VIEWER from accessing organization settings', async () => {
      const viewerUser = createMockUser('VIEWER')
      mockAuthStore(true, viewerUser)

      render(
        <MemoryRouter initialEntries={['/settings/organization']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/organization" element={<div>Organization Settings</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Organization Settings')).not.toBeInTheDocument()
    })
  })

  describe('Member Management Routes', () => {
    it('should allow ADMIN to access member management', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/settings/members']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/members" element={<div>Members Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Members Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow OWNER to access member management', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/settings/members']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/members" element={<div>Members Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Members Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block TEAM_LEAD from accessing member management', async () => {
      const teamLeadUser = createMockUser('TEAM_LEAD')
      mockAuthStore(true, teamLeadUser)

      render(
        <MemoryRouter initialEntries={['/settings/members']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/members" element={<div>Members Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Members Page')).not.toBeInTheDocument()
    })
  })

  describe('Invitation Management Routes', () => {
    it('should allow ADMIN to access invitation management', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/settings/invitations']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/invitations" element={<div>Invitations Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Invitations Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow OWNER to access invitation management', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/settings/invitations']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/invitations" element={<div>Invitations Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Invitations Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block lower roles from accessing invitation management', async () => {
      const developerUser = createMockUser('DEVELOPER')
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/settings/invitations']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/settings/invitations" element={<div>Invitations Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Invitations Page')).not.toBeInTheDocument()
    })
  })

  describe('Admin-Only Routes', () => {
    it('should allow ADMIN to access onboarding page', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/onboarding" element={<div>Onboarding Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Onboarding Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow OWNER to access onboarding page', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/onboarding" element={<div>Onboarding Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Onboarding Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block TEAM_LEAD from accessing admin pages', async () => {
      const teamLeadUser = createMockUser('TEAM_LEAD')
      mockAuthStore(true, teamLeadUser)

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/onboarding" element={<div>Onboarding Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Onboarding Page')).not.toBeInTheDocument()
    })

    it('should block DEVELOPER from accessing admin pages', async () => {
      const developerUser = createMockUser('DEVELOPER')
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/onboarding" element={<div>Onboarding Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Onboarding Page')).not.toBeInTheDocument()
    })

    it('should block VIEWER from accessing admin pages', async () => {
      const viewerUser = createMockUser('VIEWER')
      mockAuthStore(true, viewerUser)

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/onboarding" element={<div>Onboarding Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Onboarding Page')).not.toBeInTheDocument()
    })
  })

  describe('Team Management Routes', () => {
    it('should allow TEAM_LEAD to access team pages', async () => {
      const teamLeadUser = createMockUser('TEAM_LEAD')
      mockAuthStore(true, teamLeadUser)

      render(
        <MemoryRouter initialEntries={['/teams']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/teams" element={<div>Teams Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Teams Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow ADMIN to access team pages', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/teams']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/teams" element={<div>Teams Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Teams Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow OWNER to access team pages', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/teams']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/teams" element={<div>Teams Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Teams Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block DEVELOPER from accessing team pages', async () => {
      const developerUser = createMockUser('DEVELOPER')
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/teams']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/teams" element={<div>Teams Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Teams Page')).not.toBeInTheDocument()
    })

    it('should block VIEWER from accessing team pages', async () => {
      const viewerUser = createMockUser('VIEWER')
      mockAuthStore(true, viewerUser)

      render(
        <MemoryRouter initialEntries={['/teams']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/teams" element={<div>Teams Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Teams Page')).not.toBeInTheDocument()
    })
  })

  describe('Sprint Management Routes', () => {
    it('should allow TEAM_LEAD to access sprint pages', async () => {
      const teamLeadUser = createMockUser('TEAM_LEAD')
      mockAuthStore(true, teamLeadUser)

      render(
        <MemoryRouter initialEntries={['/sprints']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/sprints" element={<div>Sprints Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Sprints Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow ADMIN to access sprint pages', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/sprints']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/sprints" element={<div>Sprints Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Sprints Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow OWNER to access sprint pages', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/sprints']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/sprints" element={<div>Sprints Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Sprints Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block DEVELOPER from accessing sprint pages', async () => {
      const developerUser = createMockUser('DEVELOPER')
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/sprints']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['TEAM_LEAD', 'ADMIN', 'OWNER']} />}>
              <Route path="/sprints" element={<div>Sprints Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Sprints Page')).not.toBeInTheDocument()
    })
  })

  describe('Release Management Routes', () => {
    it('should allow ADMIN to access release pages', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/releases']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/releases" element={<div>Releases Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Releases Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow OWNER to access release pages', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/releases']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/releases" element={<div>Releases Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Releases Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block TEAM_LEAD from accessing release pages', async () => {
      const teamLeadUser = createMockUser('TEAM_LEAD')
      mockAuthStore(true, teamLeadUser)

      render(
        <MemoryRouter initialEntries={['/releases']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/releases" element={<div>Releases Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Releases Page')).not.toBeInTheDocument()
    })

    it('should block DEVELOPER from accessing release pages', async () => {
      const developerUser = createMockUser('DEVELOPER')
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/releases']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/releases" element={<div>Releases Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Releases Page')).not.toBeInTheDocument()
    })

    it('should block VIEWER from accessing release pages', async () => {
      const viewerUser = createMockUser('VIEWER')
      mockAuthStore(true, viewerUser)

      render(
        <MemoryRouter initialEntries={['/releases']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/releases" element={<div>Releases Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Releases Page')).not.toBeInTheDocument()
    })
  })

  describe('Audit Analytics Routes', () => {
    it('should allow ADMIN to access audit analytics page', async () => {
      const adminUser = createMockUser('ADMIN')
      mockAuthStore(true, adminUser)

      render(
        <MemoryRouter initialEntries={['/audit-logs/analytics']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/audit-logs/analytics" element={<div>Audit Analytics Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Audit Analytics Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should allow OWNER to access audit analytics page', async () => {
      const ownerUser = createMockUser('OWNER')
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/audit-logs/analytics']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/audit-logs/analytics" element={<div>Audit Analytics Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Audit Analytics Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should block TEAM_LEAD from accessing audit analytics page', async () => {
      const teamLeadUser = createMockUser('TEAM_LEAD')
      mockAuthStore(true, teamLeadUser)

      render(
        <MemoryRouter initialEntries={['/audit-logs/analytics']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/audit-logs/analytics" element={<div>Audit Analytics Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Audit Analytics Page')).not.toBeInTheDocument()
    })

    it('should block DEVELOPER from accessing audit analytics page', async () => {
      const developerUser = createMockUser('DEVELOPER')
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/audit-logs/analytics']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/audit-logs/analytics" element={<div>Audit Analytics Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Audit Analytics Page')).not.toBeInTheDocument()
    })

    it('should block VIEWER from accessing audit analytics page', async () => {
      const viewerUser = createMockUser('VIEWER')
      mockAuthStore(true, viewerUser)

      render(
        <MemoryRouter initialEntries={['/audit-logs/analytics']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
              <Route path="/audit-logs/analytics" element={<div>Audit Analytics Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Audit Analytics Page')).not.toBeInTheDocument()
    })
  })
})
