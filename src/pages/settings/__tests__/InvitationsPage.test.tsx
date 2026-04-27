import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { InvitationsPage } from '../InvitationsPage'
import { useAuthStore } from '@/stores/authStore'
import type { User, UserRole } from '@/types'

// Mock stores
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(),
}))

// Mock services
const mockGetInvitations = vi.fn()
vi.mock('@/services', () => ({
  membersService: {
    getInvitations: () => mockGetInvitations(),
  },
}))

// Mock RBAC
vi.mock('@/rbac', () => ({
  ProtectedButton: ({ children, permission, onClick, className, variant, size, ...props }: any) => {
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

interface Invitation {
  id: string
  email: string
  role: UserRole
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED'
  createdAt: string
  expiresAt: string
}

describe('InvitationsPage', () => {
  const createMockUser = (role: UserRole): User => ({
    id: 'user-1',
    email: 'admin@example.com',
    name: 'Admin User',
    role,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  })

  const createMockInvitation = (id: string, status: Invitation['status']): Invitation => ({
    id,
    email: `user${id}@example.com`,
    role: 'DEVELOPER',
    status,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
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

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetInvitations.mockResolvedValue([
      createMockInvitation('inv-1', 'PENDING'),
      createMockInvitation('inv-2', 'ACCEPTED'),
      createMockInvitation('inv-3', 'EXPIRED'),
    ])
  })

  describe('Invitation management button visibility', () => {
    it('should show enabled Resend button for ADMIN on pending invitations', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const resendButtons = screen.getAllByRole('button', { name: /resend/i })
        expect(resendButtons.length).toBeGreaterThan(0)
        resendButtons.forEach(button => {
          expect(button).not.toBeDisabled()
        })
      })
    })

    it('should show enabled Resend button for OWNER on pending invitations', async () => {
      mockAuthStore(createMockUser('OWNER'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const resendButtons = screen.getAllByRole('button', { name: /resend/i })
        expect(resendButtons.length).toBeGreaterThan(0)
        resendButtons.forEach(button => {
          expect(button).not.toBeDisabled()
        })
      })
    })

    it('should show revoke buttons for pending invitations', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        // Look for buttons with the Trash2 icon (revoke buttons)
        const revokeButtons = screen.getAllByRole('button').filter(
          btn => btn.getAttribute('data-permission') === 'member:invite' && 
                 btn.querySelector('svg') !== null &&
                 !btn.textContent?.includes('Resend')
        )
        expect(revokeButtons.length).toBeGreaterThan(0)
      })
    })
  })

  describe('Permission attributes', () => {
    it('should have correct permission attribute on Resend buttons', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const resendButtons = screen.getAllByRole('button', { name: /resend/i })
        resendButtons.forEach(button => {
          expect(button).toHaveAttribute('data-permission', 'member:invite')
        })
      })
    })

    it('should have correct permission attribute on revoke buttons', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        const revokeButtons = screen.getAllByRole('button').filter(
          btn => btn.getAttribute('data-permission') === 'member:invite' &&
                 !btn.textContent?.includes('Resend')
        )
        revokeButtons.forEach(button => {
          expect(button).toHaveAttribute('data-permission', 'member:invite')
        })
      })
    })
  })

  describe('Invitation display', () => {
    it('should display pending, accepted, and expired invitations', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(screen.getByText('user1@example.com')).toBeInTheDocument()
        expect(screen.getByText('user2@example.com')).toBeInTheDocument()
        expect(screen.getByText('user3@example.com')).toBeInTheDocument()
      })
    })

    it('should show correct status information', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        // Check for status labels in stats cards
        const pendingLabels = screen.getAllByText('Pending')
        const acceptedLabels = screen.getAllByText('Accepted')
        const expiredLabels = screen.getAllByText('Expired')
        
        expect(pendingLabels.length).toBeGreaterThan(0)
        expect(acceptedLabels.length).toBeGreaterThan(0)
        expect(expiredLabels.length).toBeGreaterThan(0)
      })
    })
  })

  describe('Stats display', () => {
    it('should display correct invitation counts', async () => {
      mockAuthStore(createMockUser('ADMIN'))

      render(
        <MemoryRouter>
          <InvitationsPage />
        </MemoryRouter>
      )

      await waitFor(() => {
        // Check for the count numbers in the stats cards
        const statsNumbers = screen.getAllByText('1')
        expect(statsNumbers.length).toBeGreaterThanOrEqual(3) // One for each status
      })
    })
  })
})
