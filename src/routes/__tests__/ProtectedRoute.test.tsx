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

describe('ProtectedRoute', () => {
  const mockUser: User = {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    role: 'ADMIN' as UserRole,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  const mockOrganization: Organization = {
    id: 'org-1',
    name: 'Test Organization',
    slug: 'test-org',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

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
    // Default mocks
    mockAuthStore(true, mockUser)
    mockOrgStore(mockOrganization, [mockOrganization])
    vi.mocked(organizationService.getMyOrganizations).mockResolvedValue([mockOrganization])
  })

  describe('Authentication checks', () => {
    it('should redirect to /login for unauthenticated users', () => {
      mockAuthStore(false, null)

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Login Page')).toBeInTheDocument()
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
    })

    it('should allow access for authenticated users', async () => {
      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument()
      })
      expect(screen.queryByText('Login Page')).not.toBeInTheDocument()
    })
  })

  describe('Organization setup flow', () => {
    it('should redirect to /setup/organization when no organization exists', async () => {
      mockOrgStore(null, [])
      vi.mocked(organizationService.getMyOrganizations).mockResolvedValue([])

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/setup/organization" element={<div>Setup Organization</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Setup Organization')).toBeInTheDocument()
      })
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
    })

    it('should not redirect when already on setup page', async () => {
      mockOrgStore(null, [])
      vi.mocked(organizationService.getMyOrganizations).mockResolvedValue([])

      render(
        <MemoryRouter initialEntries={['/setup/organization']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/setup/organization" element={<div>Setup Organization</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Setup Organization')).toBeInTheDocument()
      })
    })

    it('should show loader while fetching organizations', () => {
      mockOrgStore(null, [], false) // isHydrated = false

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Loading...')).toBeInTheDocument()
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
    })
  })

  describe('Role-based access control', () => {
    it('should allow access when user has required role', async () => {
      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
              <Route path="/admin" element={<div>Admin Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Admin Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should redirect to /forbidden when user lacks required role', async () => {
      const developerUser = { ...mockUser, role: 'DEVELOPER' as UserRole }
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
              <Route path="/admin" element={<div>Admin Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Admin Page')).not.toBeInTheDocument()
    })

    it('should allow access when user has any of required roles', async () => {
      render(
        <MemoryRouter initialEntries={['/management']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['OWNER', 'ADMIN']} />}>
              <Route path="/management" element={<div>Management Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Management Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should redirect to /forbidden when user lacks all required roles', async () => {
      const developerUser = { ...mockUser, role: 'DEVELOPER' as UserRole }
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/management']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRoles={['OWNER', 'ADMIN']} />}>
              <Route path="/management" element={<div>Management Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Management Page')).not.toBeInTheDocument()
    })

    it('should allow higher role to access lower role routes', async () => {
      const ownerUser = { ...mockUser, role: 'OWNER' as UserRole }
      mockAuthStore(true, ownerUser)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
              <Route path="/admin" element={<div>Admin Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Admin Page')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })
  })

  describe('Permission-based access control', () => {
    it('should allow access when user has required permission', async () => {
      render(
        <MemoryRouter initialEntries={['/teams/create']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute permission="team:create" />}>
              <Route path="/teams/create" element={<div>Create Team</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Create Team')).toBeInTheDocument()
      })
      expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    })

    it('should redirect to /forbidden when user lacks required permission', async () => {
      const developerUser = { ...mockUser, role: 'DEVELOPER' as UserRole }
      mockAuthStore(true, developerUser)

      render(
        <MemoryRouter initialEntries={['/teams/create']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute permission="team:create" />}>
              <Route path="/teams/create" element={<div>Create Team</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Create Team')).not.toBeInTheDocument()
    })

    it('should prioritize permission check over role check', async () => {
      // ADMIN role but checking for a permission ADMIN doesn't have
      render(
        <MemoryRouter initialEntries={['/special']}>
          <Routes>
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute permission="organization:delete" requiredRole="ADMIN" />}>
              <Route path="/special" element={<div>Special Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Special Page')).not.toBeInTheDocument()
    })
  })

  describe('Routes without restrictions', () => {
    it('should allow access to routes without role or permission requirements', async () => {
      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument()
      })
    })
  })

  describe('Edge cases', () => {
    it('should handle missing user gracefully', async () => {
      mockAuthStore(true, null)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
              <Route path="/admin" element={<div>Admin Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      // When user is null but authenticated, permission check fails and redirects to forbidden
      await waitFor(() => {
        expect(screen.getByText('Forbidden')).toBeInTheDocument()
      })
      expect(screen.queryByText('Admin Page')).not.toBeInTheDocument()
    })

    it('should handle missing organization gracefully', async () => {
      mockOrgStore(null, [])
      vi.mocked(organizationService.getMyOrganizations).mockResolvedValue([])

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/setup/organization" element={<div>Setup Organization</div>} />
            <Route path="/forbidden" element={<div>Forbidden</div>} />
            <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
              <Route path="/admin" element={<div>Admin Page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Setup Organization')).toBeInTheDocument()
      })
    })

    it('should handle organization fetch errors gracefully', async () => {
      mockOrgStore(null, [])
      vi.mocked(organizationService.getMyOrganizations).mockRejectedValue(new Error('Network error'))

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/setup/organization" element={<div>Setup Organization</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      )

      // Should redirect to setup after error
      await waitFor(() => {
        expect(screen.getByText('Setup Organization')).toBeInTheDocument()
      })
    })
  })
})
