import type { ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import type { UserRole } from '@/types'
import type { PermissionString } from '../types'
import { usePermission, useRole } from '../hooks'

/**
 * Props for the ProtectedLink component
 */
export interface ProtectedLinkProps extends Omit<LinkProps, 'to'> {
  /** Target route path */
  to: string
  /** Permission string to check (e.g., "team:view", "project:view") */
  permission?: PermissionString
  /** Required role level */
  requiredRole?: UserRole
  /** Link content */
  children: ReactNode
  /** Optional CSS class name */
  className?: string
}

/**
 * Protected link component that conditionally renders based on permissions
 * 
 * This component wraps React Router's Link component and adds permission checking.
 * If the user lacks the required permission or role, the link is not rendered (returns null).
 * This prevents users from seeing navigation links to pages they cannot access.
 * 
 * @example
 * ```tsx
 * // Permission-based link
 * <ProtectedLink to="/teams/create" permission="team:create">
 *   Create New Team
 * </ProtectedLink>
 * 
 * // Role-based link
 * <ProtectedLink to="/admin/settings" requiredRole="ADMIN">
 *   Admin Settings
 * </ProtectedLink>
 * 
 * // With custom styling
 * <ProtectedLink 
 *   to="/projects" 
 *   permission="project:view"
 *   className="text-blue-500 hover:underline"
 * >
 *   View Projects
 * </ProtectedLink>
 * ```
 */
export function ProtectedLink({
  to,
  permission,
  requiredRole,
  children,
  className,
  ...linkProps
}: ProtectedLinkProps) {
  const permissionResult = usePermission(permission || '')
  const hasRole = useRole(requiredRole || 'VIEWER')

  // Determine if user has access
  const hasAccess = permission
    ? permissionResult.hasPermission
    : requiredRole
      ? hasRole
      : true

  // If user lacks access, don't render the link
  if (!hasAccess) {
    return null
  }

  return (
    <Link to={to} className={className} {...linkProps}>
      {children}
    </Link>
  )
}
