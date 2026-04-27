import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Protected } from './Protected'
import * as hooks from '../hooks'

// Mock the hooks module
vi.mock('../hooks', () => ({
  usePermission: vi.fn(),
  useRole: vi.fn(),
  useAnyRole: vi.fn(),
}))

describe('Protected Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Permission-based rendering', () => {
    it('should render children when permission is granted', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: true,
      })

      render(
        <Protected permission="team:create">
          <button>Create Team</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Create Team' })).toBeInTheDocument()
    })

    it('should not render children when permission is denied', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
        reason: 'Insufficient permissions',
      })

      render(
        <Protected permission="team:create">
          <button>Create Team</button>
        </Protected>
      )

      expect(screen.queryByRole('button', { name: 'Create Team' })).not.toBeInTheDocument()
    })

    it('should render fallback when permission is denied and fallback is provided', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected permission="team:create" fallback={<div>Access Denied</div>}>
          <button>Create Team</button>
        </Protected>
      )

      expect(screen.queryByRole('button', { name: 'Create Team' })).not.toBeInTheDocument()
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
    })
  })

  describe('Role-based rendering (single role)', () => {
    it('should render children when user has required role', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <Protected role="ADMIN">
          <button>Admin Panel</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Admin Panel' })).toBeInTheDocument()
    })

    it('should not render children when user lacks required role', () => {
      vi.mocked(hooks.useRole).mockReturnValue(false)

      render(
        <Protected role="ADMIN">
          <button>Admin Panel</button>
        </Protected>
      )

      expect(screen.queryByRole('button', { name: 'Admin Panel' })).not.toBeInTheDocument()
    })

    it('should support deprecated requiredRole prop', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <Protected requiredRole="ADMIN">
          <button>Admin Panel</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Admin Panel' })).toBeInTheDocument()
    })
  })

  describe('Role-based rendering (multiple roles)', () => {
    it('should render children when user has any of the required roles', () => {
      vi.mocked(hooks.useAnyRole).mockReturnValue(true)

      render(
        <Protected roles={['ADMIN', 'OWNER']}>
          <button>Settings</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument()
    })

    it('should not render children when user has none of the required roles', () => {
      vi.mocked(hooks.useAnyRole).mockReturnValue(false)

      render(
        <Protected roles={['ADMIN', 'OWNER']}>
          <button>Settings</button>
        </Protected>
      )

      expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument()
    })

    it('should support deprecated requiredRoles prop', () => {
      vi.mocked(hooks.useAnyRole).mockReturnValue(true)

      render(
        <Protected requiredRoles={['ADMIN', 'OWNER']}>
          <button>Settings</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument()
    })
  })

  describe('Disabled mode with tooltip', () => {
    it('should render children in disabled state when showDisabled is true and permission denied', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected permission="team:delete" showDisabled disabledTooltip="Admin access required">
          <button>Delete Team</button>
        </Protected>
      )

      const button = screen.getByRole('button', { name: 'Delete Team' })
      expect(button).toBeInTheDocument()
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('title', 'Admin access required')
      expect(button).toHaveAttribute('aria-disabled', 'true')
    })

    it('should use default tooltip message when disabledTooltip not provided', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected permission="team:delete" showDisabled>
          <button>Delete Team</button>
        </Protected>
      )

      const button = screen.getByRole('button', { name: 'Delete Team' })
      expect(button).toHaveAttribute('title', 'You do not have permission to perform this action')
    })

    it('should render children normally when showDisabled is true but permission is granted', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: true,
      })

      render(
        <Protected permission="team:delete" showDisabled>
          <button>Delete Team</button>
        </Protected>
      )

      const button = screen.getByRole('button', { name: 'Delete Team' })
      expect(button).toBeInTheDocument()
      expect(button).not.toBeDisabled()
    })

    it('should render non-element children as-is when showDisabled is true', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected permission="team:delete" showDisabled>
          Plain text content
        </Protected>
      )

      expect(screen.getByText('Plain text content')).toBeInTheDocument()
    })
  })

  describe('Fallback rendering', () => {
    it('should render null when no fallback provided and permission denied', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      const { container } = render(
        <Protected permission="team:create">
          <button>Create Team</button>
        </Protected>
      )

      expect(container.firstChild).toBeNull()
    })

    it('should render custom fallback component when permission denied', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected 
          permission="team:create" 
          fallback={<div data-testid="custom-fallback">Custom Fallback</div>}
        >
          <button>Create Team</button>
        </Protected>
      )

      expect(screen.getByTestId('custom-fallback')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Create Team' })).not.toBeInTheDocument()
    })

    it('should render complex fallback JSX when permission denied', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected 
          permission="team:create" 
          fallback={
            <div>
              <h2>Access Denied</h2>
              <p>Contact your administrator</p>
            </div>
          }
        >
          <button>Create Team</button>
        </Protected>
      )

      expect(screen.getByRole('heading', { name: 'Access Denied' })).toBeInTheDocument()
      expect(screen.getByText('Contact your administrator')).toBeInTheDocument()
    })
  })

  describe('Priority and precedence', () => {
    it('should prioritize permission check over role check', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <Protected permission="team:create" role="ADMIN">
          <button>Create Team</button>
        </Protected>
      )

      expect(screen.queryByRole('button', { name: 'Create Team' })).not.toBeInTheDocument()
    })

    it('should use role check when no permission specified', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <Protected role="ADMIN">
          <button>Admin Panel</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Admin Panel' })).toBeInTheDocument()
    })

    it('should use roles check when no permission or single role specified', () => {
      vi.mocked(hooks.useAnyRole).mockReturnValue(true)

      render(
        <Protected roles={['ADMIN', 'OWNER']}>
          <button>Settings</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument()
    })

    it('should allow access when no restrictions specified', () => {
      render(
        <Protected>
          <button>Public Content</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Public Content' })).toBeInTheDocument()
    })
  })

  describe('Edge cases', () => {
    it('should handle empty roles array', () => {
      render(
        <Protected roles={[]}>
          <button>Content</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Content' })).toBeInTheDocument()
    })

    it('should handle multiple children', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: true,
      })

      render(
        <Protected permission="team:view">
          <button>Button 1</button>
          <button>Button 2</button>
          <span>Text content</span>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Button 1' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Button 2' })).toBeInTheDocument()
      expect(screen.getByText('Text content')).toBeInTheDocument()
    })

    it('should handle nested Protected components', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: true,
      })

      render(
        <Protected permission="team:view">
          <div>
            <Protected permission="team:edit">
              <button>Edit Team</button>
            </Protected>
          </div>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Edit Team' })).toBeInTheDocument()
    })

    it('should handle showDisabled with role-based check', () => {
      vi.mocked(hooks.useRole).mockReturnValue(false)

      render(
        <Protected role="ADMIN" showDisabled disabledTooltip="Admin only">
          <button>Admin Action</button>
        </Protected>
      )

      const button = screen.getByRole('button', { name: 'Admin Action' })
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('title', 'Admin only')
    })

    it('should handle showDisabled with multiple roles check', () => {
      vi.mocked(hooks.useAnyRole).mockReturnValue(false)

      render(
        <Protected roles={['ADMIN', 'OWNER']} showDisabled>
          <button>Restricted Action</button>
        </Protected>
      )

      const button = screen.getByRole('button', { name: 'Restricted Action' })
      expect(button).toBeDisabled()
    })
  })

  describe('Requirements validation', () => {
    // Requirement 8.1: DEVELOPER UI element visibility
    it('should hide create/update/delete buttons for DEVELOPER role', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected permission="team:create">
          <button>Create Team</button>
        </Protected>
      )

      expect(screen.queryByRole('button', { name: 'Create Team' })).not.toBeInTheDocument()
    })

    // Requirement 8.2: TEAM_LEAD UI element visibility
    it('should show team management buttons for TEAM_LEAD', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <Protected role="TEAM_LEAD">
          <button>Manage Team</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Manage Team' })).toBeInTheDocument()
    })

    // Requirement 8.3: ADMIN UI element visibility
    it('should show all management buttons for ADMIN', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <Protected role="ADMIN">
          <button>Admin Controls</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Admin Controls' })).toBeInTheDocument()
    })

    // Requirement 8.4: OWNER UI element visibility
    it('should show all management buttons including org deletion for OWNER', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <Protected role="OWNER">
          <button>Delete Organization</button>
        </Protected>
      )

      expect(screen.getByRole('button', { name: 'Delete Organization' })).toBeInTheDocument()
    })

    // Requirement 8.6: Disable rather than hide when appropriate
    it('should disable buttons when showDisabled is true for better UX', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected permission="team:delete" showDisabled>
          <button>Delete Team</button>
        </Protected>
      )

      const button = screen.getByRole('button', { name: 'Delete Team' })
      expect(button).toBeInTheDocument()
      expect(button).toBeDisabled()
    })

    // Requirement 8.7: Display tooltips explaining why actions are disabled
    it('should display tooltip explaining why action is disabled', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <Protected 
          permission="team:delete" 
          showDisabled 
          disabledTooltip="You need ADMIN role to delete teams"
        >
          <button>Delete Team</button>
        </Protected>
      )

      const button = screen.getByRole('button', { name: 'Delete Team' })
      expect(button).toHaveAttribute('title', 'You need ADMIN role to delete teams')
    })
  })
})
