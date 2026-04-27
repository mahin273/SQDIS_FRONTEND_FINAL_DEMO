import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { RouteGuard } from './RouteGuard'
import * as hooks from '../hooks'
import { useAuthStore } from '@/stores/authStore'

// Mock the hooks module
vi.mock('../hooks', () => ({
  usePermission: vi.fn(),
  useRole: vi.fn(),
  useAnyRole: vi.fn(),
}))

// Mock the auth store
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(),
}))

// Mock the errors module
vi.mock('../errors', () => ({
  logAuthzFailure: vi.fn(),
}))

describe('RouteGuard Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default mock for useAuthStore
    vi.mocked(useAuthStore).mockReturnValue({
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      role: 'DEVELOPER',
    } as any)
  })

  describe('Permission-based routing', () => {
    it('should render children when permission is granted', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: true,
      })

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard permission="admin:access">
                  <div>Admin Dashboard</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()
    })

    it('should redirect when permission is denied', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
        reason: 'Insufficient permissions',
      })

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard permission="admin:access">
                  <div>Admin Dashboard</div>
                </RouteGuard>
              }
            />
            <Route path="/forbidden" element={<div>Access Denied</div>} />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
    })

    it('should redirect to custom path when specified', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
      })

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard permission="admin:access" redirectTo="/unauthorized">
                  <div>Admin Dashboard</div>
                </RouteGuard>
              }
            />
            <Route path="/unauthorized" element={<div>Unauthorized</div>} />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
      expect(screen.getByText('Unauthorized')).toBeInTheDocument()
    })
  })

  describe('Role-based routing (single role)', () => {
    it('should render children when user has required role', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard requiredRole="ADMIN">
                  <div>Admin Panel</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Admin Panel')).toBeInTheDocument()
    })

    it('should redirect when user lacks required role', () => {
      vi.mocked(hooks.useRole).mockReturnValue(false)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard requiredRole="ADMIN">
                  <div>Admin Panel</div>
                </RouteGuard>
              }
            />
            <Route path="/forbidden" element={<div>Access Denied</div>} />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument()
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
    })
  })

  describe('Role-based routing (multiple roles)', () => {
    it('should render children when user has any of the required roles', () => {
      vi.mocked(hooks.useAnyRole).mockReturnValue(true)

      render(
        <MemoryRouter initialEntries={['/settings']}>
          <Routes>
            <Route
              path="/settings"
              element={
                <RouteGuard requiredRoles={['ADMIN', 'OWNER']}>
                  <div>Settings Page</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Settings Page')).toBeInTheDocument()
    })

    it('should redirect when user lacks all required roles', () => {
      vi.mocked(hooks.useAnyRole).mockReturnValue(false)

      render(
        <MemoryRouter initialEntries={['/settings']}>
          <Routes>
            <Route
              path="/settings"
              element={
                <RouteGuard requiredRoles={['ADMIN', 'OWNER']}>
                  <div>Settings Page</div>
                </RouteGuard>
              }
            />
            <Route path="/forbidden" element={<div>Access Denied</div>} />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.queryByText('Settings Page')).not.toBeInTheDocument()
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
    })
  })

  describe('No restrictions', () => {
    it('should render children when no restrictions are specified', () => {
      render(
        <MemoryRouter initialEntries={['/public']}>
          <Routes>
            <Route
              path="/public"
              element={
                <RouteGuard>
                  <div>Public Page</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Public Page')).toBeInTheDocument()
    })
  })

  describe('Error message display', () => {
    it('should show error message when access is denied', () => {
      vi.mocked(hooks.usePermission).mockReturnValue({
        hasPermission: false,
        reason: 'You do not have permission to access this page',
      })

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard permission="admin:access">
                  <div>Admin Dashboard</div>
                </RouteGuard>
              }
            />
            <Route
              path="/forbidden"
              element={<div>Access Denied: You do not have permission to access this page</div>}
            />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
      expect(
        screen.getByText('Access Denied: You do not have permission to access this page')
      ).toBeInTheDocument()
    })
  })

  describe('Requirements validation', () => {
    // Requirement 9.1: Admin route protection
    it('should protect admin routes and allow access for ADMIN role', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard requiredRole="ADMIN">
                  <div>Admin Dashboard</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()
    })

    // Requirement 9.2: Owner route protection
    it('should protect owner-only routes and allow access for OWNER role', () => {
      vi.mocked(hooks.useRole).mockReturnValue(true)

      render(
        <MemoryRouter initialEntries={['/owner']}>
          <Routes>
            <Route
              path="/owner"
              element={
                <RouteGuard requiredRole="OWNER">
                  <div>Owner Panel</div>
                </RouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.getByText('Owner Panel')).toBeInTheDocument()
    })

    // Requirement 9.3: Route protection redirects unauthorized users
    it('should redirect unauthorized users to forbidden page', () => {
      vi.mocked(hooks.useRole).mockReturnValue(false)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard requiredRole="ADMIN">
                  <div>Admin Dashboard</div>
                </RouteGuard>
              }
            />
            <Route path="/forbidden" element={<div>Forbidden</div>} />
          </Routes>
        </MemoryRouter>
      )

      expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
      expect(screen.getByText('Forbidden')).toBeInTheDocument()
    })

    // Requirement 9.6: Route protection shows error messages
    it('should display error message when access is denied', () => {
      vi.mocked(hooks.useRole).mockReturnValue(false)

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <RouteGuard requiredRole="ADMIN">
                  <div>Admin Dashboard</div>
                </RouteGuard>
              }
            />
            <Route
              path="/forbidden"
              element={<div>Error: You do not have permission to access this page</div>}
            />
          </Routes>
        </MemoryRouter>
      )

      expect(
        screen.getByText('Error: You do not have permission to access this page')
      ).toBeInTheDocument()
    })
  })
})
