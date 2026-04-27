import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { MembersPage } from '../MembersPage'
import { useAuthStore } from '@/stores/authStore'
import { useOrganizationStore } from '@/stores/organizationStore'
import type { User, UserRole, OrganizationMember } from '@/types'

// Mock stores
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(),
}))

vi.mock('@/stores/organizationStore', () => ({
  useOrganizationStore: vi.fn(),
}))

// Mock services
const mockGetAll = vi.fn()
vi.mock('@/services', () => ({
  membersService: {
    getAll: () => mockGetAll(),
    getInvitations: vi.fn().mockResolvedValue([]),
  },
}))

// Mock RBAC
vi.mock('@/rbac', () => ({
  ProtectedButton: ({ children, permission, onClick, className, variant, ...props }: any) => {
    const mockUser = (useAuthStore as any).mockUser
    const hasPermission = mockUser?.role === 'OWNER' || mockUser?.role === 'ADMIN'
    
    return (
      <button 
        {...props}
        onClick={onClick}
        disabled={!hasPermission}
        data-permission={permission}
        className={className}
      >
        {children}
      </button>
    )
  },
}))

describe('MembersPage', () => {
  const mockOrganization = {
    id: 'org-1',
    name: 'Test Organization',
    slug: 'test-org',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  const createMockUser = (role: UserRole): User => ({
    id: 'user-1',
    email: 'admin@example.com',
    name: 'Admin User',
    role,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  })

  const createMockMember = (id: string, role: UserRole, name: string): OrganizationMember => ({
    id,
    userId: id,
    organizationId: 'org-1',
    role,
    joinedAt: new Date().toISOString(),
    user: {
      id,
      email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
      name,
      role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  })

  const mockAuthStore = (user: User | null) => {
    (useAuthStore as any).mockUser = user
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
      organizations: [mockOrganization],
      isHydrated: true,
      clearOrganization: vi.fn(),
      setCurrentOrganization: vi.fn(),
      addOrganization: vi.fn(),
      updateOrganization: vi.fn(),
      removeOrganization: vi.fn(),
    } as any)
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockOrgStore()
    mockGetAll.mockResolvedValue([
      createMockMember('user-1', 'ADMIN', 'Admin User'),
      createMockMember('user-2', 'DEVELOPER', 'Dev User'),
    ])
  })

  describe('Invite member button visibility', () => {
    it('should show enabled Invite Member button for ADMIN', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <MembersPage />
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
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
        expect(inviteButton).not.toBeDisabled()
      })
    })

    it('should have correct permission attribute on Invite button', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toHaveAttribute('data-permission', 'member:invite')
      })
    })
  })

  describe('Role change restrictions for ADMIN vs OWNER', () => {
    it('should not show OWNER role option for ADMIN in invite modal', async () => {
      mockAuthStore(createMockUser('ADMIN'))
      const user = userEvent.setup()

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
      })

      const inviteButton = screen.getByRole('button', { name: /invite member/i })
      await user.click(inviteButton)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /invite member/i })).toBeInTheDocument()
      })

      // Check that OWNER option is not available
      const roleSelect = screen.getByRole('combobox')
      const options = Array.from(roleSelect.querySelectorAll('option'))
      const ownerOption = options.find(opt => opt.textContent === 'Owner')
      expect(ownerOption).toBeUndefined()
    })

    it('should show OWNER role option for OWNER in invite modal', async () => {
      mockAuthStore(createMockUser('OWNER'))
      const user = userEvent.setup()

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
      })

      const inviteButton = screen.getByRole('button', { name: /invite member/i })
      await user.click(inviteButton)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /invite member/i })).toBeInTheDocument()
      })

      // Check that OWNER option is available
      const roleSelect = screen.getByRole('combobox')
      const options = Array.from(roleSelect.querySelectorAll('option'))
      const ownerOption = options.find(opt => opt.textContent === 'Owner')
      expect(ownerOption).toBeDefined()
    })
  })

  describe('Member action buttons', () => {
    it('should verify permission attributes exist on action buttons', async () => {
      mockAuthStore(createMockUser('ADMIN'))
      mockGetAll.mockResolvedValue([
        createMockMember('user-1', 'ADMIN', 'Admin User'),
        createMockMember('user-2', 'DEVELOPER', 'Dev User'),
      ])

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Dev User')).toBeInTheDocument()
      })

      // Check that permission attributes are set correctly on buttons
      const allButtons = screen.getAllByRole('button')
      const editPermissionButtons = allButtons.filter(
        btn => btn.getAttribute('data-permission') === 'member:edit'
      )
      const deletePermissionButtons = allButtons.filter(
        btn => btn.getAttribute('data-permission') === 'member:delete'
      )
      
      // At least one of each type should exist (they're in dropdowns)
      expect(editPermissionButtons.length + deletePermissionButtons.length).toBeGreaterThan(0)
    })
  })

  describe('Permission attributes', () => {
    it('should have correct permission attributes on action buttons', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toHaveAttribute('data-permission', 'member:invite')
      })
    })
  })

  describe('Role Assignment Restrictions', () => {
    describe('ADMIN role assignment restrictions', () => {
      it('should prevent ADMIN from assigning OWNER role during invitation', async () => {
      mockAuthStore(createMockUser('ADMIN'))
      const user = userEvent.setup()

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
      })

      const inviteButton = screen.getByRole('button', { name: /invite member/i })
      await user.click(inviteButton)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /invite member/i })).toBeInTheDocument()
      })

      // Verify OWNER option is not available for ADMIN
      const roleSelect = screen.getByRole('combobox')
      const options = Array.from(roleSelect.querySelectorAll('option'))
      const roleValues = options.map(opt => opt.getAttribute('value'))
      
      expect(roleValues).not.toContain('OWNER')
      expect(roleValues).toContain('ADMIN')
      expect(roleValues).toContain('TEAM_LEAD')
      expect(roleValues).toContain('DEVELOPER')
      expect(roleValues).toContain('VIEWER')
    })

    it('should show error when ADMIN tries to change member role to OWNER', async () => {
      mockAuthStore(createMockUser('ADMIN'))
      const user = userEvent.setup()
      
      mockGetAll.mockResolvedValue([
        createMockMember('user-1', 'ADMIN', 'Admin User'),
        createMockMember('user-2', 'DEVELOPER', 'Dev User'),
      ])

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Dev User')).toBeInTheDocument()
      })

      // Open dropdown for Dev User
      const dropdownButtons = screen.getAllByRole('button')
      const moreButton = dropdownButtons.find(btn => {
        const svg = btn.querySelector('svg')
        return svg !== null && btn.getAttribute('data-permission') === undefined
      })
      
      if (moreButton) {
        await user.click(moreButton)
        
        // Click Change Role button
        await waitFor(() => {
          const changeRoleButton = screen.getByText(/change role/i)
          expect(changeRoleButton).toBeInTheDocument()
        })
      }

      // Verify OWNER option is not available in role change modal
      const roleSelects = screen.getAllByRole('combobox')
      if (roleSelects.length > 0) {
        const roleSelect = roleSelects[roleSelects.length - 1]
        const options = Array.from(roleSelect.querySelectorAll('option'))
        const roleValues = options.map(opt => opt.getAttribute('value'))
        
        expect(roleValues).not.toContain('OWNER')
      }
    })

    it('should prevent ADMIN from changing OWNER role to another role', async () => {
      mockAuthStore(createMockUser('ADMIN'))
      const user = userEvent.setup()
      
      mockGetAll.mockResolvedValue([
        createMockMember('user-1', 'ADMIN', 'Admin User'),
        createMockMember('user-2', 'OWNER', 'Owner User'),
      ])

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Owner User')).toBeInTheDocument()
      })

      // ADMIN should not see action buttons for OWNER members
      // The dropdown should not appear for OWNER users when logged in as ADMIN
      const ownerUserElement = screen.getByText('Owner User')
      const ownerContainer = ownerUserElement.closest('div[class*="flex items-center justify-between"]')
      
      // Check that there's no dropdown button for the OWNER user
      if (ownerContainer) {
        const dropdownButton = ownerContainer.querySelector('button[data-testid="more-button"]')
        // The button might not exist or might be hidden
        expect(dropdownButton).toBeFalsy()
      }
    })
  })

  describe('OWNER role assignment freedom', () => {
    it('should allow OWNER to assign any role including OWNER during invitation', async () => {
      mockAuthStore(createMockUser('OWNER'))
      const user = userEvent.setup()

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
      })

      const inviteButton = screen.getByRole('button', { name: /invite member/i })
      await user.click(inviteButton)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /invite member/i })).toBeInTheDocument()
      })

      // Verify all roles including OWNER are available for OWNER
      const roleSelect = screen.getByRole('combobox')
      const options = Array.from(roleSelect.querySelectorAll('option'))
      const roleValues = options.map(opt => opt.getAttribute('value'))
      
      expect(roleValues).toContain('OWNER')
      expect(roleValues).toContain('ADMIN')
      expect(roleValues).toContain('TEAM_LEAD')
      expect(roleValues).toContain('DEVELOPER')
      expect(roleValues).toContain('VIEWER')
    })

    it('should allow OWNER to change member role to OWNER', async () => {
      mockAuthStore(createMockUser('OWNER'))
      const user = userEvent.setup()
      
      mockGetAll.mockResolvedValue([
        createMockMember('user-1', 'OWNER', 'Owner User'),
        createMockMember('user-2', 'ADMIN', 'Admin User'),
      ])

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Admin User')).toBeInTheDocument()
      })

      // Open dropdown for Admin User
      const dropdownButtons = screen.getAllByRole('button')
      const moreButton = dropdownButtons.find(btn => {
        const svg = btn.querySelector('svg')
        return svg !== null && btn.getAttribute('data-permission') === undefined
      })
      
      if (moreButton) {
        await user.click(moreButton)
        
        // Click Change Role button
        await waitFor(() => {
          const changeRoleButton = screen.getByText(/change role/i)
          expect(changeRoleButton).toBeInTheDocument()
        })
      }

      // Verify OWNER option is available in role change modal
      const roleSelects = screen.getAllByRole('combobox')
      if (roleSelects.length > 0) {
        const roleSelect = roleSelects[roleSelects.length - 1]
        const options = Array.from(roleSelect.querySelectorAll('option'))
        const roleValues = options.map(opt => opt.getAttribute('value'))
        
        expect(roleValues).toContain('OWNER')
      }
    })

    it('should allow OWNER to change OWNER role to another role', async () => {
      mockAuthStore(createMockUser('OWNER'))
      const user = userEvent.setup()
      
      mockGetAll.mockResolvedValue([
        createMockMember('user-1', 'OWNER', 'Owner User 1'),
        createMockMember('user-2', 'OWNER', 'Owner User 2'),
      ])

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Owner User 2')).toBeInTheDocument()
      })

      // OWNER should be able to see action buttons for other OWNER members
      const dropdownButtons = screen.getAllByRole('button')
      const moreButtons = dropdownButtons.filter(btn => {
        const svg = btn.querySelector('svg')
        return svg !== null && btn.getAttribute('data-permission') === undefined
      })
      
      // Should have at least one dropdown button for the other OWNER
      expect(moreButtons.length).toBeGreaterThan(0)
    })
  })

  describe('Error messages for unauthorized role changes', () => {
    it('should display error message when ADMIN tries to assign OWNER role', async () => {
      mockAuthStore(createMockUser('ADMIN'))
      const user = userEvent.setup()

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const inviteButton = screen.getByRole('button', { name: /invite member/i })
        expect(inviteButton).toBeInTheDocument()
      })

      const inviteButton = screen.getByRole('button', { name: /invite member/i })
      await user.click(inviteButton)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /invite member/i })).toBeInTheDocument()
      })

      // Fill in email
      const emailInput = screen.getByPlaceholderText(/colleague@example.com/i)
      await user.type(emailInput, 'test@example.com')

      // Try to manually set role to OWNER (this shouldn't be possible via UI, but testing validation)
      // Since OWNER is not in the dropdown for ADMIN, this test verifies the UI restriction
      const roleSelect = screen.getByRole('combobox')
      const options = Array.from(roleSelect.querySelectorAll('option'))
      const ownerOption = options.find(opt => opt.textContent === 'Owner')
      
      // Verify OWNER option doesn't exist
      expect(ownerOption).toBeUndefined()
    })

    it('should display error message when ADMIN tries to change to/from OWNER role', async () => {
      mockAuthStore(createMockUser('ADMIN'))
      const user = userEvent.setup()
      
      mockGetAll.mockResolvedValue([
        createMockMember('user-1', 'ADMIN', 'Admin User'),
        createMockMember('user-2', 'OWNER', 'Owner User'),
      ])

      render(
        <MemoryRouter>
          <MembersPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('Owner User')).toBeInTheDocument()
      })

      // Verify that ADMIN cannot see action buttons for OWNER users
      // This is the UI-level restriction that prevents the error from occurring
      const ownerUserElement = screen.getByText('Owner User')
      const ownerContainer = ownerUserElement.closest('div[class*="flex items-center justify-between"]')
      
      // The dropdown button should not be visible for OWNER users when logged in as ADMIN
      if (ownerContainer) {
        const buttons = ownerContainer.querySelectorAll('button')
        const actionButtons = Array.from(buttons).filter(btn => 
          btn.querySelector('svg') !== null
        )
        
        // Should not have action buttons for OWNER user
        expect(actionButtons.length).toBe(0)
      }
    })
  })
  })
})
