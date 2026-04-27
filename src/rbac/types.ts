import type { UserRole } from '@/types'

/**
 * Permission categories in the RBAC system
 * 
 * Represents the different types of resources that can have permissions.
 * Each category corresponds to a major feature or resource type in the application.
 */
export type PermissionCategory =
  | 'organization'  // Organization-level settings and configuration
  | 'team'          // Team management and membership
  | 'project'       // Project creation and management
  | 'sprint'        // Sprint planning and tracking
  | 'release'       // Release management
  | 'member'        // Organization member management
  | 'developer'     // Developer-specific features
  | 'settings'      // User and organization settings
  | 'reports'       // Report generation and viewing
  | 'analytics'     // Analytics and metrics viewing

/**
 * Permission actions that can be performed on resources
 * 
 * Represents the different operations that can be performed on resources.
 * These actions are combined with categories to form complete permissions.
 */
export type PermissionAction =
  | 'view'    // Read access to resource
  | 'create'  // Create new instances of resource
  | 'edit'    // Modify existing resource
  | 'delete'  // Remove resource
  | 'manage'  // Full control over resource (includes all above)
  | 'invite'  // Special action for inviting members

/**
 * Permission scope for contextual permissions
 * 
 * Defines the scope or context in which a permission applies.
 * Used to create fine-grained permissions like "edit own team" vs "edit all teams".
 */
export type PermissionScope = 
  | 'own'      // User's own resources
  | 'team'     // Resources belonging to user's team(s)
  | 'all'      // All resources in organization
  | 'profile'  // User's own profile/settings

/**
 * Permission string format: "category:action" or "category:action:scope"
 * 
 * Examples:
 * - "team:create" - Permission to create teams
 * - "member:delete" - Permission to delete members
 * - "settings:manage" - Permission to manage settings
 * - "team:edit:own" - Permission to edit own teams only
 * - "analytics:view:team" - Permission to view team analytics
 */
export type PermissionString = string

/**
 * Permission definition structure
 * 
 * Represents a parsed permission with its components.
 * This is the structured form of a permission string.
 */
export interface Permission {
  /** Resource category (e.g., 'team', 'project') */
  category: PermissionCategory
  /** Action to perform (e.g., 'create', 'edit') */
  action: PermissionAction
  /** Optional specific resource identifier */
  resource?: string
}

/**
 * Context for permission checking
 * 
 * Contains all the information needed to make authorization decisions.
 * This context is built from the current user's authentication state and
 * organization membership.
 */
export interface PermissionContext {
  /** Current user's ID */
  userId: string
  /** Current user's role in the organization */
  role: UserRole
  /** IDs of teams the user is a member of */
  teamIds?: string[]
  /** IDs of teams the user leads */
  leadTeamIds?: string[]
  /** Current organization ID */
  organizationId: string
}

/**
 * Result of a permission check
 * 
 * Returned by permission checking functions to indicate whether
 * the user has the requested permission and optionally why not.
 */
export interface PermissionCheckResult {
  /** Whether the user has the requested permission */
  hasPermission: boolean
  /** Optional explanation if permission was denied */
  reason?: string
}
