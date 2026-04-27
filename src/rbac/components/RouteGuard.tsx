import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { UserRole } from '@/types'
import type { PermissionString } from '../types'
import { usePermission, useRole, useAnyRole } from '../hooks'
import { useAuthStore } from '@/stores/authStore'
import { logAuthzFailure } from '../errors'

/**
 * Props for the RouteGuard component
 */
export interface RouteGuardProps {
  /** Single required role */
  requiredRole?: UserRole
  /** Array of acceptable roles */
  requiredRoles?: UserRole[]
  /** Permission string to check */
  permission?: PermissionString
  /** Path to redirect to when access is denied (default: '/forbidden') */
  redirectTo?: string
  /** Content to render when user has permission */
  children: ReactNode
}

/**
 * RouteGuard component that protects routes based on role requirements
 * 
 * This component checks user permissions and either renders the children or redirects
 * to an unauthorized page. It supports three modes of authorization:
 * 1. Permission-based: Check specific permission string
 * 2. Single role: Check if user has required role level or higher
 * 3. Multiple roles: Check if user has any of the required roles
 * 
 * When access is denied, the component redirects to the specified path (default: '/forbidden')
 * and logs the authorization failure for audit purposes.
 * 
 * @example
 * ```tsx
 * // Permission-based
 * <Route path="/admin" element={
 *   <RouteGuard permission="admin:access">
 *     <AdminDashboard />
 *   </RouteGuard>
 * } />
 * 
 * // Single role
 * <Route path="/admin" element={
 *   <RouteGuard requiredRole="ADMIN">
 *     <AdminDashboard />
 *   </RouteGuard>
 * } />
 * 
 * // Multiple roles
 * <Route path="/settings" element={
 *   <RouteGuard requiredRoles={['ADMIN', 'OWNER']}>
 *     <SettingsPage />
 *   </RouteGuard>
 * } />
 * 
 * // Custom redirect
 * <Route path="/owner" element={
 *   <RouteGuard requiredRole="OWNER" redirectTo="/unauthorized">
 *     <OwnerPanel />
 *   </RouteGuard>
 * } />
 * ```
 */
export function RouteGuard({
  requiredRole,
  requiredRoles,
  permission,
  redirectTo = '/forbidden',
  children,
}: RouteGuardProps) {
  const user = useAuthStore((state) => state.user)
  const location = useLocation()

  const permissionResult = usePermission(permission || '')
  const hasRole = useRole(requiredRole || 'VIEWER')
  const hasAnyRole = useAnyRole(requiredRoles || [])

  // Determine if user has access based on the provided props
  let hasAccess = true

  if (permission) {
    // Permission-based check takes precedence
    hasAccess = permissionResult.hasPermission
  } else if (requiredRole) {
    // Single role check
    hasAccess = hasRole
  } else if (requiredRoles && requiredRoles.length > 0) {
    // Multiple roles check
    hasAccess = hasAnyRole
  }

  if (!hasAccess) {
    // Log authorization failure
    if (user) {
      logAuthzFailure({
        userId: user.id,
        userRole: user.role,
        attemptedAction: 'route_access',
        attemptedRoute: location.pathname,
        reason: permission
          ? `Missing permission: ${permission}`
          : requiredRole
          ? `Requires role: ${requiredRole}`
          : `Requires one of roles: ${requiredRoles?.join(', ')}`,
      })
    }

    return <Navigate to={redirectTo} replace />
  }

  return <>{children}</>
}
