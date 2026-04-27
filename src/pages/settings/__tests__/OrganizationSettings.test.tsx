import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { OrganizationSettings } from '../OrganizationSettings'
import { useAuthStore } from '@/stores/authStore'
import { useOrganizationStore } from '@/stores/organizationStore'
import type { User, UserRole } from '@/types'

// Mock stores
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(),
}))

vi.mock('@/stores/organizationStore', () => ({
  useOrganizationStore: vi.fn(),
}))

// Mock services
vi.mock('@/services', () => ({
  membersService: {
    getAll: vi.fn().mockResolvedValue([]),
  },
  organizationService: {
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

// Mock RBAC hooks
vi.mock('@/rbac', () => ({
  ProtectedButton: ({ children, permission, disabled, ...props }: any) => {
    // Simulate permission check - OWNER and ADMIN have organization:edit
    const hasPermission = permission === 'organization:edit' || 
                         permission === 'organization:delete' ||
                         permission === 'member:invite' ||
                         permission === 'member:edit' ||
                         permission === 'member:delete'
    
    return (
      <button {...props} disabled={disabled || !hasPermission} data-permission={permission}>
        {children}
      </button>
    )
  },
}))

describe('OrganizationSettings', () => {
  const mockOrganization = {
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

  const mockAuthStore = (user: User | null) => {
    vi.mocked(useAuthStore).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({ user })
      }
      return { user }
    })
  }

  const mockOrgStore = () => {
    vi.mocked(useOrganizationStore).mockReturnValue({
      currentOrganization: mockOrganization,
      clearOrganization: vi.fn(),
      organizations: [mockOrganization],
      isHydrated: true,
      setCurrentOrganization: vi.fn(),
      addOrganization: vi.fn(),
      updateOrganization: vi.fn(),
      removeOrganization: vi.fn(),
    } as any)
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockOrgStore()
  })

  describe('Edit buttons for different roles', () => {
    it('should show enabled Save Changes button for OWNER', async () => {
      mockAuthStore(createMockUser('OWNER'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const saveButton = screen.getByRole('button', { name: /save changes/i })
        expect(saveButton).toBeInTheDocument()
        expect(saveButton).not.toBeDisabled()
      })
    })

    it('should show enabled Save Changes button for ADMIN', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const saveButton = screen.getByRole('button', { name: /save changes/i })
        expect(saveButton).toBeInTheDocument()
        expect(saveButton).not.toBeDisabled()
      })
    })

    it('should show enabled Delete button for OWNER', async () => {
      mockAuthStore(createMockUser('OWNER'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const deleteButton = screen.getByRole('button', { name: /delete/i })
        expect(deleteButton).toBeInTheDocument()
        expect(deleteButton).not.toBeDisabled()
      })
    })
  })

  describe('Member management buttons', () => {
    it('should show enabled Invite Member button for ADMIN', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
        expect(inviteButton).not.toBeDisabled()
      })
    })

    it('should show enabled Invite Member button for OWNER', async () => {
      mockAuthStore(createMockUser('OWNER'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
        expect(inviteButton).not.toBeDisabled()
      })
    })
  })

  describe('Permission attributes', () => {
    it('should have correct permission attribute on Save Changes button', async () => {
      mockAuthStore(createMockUser('OWNER'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const saveButton = screen.getByRole('button', { name: /save changes/i })
        expect(saveButton).toHaveAttribute('data-permission', 'organization:edit')
      })
    })

    it('should have correct permission attribute on Delete button', async () => {
      mockAuthStore(createMockUser('OWNER'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const deleteButton = screen.getByRole('button', { name: /delete/i })
        expect(deleteButton).toHaveAttribute('data-permission', 'organization:delete')
      })
    })

    it('should have correct permission attribute on Invite Member button', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <OrganizationSettings />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toHaveAttribute('data-permission', 'member:invite')
      })
    })
  })
})
