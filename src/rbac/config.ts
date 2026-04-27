import type { UserRole } from '@/types'
import type { PermissionString } from './types'

/**
 * Role hierarchy mapping
 * 
 * Defines the hierarchical relationship between roles where higher numbers
 * indicate more permissions. This hierarchy is used to determine if a user
 * has sufficient privileges for role-based checks.
 * 
 * Hierarchy (highest to lowest):
 * - OWNER (5): Full control over organization
 * - ADMIN (4): Administrative privileges, cannot manage OWNER role
 * - TEAM_LEAD (3): Can manage own teams and team resources
 * - DEVELOPER (2): Can view and contribute to team resources
 * - VIEWER (1): Read-only access to team resources
 * 
 * @example
 * ```ts
 * ROLE_HIERARCHY['OWNER'] // 5
 * ROLE_HIERARCHY['ADMIN'] // 4
 * ROLE_HIERARCHY['DEVELOPER'] // 2
 * ```
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  OWNER: 5,
  ADMIN: 4,
  TEAM_LEAD: 3,
  DEVELOPER: 2,
  VIEWER: 1,
}

/**
 * Permission matrix mapping roles to allowed permissions
 * 
 * Defines all permissions granted to each role in the system.
 * Each role has a list of permission strings they are granted.
 * 
 * Permission string format: "category:action" or "category:action:scope"
 * - category: Resource type (organization, team, project, etc.)
 * - action: Operation (view, create, edit, delete, manage, invite)
 * - scope: Optional context (own, team, all, profile)
 * 
 * Key differences between roles:
 * - OWNER: Full permissions including organization deletion and OWNER role management
 * - ADMIN: All permissions except organization deletion and OWNER role management
 * - TEAM_LEAD: Can manage own teams and team resources (with :own or :team scope)
 * - DEVELOPER: View-only access plus own data analytics
 * - VIEWER: View-only access with limited analytics
 * 
 * @example
 * ```ts
 * // Check what permissions a role has
 * const adminPerms = PERMISSION_MATRIX['ADMIN']
 * adminPerms.includes('team:create') // true
 * adminPerms.includes('organization:delete') // false
 * 
 * // Team lead has contextual permissions
 * const teamLeadPerms = PERMISSION_MATRIX['TEAM_LEAD']
 * teamLeadPerms.includes('team:edit:own') // true
 * teamLeadPerms.includes('team:edit') // false
 * ```
 */
export const PERMISSION_MATRIX: Record<UserRole, PermissionString[]> = {
  OWNER: [
    // Organization
    'organization:view',
    'organization:edit',
    'organization:delete',
    'organization:manage',

    // Members
    'member:view',
    'member:invite',
    'member:edit',
    'member:delete',
    'member:manage',

    // Teams
    'team:view',
    'team:create',
    'team:edit',
    'team:delete',
    'team:manage',

    // Projects
    'project:view',
    'project:create',
    'project:edit',
    'project:delete',

    // Sprints & Releases
    'sprint:view',
    'sprint:create',
    'sprint:edit',
    'sprint:delete',
    'release:view',
    'release:create',
    'release:edit',
    'release:delete',

    // Settings
    'settings:view',
    'settings:manage',

    // Reports & Analytics
    'reports:view',
    'reports:create',
    'analytics:view:all',
  ],

  ADMIN: [
    // Organization (view and edit only)
    'organization:view',
    'organization:edit',

    // Members (cannot manage OWNER role)
    'member:view',
    'member:invite',
    'member:edit',
    'member:delete',

    // Teams
    'team:view',
    'team:create',
    'team:edit',
    'team:delete',
    'team:manage',

    // Projects
    'project:view',
    'project:create',
    'project:edit',
    'project:delete',

    // Sprints & Releases
    'sprint:view',
    'sprint:create',
    'sprint:edit',
    'sprint:delete',
    'release:view',
    'release:create',
    'release:edit',
    'release:delete',

    // Settings
    'settings:view',
    'settings:manage',

    // Reports & Analytics
    'reports:view',
    'reports:create',
    'analytics:view:all',
  ],

  TEAM_LEAD: [
    // Organization (view only)
    'organization:view',

    // Members (view only)
    'member:view',

    // Teams (own teams only)
    'team:view',
    'team:create',
    'team:edit:own',
    'team:manage:own',

    // Projects (team projects only)
    'project:view',
    'project:create',
    'project:edit:team',

    // Sprints (own teams only)
    'sprint:view',
    'sprint:create',
    'sprint:edit:own',
    'sprint:delete:own',

    // Releases (view only)
    'release:view',

    // Settings (profile only)
    'settings:view:profile',

    // Reports & Analytics (team data)
    'reports:view',
    'analytics:view:team',
  ],

  DEVELOPER: [
    // Organization (view only)
    'organization:view',

    // Members (view only)
    'member:view',

    // Teams (view only)
    'team:view',

    // Projects (view only)
    'project:view',

    // Sprints (view only)
    'sprint:view',

    // Releases (view only)
    'release:view',

    // Settings (profile only)
    'settings:view:profile',

    // Reports & Analytics (own data)
    'reports:view',
    'analytics:view:own',
  ],

  VIEWER: [
    // Organization (view only)
    'organization:view',

    // Members (view only)
    'member:view',

    // Teams (view only)
    'team:view',

    // Projects (view only)
    'project:view',

    // Sprints (view only)
    'sprint:view',

    // Releases (view only)
    'release:view',

    // Settings (profile only)
    'settings:view:profile',

    // Reports (view only, limited)
    'reports:view',
  ],
}

/**
 * Check if role A has higher or equal privileges than role B
 * 
 * Uses the role hierarchy to determine if a user's role meets or exceeds
 * the required role level. This is useful for role-based access control
 * where higher roles inherit all permissions of lower roles.
 * 
 * @param userRole - The user's current role
 * @param requiredRole - The minimum required role level
 * @returns True if userRole has equal or higher privileges than requiredRole
 * 
 * @example
 * ```ts
 * hasRoleLevel('ADMIN', 'DEVELOPER') // true (ADMIN > DEVELOPER)
 * hasRoleLevel('DEVELOPER', 'ADMIN') // false (DEVELOPER < ADMIN)
 * hasRoleLevel('TEAM_LEAD', 'TEAM_LEAD') // true (equal)
 * hasRoleLevel('OWNER', 'VIEWER') // true (OWNER > VIEWER)
 * ```
 */
export function hasRoleLevel(userRole: UserRole, requiredRole: UserRole): boolean {
  // Safety check: ensure both roles exist in hierarchy
  if (!userRole || !requiredRole) {
    return false
  }
  
  const userLevel = ROLE_HIERARCHY[userRole]
  const requiredLevel = ROLE_HIERARCHY[requiredRole]
  
  // If either role is not in hierarchy, deny access
  if (userLevel === undefined || requiredLevel === undefined) {
    return false
  }
  
  return userLevel >= requiredLevel
}
