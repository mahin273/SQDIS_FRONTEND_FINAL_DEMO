import type { ButtonHTMLAttributes } from 'react'
import type { UserRole } from '@/types'
import type { PermissionString } from '../types'
import { usePermission, useRole } from '../hooks'
import { Button, type ButtonProps } from '@/components/ui'

/**
 * Props for the ProtectedButton component
 */
export interface ProtectedButtonProps extends Omit<ButtonProps, 'disabled'> {
  /** Permission string to check (e.g., "team:create", "member:delete") */
  permission?: PermissionString
  /** Required role level */
  requiredRole?: UserRole
  /** If true, hide button when unauthorized; if false, disable it */
  hideIfUnauthorized?: boolean
  /** Original disabled state (will be combined with permission check) */
  disabled?: boolean
}

/**
 * Protected button component that disables or hides based on permissions
 * 
 * This component wraps the standard Button component and adds permission checking.
 * By default, it disables the button when the user lacks permission.
 * Set hideIfUnauthorized to true to completely hide the button instead.
 * 
 * @example
 * ```tsx
 * // Disabled when unauthorized
 * <ProtectedButton permission="team:create" onClick={handleCreate}>
 *   Create Team
 * </ProtectedButton>
 * 
 * // Hidden when unauthorized
 * <ProtectedButton 
 *   permission="team:delete" 
 *   hideIfUnauthorized 
 *   onClick={handleDelete}
 * >
 *   Delete Team
 * </ProtectedButton>
 * 
 * // Role-based
 * <ProtectedButton requiredRole="ADMIN" onClick={handleAdminAction}>
 *   Admin Action
 * </ProtectedButton>
 * ```
 */
export function ProtectedButton({
  permission,
  requiredRole,
  hideIfUnauthorized = false,
  disabled = false,
  title,
  children,
  ...buttonProps
}: ProtectedButtonProps) {
  const permissionResult = usePermission(permission || '')
  const hasRole = useRole(requiredRole || 'VIEWER')

  // Determine if user has access
  const hasAccess = permission
    ? permissionResult.hasPermission
    : requiredRole
      ? hasRole
      : true

  // If unauthorized and should hide, return null
  if (!hasAccess && hideIfUnauthorized) {
    return null
  }

  // Determine the title attribute
  const buttonTitle = !hasAccess
    ? 'You do not have permission to perform this action'
    : title

  return (
    <Button
      {...buttonProps}
      disabled={!hasAccess || disabled}
      title={buttonTitle}
    >
      {children}
    </Button>
  )
}
