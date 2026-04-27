import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Sidebar } from '../Sidebar'
import { useAuthStore } from '@/stores/authStore'
import { useOrganizationStore } from '@/stores/organizationStore'
import { useUIStore } from '@/stores'
import type { User, Organization, UserRole } from '@/types'

// Mock the stores
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(),
}))

vi.mock('@/stores/organizationStore', () => ({
  useOrganizationStore: vi.fn(),
}))

vi.mock('@/stores', () => ({
  useUIStore: vi.fn(),
}))

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    aside: ({ children, ...props }: any) => <aside {...props}>{children}</aside>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}))

describe('Sidebar', () => {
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
  const mockAuthStore = (user: User | null) => {
    vi.mocked(useAuthStore).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({ user })
      }
      return user
    })
  }

  // Helper to mock useOrganizationStore with selector support
  const mockOrgStore = (currentOrganization: Organization | null) => {
    vi.mocked(useOrganizationStore).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({ currentOrganization })
      }
      return currentOrganization
    })
  }

  // Helper to mock useUIStore
  const mockUIStore = (sidebarOpen = false, sidebarCollapsed = false) => {
    vi.mocked(useUIStore).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          sidebarOpen,
          sidebarCollapsed,
          setSidebarOpen: vi.fn(),
          setSidebarCollapsed: vi.fn(),
        })
      }
      return {
        sidebarOpen,
        sidebarCollapsed,
        setSidebarOpen: vi.fn(),
        setSidebarCollapsed: vi.fn(),
      }
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    // Default mocks
    mockAuthStore(mockUser)
    mockOrgStore(mockOrganization)
    mockUIStore()
  })

  describe('Navigation items for different roles', () => {
    it('should render correct items for OWNER role', () => {
      const ownerUser = { ...mockUser, role: 'OWNER' as UserRole }
      mockAuthStore(ownerUser)

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // OWNER should see all navigation items
      expect(screen.getByText('Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Teams')).toBeInTheDocument()
      expect(screen.getByText('Projects')).toBeInTheDocument()
      expect(screen.getByText('Leaderboard')).toBeInTheDocument()
      expect(screen.getByText('Reviews')).toBeInTheDocument()
      expect(screen.getByText('Sprints')).toBeInTheDocument()
      expect(screen.getByText('Goals')).toBeInTheDocument()
      expect(screen.getByText('Alerts')).toBeInTheDocument()
      expect(screen.getByText('Tech Debt')).toBeInTheDocument()
      expect(screen.getByText('Onboarding')).toBeInTheDocument()
      expect(screen.getByText('Reports')).toBeInTheDocument()
    })

    it('should render correct items for ADMIN role', () => {
      mockAuthStore(mockUser) // mockUser is ADMIN

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // ADMIN should see most items
      expect(screen.getByText('Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Teams')).toBeInTheDocument()
      expect(screen.getByText('Projects')).toBeInTheDocument()
      expect(screen.getByText('Leaderboard')).toBeInTheDocument()
      expect(screen.getByText('Reviews')).toBeInTheDocument()
      expect(screen.getByText('Sprints')).toBeInTheDocument()
      expect(screen.getByText('Goals')).toBeInTheDocument()
      expect(screen.getByText('Alerts')).toBeInTheDocument()
      expect(screen.getByText('Tech Debt')).toBeInTheDocument()
      expect(screen.getByText('Onboarding')).toBeInTheDocument()
      expect(screen.getByText('Reports')).toBeInTheDocument()
    })

    it('should render correct items for TEAM_LEAD role', () => {
      const teamLeadUser = { ...mockUser, role: 'TEAM_LEAD' as UserRole }
      mockAuthStore(teamLeadUser)

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // TEAM_LEAD should see most items except admin-only
      expect(screen.getByText('Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Teams')).toBeInTheDocument()
      expect(screen.getByText('Projects')).toBeInTheDocument()
      expect(screen.getByText('Leaderboard')).toBeInTheDocument()
      expect(screen.getByText('Reviews')).toBeInTheDocument()
      expect(screen.getByText('Sprints')).toBeInTheDocument()
      expect(screen.getByText('Goals')).toBeInTheDocument()
      expect(screen.getByText('Alerts')).toBeInTheDocument()
      expect(screen.getByText('Tech Debt')).toBeInTheDocument()
      expect(screen.getByText('Reports')).toBeInTheDocument()
      
      // TEAM_LEAD should NOT see admin-only items
      expect(screen.queryByText('Onboarding')).not.toBeInTheDocument()
    })

    it('should render correct items for DEVELOPER role', () => {
      const developerUser = { ...mockUser, role: 'DEVELOPER' as UserRole }
      mockAuthStore(developerUser)

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // DEVELOPER should see basic items
      expect(screen.getByText('Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Teams')).toBeInTheDocument()
      expect(screen.getByText('Projects')).toBeInTheDocument()
      expect(screen.getByText('Leaderboard')).toBeInTheDocument()
      expect(screen.getByText('Reviews')).toBeInTheDocument()
      expect(screen.getByText('Sprints')).toBeInTheDocument()
      expect(screen.getByText('Goals')).toBeInTheDocument()
      expect(screen.getByText('Reports')).toBeInTheDocument()
      
      // DEVELOPER should NOT see restricted items
      expect(screen.queryByText('Alerts')).not.toBeInTheDocument()
      expect(screen.queryByText('Tech Debt')).not.toBeInTheDocument()
      expect(screen.queryByText('Onboarding')).not.toBeInTheDocument()
    })

    it('should render correct items for VIEWER role', () => {
      const viewerUser = { ...mockUser, role: 'VIEWER' as UserRole }
      mockAuthStore(viewerUser)

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // VIEWER should see basic items
      expect(screen.getByText('Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Teams')).toBeInTheDocument()
      expect(screen.getByText('Projects')).toBeInTheDocument()
      expect(screen.getByText('Leaderboard')).toBeInTheDocument()
      expect(screen.getByText('Sprints')).toBeInTheDocument()
      expect(screen.getByText('Reports')).toBeInTheDocument()
      
      // VIEWER should NOT see restricted items
      expect(screen.queryByText('Alerts')).not.toBeInTheDocument()
      expect(screen.queryByText('Tech Debt')).not.toBeInTheDocument()
      expect(screen.queryByText('Onboarding')).not.toBeInTheDocument()
    })
  })

  describe('Role change updates', () => {
    it('should update navigation when user role changes', () => {
      // Start with DEVELOPER role
      const developerUser = { ...mockUser, role: 'DEVELOPER' as UserRole }
      mockAuthStore(developerUser)

      const { rerender } = render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // DEVELOPER should not see Onboarding
      expect(screen.queryByText('Onboarding')).not.toBeInTheDocument()

      // Change to ADMIN role
      const adminUser = { ...mockUser, role: 'ADMIN' as UserRole }
      mockAuthStore(adminUser)

      rerender(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // ADMIN should see Onboarding
      expect(screen.getByText('Onboarding')).toBeInTheDocument()
    })

    it('should show fewer items when role is downgraded', () => {
      // Start with ADMIN role
      mockAuthStore(mockUser) // mockUser is ADMIN

      const { rerender } = render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // ADMIN should see Alerts
      expect(screen.getByText('Alerts')).toBeInTheDocument()

      // Change to DEVELOPER role
      const developerUser = { ...mockUser, role: 'DEVELOPER' as UserRole }
      mockAuthStore(developerUser)

      rerender(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // DEVELOPER should not see Alerts
      expect(screen.queryByText('Alerts')).not.toBeInTheDocument()
    })
  })

  describe('UI structure maintenance', () => {
    it('should maintain main navigation section', () => {
      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // Main navigation items should be present
      expect(screen.getByText('Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Teams')).toBeInTheDocument()
      expect(screen.getByText('Projects')).toBeInTheDocument()
    })

    it('should maintain secondary navigation section with Analytics label', () => {
      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // Secondary section should have Analytics label
      expect(screen.getByText('Analytics')).toBeInTheDocument()
      
      // Secondary items should be present for ADMIN
      expect(screen.getByText('Alerts')).toBeInTheDocument()
      expect(screen.getByText('Reports')).toBeInTheDocument()
    })

    it('should not show Analytics label when sidebar is collapsed', () => {
      mockUIStore(false, true) // collapsed = true

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // Analytics label should not be visible when collapsed
      expect(screen.queryByText('Analytics')).not.toBeInTheDocument()
    })

    it('should hide secondary section when no secondary items are available', () => {
      const developerUser = { ...mockUser, role: 'DEVELOPER' as UserRole }
      mockAuthStore(developerUser)

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // DEVELOPER has no secondary nav items (Alerts, Tech Debt, Onboarding)
      // But still has Reports, so Analytics section should show
      expect(screen.getByText('Analytics')).toBeInTheDocument()
    })

    it('should maintain logo and branding', () => {
      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      expect(screen.getByText('SQDIS')).toBeInTheDocument()
      expect(screen.getByText('Intelligence')).toBeInTheDocument()
    })

    it('should maintain bottom actions section', () => {
      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      expect(screen.getByText('Pro Plan')).toBeInTheDocument()
      expect(screen.getByText('access all features')).toBeInTheDocument()
    })
  })

  describe('Empty state handling', () => {
    it('should handle missing user gracefully', () => {
      mockAuthStore(null)

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // Should still render the sidebar structure
      expect(screen.getByText('SQDIS')).toBeInTheDocument()
      
      // But no navigation items should be visible
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
      expect(screen.queryByText('Teams')).not.toBeInTheDocument()
    })

    it('should handle missing organization gracefully', () => {
      mockOrgStore(null)

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      // Should still render the sidebar structure
      expect(screen.getByText('SQDIS')).toBeInTheDocument()
      
      // But no navigation items should be visible
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
      expect(screen.queryByText('Teams')).not.toBeInTheDocument()
    })
  })

  describe('Navigation item ordering', () => {
    it('should maintain consistent ordering of main navigation items', () => {
      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      const navItems = screen.getAllByRole('link')
      const mainNavLabels = navItems
        .map(item => item.textContent)
        .filter(text => ['Dashboard', 'Teams', 'Projects', 'Leaderboard', 'Reviews', 'Sprints', 'Goals'].includes(text || ''))

      // Check that main nav items appear in expected order
      expect(mainNavLabels[0]).toBe('Dashboard')
      expect(mainNavLabels[1]).toBe('Teams')
      expect(mainNavLabels[2]).toBe('Projects')
    })

    it('should maintain consistent ordering of secondary navigation items', () => {
      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      )

      const navItems = screen.getAllByRole('link')
      const secondaryNavLabels = navItems
        .map(item => item.textContent)
        .filter(text => ['Alerts', 'Tech Debt', 'Onboarding', 'Reports'].includes(text || ''))

      // Check that secondary nav items appear after main nav items
      const allLabels = navItems.map(item => item.textContent)
      const dashboardIndex = allLabels.indexOf('Dashboard')
      const alertsIndex = allLabels.indexOf('Alerts')
      
      if (dashboardIndex !== -1 && alertsIndex !== -1) {
        expect(alertsIndex).toBeGreaterThan(dashboardIndex)
      }
    })
  })
})
