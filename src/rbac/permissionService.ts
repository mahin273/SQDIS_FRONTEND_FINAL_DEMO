import type { UserRole } from '@/types'
import type { PermissionContext, PermissionCheckResult, PermissionString } from './types'
import { PERMISSION_MATRIX, ROLE_HIERARCHY, hasRoleLevel } from './config'

/**
 * Permission Service
 * 
 * Centralized service for checking user permissions and roles.
 * Handles both direct permission checks and contextual permissions (e.g., own team, own data).
 */
export class PermissionService {
  /**
   * Check if user has a specific permission
   * 
   * @param permission - Permission string to check (e.g., "team:create", "team:edit:own")
   * @param context - Permission context containing user role and additional context
   * @returns Result indicating if user has permission and optional reason if denied
   */
  hasPermission(
    permission: PermissionString,
    context: PermissionContext
  ): PermissionCheckResult {
    const { role } = context

    // Safety check: ensure role exists in permission matrix
    if (!role || !PERMISSION_MATRIX[role]) {
      return {
        hasPermission: false,
        reason: `Invalid or missing role: ${role}`,
      }
    }

    // Get allowed permissions for the user's role
    const allowedPermissions = PERMISSION_MATRIX[role]

    // Check exact permission match
    if (allowedPermissions.includes(permission)) {
      return { hasPermission: true }
    }

    // Check for contextual permissions (e.g., "team:edit:own")
    const contextualResult = this.checkContextualPermission(permission, context)
    if (contextualResult.hasPermission) {
      return contextualResult
    }

    return {
      hasPermission: false,
      reason: `Role ${role} does not have permission: ${permission}`,
    }
  }

  /**
   * Check contextual permissions (e.g., own team, own data)
   * 
   * This method handles permissions with scope modifiers like :own, :team, :profile
   * It checks if the user has the contextual version of the permission in their role.
   * 
   * @param permission - Permission string to check
   * @param context - Permission context
   * @returns Result indicating if user has the contextual permission
   */
  private checkContextualPermission(
    permission: PermissionString,
    context: PermissionContext
  ): PermissionCheckResult {
    const parts = permission.split(':')
    const [category, action, scope] = parts

    // If no scope specified, not a contextual permission
    if (!scope) {
      return { hasPermission: false }
    }

    // Safety check: ensure role exists in permission matrix
    if (!context.role || !PERMISSION_MATRIX[context.role]) {
      return { hasPermission: false }
    }

    // Check if user has the contextual version of the permission
    const contextualPermission = `${category}:${action}:${scope}`
    const allowedPermissions = PERMISSION_MATRIX[context.role]

    if (allowedPermissions.includes(contextualPermission)) {
      return { hasPermission: true }
    }

    // Check if user has the broader permission without scope
    // For example, if checking "team:edit:own" and user has "team:edit"
    const broaderPermission = `${category}:${action}`
    if (allowedPermissions.includes(broaderPermission)) {
      return { hasPermission: true }
    }

    return { hasPermission: false }
  }

  /**
   * Check if user has required role level
   * 
   * Uses role hierarchy to determine if user's role is at or above the required level.
   * 
   * @param userRole - User's current role
   * @param requiredRole - Required role level
   * @returns True if user has required role level or higher
   */
  hasRole(userRole: UserRole, requiredRole: UserRole): boolean {
    // Safety check: ensure both roles exist in hierarchy
    if (!userRole || !requiredRole || !ROLE_HIERARCHY[userRole] || !ROLE_HIERARCHY[requiredRole]) {
      return false
    }
    return hasRoleLevel(userRole, requiredRole)
  }

  /**
   * Check if user has any of the required roles
   * 
   * @param userRole - User's current role
   * @param requiredRoles - Array of acceptable roles
   * @returns True if user has any of the required roles
   */
  hasAnyRole(userRole: UserRole, requiredRoles: UserRole[]): boolean {
    return requiredRoles.some((role) => this.hasRole(userRole, role))
  }

  /**
   * Get all permissions for a role
   * 
   * @param role - Role to get permissions for
   * @returns Array of permission strings granted to the role
   */
  getPermissionsForRole(role: UserRole): PermissionString[] {
    // Safety check: ensure role exists in permission matrix
    if (!role || !PERMISSION_MATRIX[role]) {
      return []
    }
    return PERMISSION_MATRIX[role]
  }
}

/**
 * Singleton instance of PermissionService
 */
export const permissionService = new PermissionService()
