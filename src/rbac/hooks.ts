import { useMemo } from 'react'
import type { UserRole } from '@/types'
import { useAuthStore } from '@/stores/authStore'
import { useOrganizationStore } from '@/stores/organizationStore'
import { permissionService } from './permissionService'
import type { PermissionString, PermissionContext, PermissionCheckResult } from './types'
import type { NavItemConfig } from './navigationConfig'
import { NAV_CONFIG } from './navigationConfig'

/**
 * Hook to check if user has a specific permission
 * 
 * @param permission - Permission string to check (e.g., "team:create", "member:delete")
 * @returns Permission check result with hasPermission boolean and optional reason
 * 
 * @example
 * ```tsx
 * const { hasPermission, reason } = usePermission('team:create')
 * if (hasPermission) {
 *   // Show create team button
 * }
 * ```
 */
export function usePermission(permission: PermissionString): PermissionCheckResult {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  return useMemo(() => {
    if (!user || !currentOrganization) {
      return { hasPermission: false, reason: 'User not authenticated' }
    }

    // Get role from organization membership, fallback to user.role
    const role = currentOrganization.role || user.role

    if (!role) {
      return { hasPermission: false, reason: 'User role not found' }
    }

    const context: PermissionContext = {
      userId: user.id,
      role,
      organizationId: currentOrganization.id,
      // TODO: Add team membership context when available
    }

    return permissionService.hasPermission(permission, context)
  }, [user, currentOrganization, permission])
}

/**
 * Hook to check if user has required role level
 * 
 * Uses role hierarchy to determine if user's role is at or above the required level.
 * 
 * @param requiredRole - Required role level
 * @returns True if user has required role level or higher
 * 
 * @example
 * ```tsx
 * const isAdmin = useRole('ADMIN')
 * if (isAdmin) {
 *   // Show admin features
 * }
 * ```
 */
export function useRole(requiredRole: UserRole): boolean {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  return useMemo(() => {
    if (!user) return false
    // Get role from organization membership, fallback to user.role
    const role = currentOrganization?.role || user.role
    if (!role) return false
    return permissionService.hasRole(role, requiredRole)
  }, [user, currentOrganization, requiredRole])
}

/**
 * Hook to check if user has any of the required roles
 * 
 * @param requiredRoles - Array of acceptable roles
 * @returns True if user has any of the required roles
 * 
 * @example
 * ```tsx
 * const canManageTeams = useAnyRole(['ADMIN', 'OWNER', 'TEAM_LEAD'])
 * if (canManageTeams) {
 *   // Show team management features
 * }
 * ```
 */
export function useAnyRole(requiredRoles: UserRole[]): boolean {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  return useMemo(() => {
    if (!user) return false
    // Get role from organization membership, fallback to user.role
    const role = currentOrganization?.role || user.role
    if (!role) return false
    return permissionService.hasAnyRole(role, requiredRoles)
  }, [user, currentOrganization, requiredRoles])
}

/**
 * Hook to get current user's role
 * 
 * @returns Current user's role or null if not authenticated
 * 
 * @example
 * ```tsx
 * const role = useCurrentRole()
 * return <div>Your role: {role}</div>
 * ```
 */
export function useCurrentRole(): UserRole | null {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)
  // Get role from organization membership, fallback to user.role
  return currentOrganization?.role || user?.role || null
}

/**
 * Hook to check multiple permissions at once
 * 
 * Useful for batch permission checking to avoid multiple hook calls.
 * 
 * @param permissions - Array of permission strings to check
 * @returns Object mapping each permission to its authorization status
 * 
 * @example
 * ```tsx
 * const perms = usePermissions(['team:create', 'team:edit', 'team:delete'])
 * if (perms['team:create']) {
 *   // Show create button
 * }
 * if (perms['team:edit']) {
 *   // Show edit button
 * }
 * ```
 */
export function usePermissions(permissions: PermissionString[]): Record<string, boolean> {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  return useMemo(() => {
    if (!user || !currentOrganization) {
      return permissions.reduce((acc, p) => ({ ...acc, [p]: false }), {})
    }

    const context: PermissionContext = {
      userId: user.id,
      role: user.role,
      organizationId: currentOrganization.id,
      // TODO: Add team membership context when available
    }

    return permissions.reduce((acc, permission) => {
      const result = permissionService.hasPermission(permission, context)
      return { ...acc, [permission]: result.hasPermission }
    }, {} as Record<string, boolean>)
  }, [user, currentOrganization, permissions])
}

/**
 * Hook to filter navigation items based on user permissions
 * 
 * Filters the navigation configuration to show only items the user has access to.
 * Uses permission service for permission checks and memoizes results for performance.
 * 
 * @returns Array of navigation items the user has permission to access
 * 
 * @example
 * ```tsx
 * const navItems = useFilteredNavigation()
 * return (
 *   <nav>
 *     {navItems.map(item => (
 *       <NavLink key={item.path} to={item.path}>
 *         {item.icon} {item.label}
 *       </NavLink>
 *     ))}
 *   </nav>
 * )
 * ```
 */
export function useFilteredNavigation(): NavItemConfig[] {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  return useMemo(() => {
    // Debug logging
    console.log('[useFilteredNavigation] User:', user)
    console.log('[useFilteredNavigation] Organization:', currentOrganization)
    
    // Get role from organization membership, fallback to user.role
    const role = currentOrganization?.role || user?.role
    console.log('[useFilteredNavigation] User role:', role)

    // If no user, return empty array
    if (!user) {
      console.log('[useFilteredNavigation] No user, returning empty array')
      return []
    }

    // If no organization, show only items without permission requirements
    if (!currentOrganization) {
      console.log('[useFilteredNavigation] No organization, showing unrestricted items only')
      return NAV_CONFIG.filter((item) => {
        // Show items with no restrictions
        return !item.requiredRole && !item.requiredRoles && !item.permission
      })
    }

    // If no role, show only unrestricted items
    if (!role) {
      console.log('[useFilteredNavigation] No role found, showing unrestricted items only')
      return NAV_CONFIG.filter((item) => {
        return !item.requiredRole && !item.requiredRoles && !item.permission
      })
    }

    const context: PermissionContext = {
      userId: user.id,
      role,
      organizationId: currentOrganization.id,
      // TODO: Add team membership context when available
    }

    const filtered = NAV_CONFIG.filter((item) => {
      // No restrictions - show to all authenticated users
      if (!item.requiredRole && !item.requiredRoles && !item.permission) {
        console.log(`[useFilteredNavigation] ${item.label}: No restrictions, showing`)
        return true
      }

      // Check role requirement
      if (item.requiredRole) {
        const hasRole = permissionService.hasRole(role, item.requiredRole)
        console.log(`[useFilteredNavigation] ${item.label}: Required role ${item.requiredRole}, user has: ${hasRole}`)
        return hasRole
      }

      // Check any role requirement
      if (item.requiredRoles) {
        const hasAnyRole = permissionService.hasAnyRole(role, item.requiredRoles)
        console.log(`[useFilteredNavigation] ${item.label}: Required roles ${item.requiredRoles.join(',')}, user has: ${hasAnyRole}`)
        return hasAnyRole
      }

      // Check permission
      if (item.permission) {
        const result = permissionService.hasPermission(item.permission, context)
        console.log(`[useFilteredNavigation] ${item.label}: Required permission ${item.permission}, user has: ${result.hasPermission}`)
        return result.hasPermission
      }

      return false
    })

    console.log('[useFilteredNavigation] Filtered items:', filtered.map(i => i.label))
    return filtered
  }, [user, currentOrganization])
}

/**
 * Hook to check if user can perform specific action on resource
 * 
 * Provides a convenient way to check permissions for specific actions on resource types.
 * Supports create, update, delete actions on team, project, and repository resources.
 * 
 * @param action - Action to perform (create, update, delete)
 * @param resourceType - Type of resource (team, project, repository)
 * @param resourceId - Optional specific resource identifier
 * @returns True if user can perform the action
 * 
 * @example
 * ```tsx
 * const canCreateTeam = useCanPerformAction('create', 'team')
 * const canEditProject = useCanPerformAction('update', 'project', 'project-123')
 * const canDeleteRepo = useCanPerformAction('delete', 'repository', 'repo-456')
 * ```
 */
export function useCanPerformAction(
  action: 'create' | 'update' | 'delete',
  resourceType: 'team' | 'project' | 'repository',
  resourceId?: string
): boolean {
  const permission = `${resourceType}:${action === 'update' ? 'edit' : action}` as PermissionString
  const { hasPermission } = usePermission(permission)
  
  return hasPermission
}

/**
 * Hook to check if user is team lead for specific team
 * 
 * Checks if the current user is the lead of a specific team.
 * Returns false if user is not authenticated or team data is not available.
 * 
 * @param teamId - ID of the team to check
 * @returns True if user is the team lead
 * 
 * @example
 * ```tsx
 * const isTeamLead = useIsTeamLead('team-123')
 * if (isTeamLead) {
 *   // Show team lead specific actions
 * }
 * ```
 */
export function useIsTeamLead(teamId: string): boolean {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  return useMemo(() => {
    if (!user || !currentOrganization || !teamId) {
      return false
    }

    // TODO: This should query team membership data to check if user is team lead
    // For now, we'll return false as a placeholder
    // This will need to be implemented when team membership data is available in the store
    // or by fetching from the API
    return false
  }, [user, currentOrganization, teamId])
}

/**
 * Hook to get all permissions for current user
 * 
 * Returns a comprehensive map of all permissions for the current user.
 * Useful for batch permission checking or displaying permission status.
 * 
 * @returns Object mapping permission strings to boolean values
 * 
 * @example
 * ```tsx
 * const allPermissions = useAllPermissions()
 * console.log(allPermissions['team:create']) // true/false
 * console.log(allPermissions['project:delete']) // true/false
 * ```
 */
export function useAllPermissions(): Record<string, boolean> {
  const user = useAuthStore((state) => state.user)
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  return useMemo(() => {
    if (!user || !currentOrganization) {
      return {}
    }

    const context: PermissionContext = {
      userId: user.id,
      role: user.role,
      organizationId: currentOrganization.id,
    }

    // Define all possible permissions to check
    const allPermissions: PermissionString[] = [
      // Team permissions
      'team:view',
      'team:create',
      'team:edit',
      'team:delete',
      'team:manage',
      // Project permissions
      'project:view',
      'project:create',
      'project:edit',
      'project:delete',
      'project:manage',
      // Repository permissions
      'repository:view',
      'repository:manage',
      // Member permissions
      'member:view',
      'member:invite',
      'member:edit',
      'member:delete',
      // Organization permissions
      'organization:view',
      'organization:edit',
      'organization:manage',
      'organization:delete',
      // Settings permissions
      'settings:view',
      'settings:edit',
      // Analytics permissions
      'analytics:view',
      // Reports permissions
      'reports:view',
    ]

    return allPermissions.reduce((acc, permission) => {
      const result = permissionService.hasPermission(permission, context)
      return { ...acc, [permission]: result.hasPermission }
    }, {} as Record<string, boolean>)
  }, [user, currentOrganization])
}

/**
 * Hook to handle authorization errors with toast notifications
 * 
 * Provides a callback to handle unauthorized actions with proper error messages
 * and logging. Use this when an action might fail due to insufficient permissions.
 * 
 * @returns Object with handleAuthzError callback
 * 
 * @example
 * ```tsx
 * import { useToast } from '@/components/ui/toast'
 * 
 * function MyComponent() {
 *   const { addToast } = useToast()
 *   const { handleAuthzError } = useAuthzErrorHandler(addToast)
 *   const { hasPermission } = usePermission('team:delete')
 *   
 *   const handleDelete = () => {
 *     if (!hasPermission) {
 *       handleAuthzError('delete_team', 'forbidden_action')
 *       return
 *     }
 *     // Proceed with delete
 *   }
 * }
 * ```
 */
export function useAuthzErrorHandler(
  addToast: (toast: { type: 'error' | 'warning' | 'info' | 'success'; title: string; message?: string }) => void
) {
  const user = useAuthStore((state) => state.user)

  const handleAuthzError = (
    action: string,
    errorType: 'insufficient_permissions' | 'forbidden_route' | 'forbidden_action' | 'role_restricted' = 'forbidden_action'
  ) => {
    if (!user) {
      addToast({
        type: 'error',
        title: 'Authentication Required',
        message: 'Please log in to continue',
      })
      return
    }

    // Import error utilities dynamically to avoid circular dependencies
    import('./errors').then(({ getAuthzErrorMessage, logAuthzFailure }) => {
      const message = getAuthzErrorMessage(errorType, user.role)
      
      addToast({
        type: 'error',
        title: 'Access Denied',
        message,
      })

      // Log the authorization failure
      logAuthzFailure({
        userId: user.id,
        userRole: user.role,
        attemptedAction: action,
        reason: `Authorization error: ${errorType}`,
      })
    })
  }

  return { handleAuthzError }
}
