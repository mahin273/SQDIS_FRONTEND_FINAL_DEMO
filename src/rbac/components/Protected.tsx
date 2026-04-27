import type { ReactNode, ReactElement } from 'react'
import { cloneElement, isValidElement } from 'react'
import type { UserRole } from '@/types'
import type { PermissionString } from '../types'
import { usePermission, useRole, useAnyRole } from '../hooks'

/**
 * Props for the Protected component
 */
export interface ProtectedProps {
  /** Permission string to check (e.g., "team:create", "member:delete") */
  permission?: PermissionString
  /** Single required role (alias for requiredRole) */
  role?: UserRole
  /** Array of acceptable roles (alias for requiredRoles) */
  roles?: UserRole[]
  /** Single required role (deprecated: use 'role' instead) */
  requiredRole?: UserRole
  /** Array of acceptable roles (deprecated: use 'roles' instead) */
  requiredRoles?: UserRole[]
  /** Fallback content to render when user lacks permission */
  fallback?: ReactNode
  /** If true, renders children in disabled state instead of hiding them */
  showDisabled?: boolean
  /** Tooltip message to show when disabled (only used with showDisabled) */
  disabledTooltip?: string
  /** Content to render when user has permission */
  children: ReactNode
}

/**
 * Protected wrapper component that conditionally renders children based on permissions
 * 
 * This component checks user permissions and either renders the children or a fallback.
 * It supports three modes of authorization:
 * 1. Permission-based: Check specific permission string
 * 2. Single role: Check if user has required role level or higher
 * 3. Multiple roles: Check if user has any of the required roles
 * 
 * When showDisabled is true, the component will render children in a disabled state
 * with an optional tooltip instead of hiding them completely.
 * 
 * @example
 * ```tsx
 * // Permission-based
 * <Protected permission="team:create" fallback={<div>No access</div>}>
 *   <CreateTeamButton />
 * </Protected>
 * 
 * // Role-based (single role)
 * <Protected role="ADMIN">
 *   <AdminPanel />
 * </Protected>
 * 
 * // Multiple roles
 * <Protected roles={['ADMIN', 'OWNER']}>
 *   <SettingsPage />
 * </Protected>
 * 
 * // Show disabled with tooltip
 * <Protected 
 *   permission="team:delete" 
 *   showDisabled 
 *   disabledTooltip="Admin access required"
 * >
 *   <Button>Delete Team</Button>
 * </Protected>
 * 
 * // Backward compatibility with old prop names
 * <Protected requiredRole="ADMIN">
 *   <AdminPanel />
 * </Protected>
 * ```
 */
export function Protected({
  permission,
  role,
  roles,
  requiredRole,
  requiredRoles,
  fallback = null,
  showDisabled = false,
  disabledTooltip = 'You do not have permission to perform this action',
  children,
}: ProtectedProps) {
  // Support both new prop names (role/roles) and old prop names (requiredRole/requiredRoles)
  const effectiveRole = role || requiredRole
  const effectiveRoles = roles || requiredRoles

  const permissionResult = usePermission(permission || '')
  const hasRole = useRole(effectiveRole || 'VIEWER')
  const hasAnyRole = useAnyRole(effectiveRoles || [])

  // Determine if user has access based on the provided props
  let hasAccess = false

  if (permission) {
    // Permission-based check takes precedence
    hasAccess = permissionResult.hasPermission
  } else if (effectiveRole) {
    // Single role check
    hasAccess = hasRole
  } else if (effectiveRoles && effectiveRoles.length > 0) {
    // Multiple roles check
    hasAccess = hasAnyRole
  } else {
    // No restrictions specified, allow access
    hasAccess = true
  }

  if (!hasAccess) {
    // If showDisabled is true, render children in disabled state with tooltip
    if (showDisabled) {
      // Try to clone the child element and add disabled props
      if (isValidElement(children)) {
        return cloneElement(children as ReactElement<any>, {
          disabled: true,
          title: disabledTooltip,
          'aria-disabled': true,
        })
      }
      // If children is not a valid element, just render it as-is
      // (it won't be interactive anyway)
      return <>{children}</>
    }
    
    // Otherwise, render fallback
    return <>{fallback}</>
  }

  return <>{children}</>
}
