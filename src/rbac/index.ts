/**
 * RBAC (Role-Based Access Control) System
 * 
 * This module provides a comprehensive permission management system for the SQDIS frontend.
 * It includes role hierarchies, permission matrices, and utilities for checking permissions.
 * 
 * @module rbac
 * 
 * @example
 * ```tsx
 * import { usePermission, Protected, ProtectedButton } from '@/rbac'
 * 
 * function MyComponent() {
 *   const { hasPermission } = usePermission('team:create')
 *   
 *   return (
 *     <Protected permission="team:view">
 *       <div>Team content</div>
 *       <ProtectedButton permission="team:create" onClick={handleCreate}>
 *         Create Team
 *       </ProtectedButton>
 *     </Protected>
 *   )
 * }
 * ```
 */

// ============================================================================
// Types
// ============================================================================

export type {
  PermissionCategory,
  PermissionAction,
  PermissionScope,
  PermissionString,
  Permission,
  PermissionContext,
  PermissionCheckResult,
} from './types'

// ============================================================================
// Configuration
// ============================================================================

export { ROLE_HIERARCHY, PERMISSION_MATRIX, hasRoleLevel } from './config'

// ============================================================================
// Utilities
// ============================================================================

export {
  isValidPermissionString,
  parsePermissionString,
  createPermissionString,
  matchesPermissionPattern,
} from './utils'

// ============================================================================
// Services
// ============================================================================

export { PermissionService, permissionService } from './permissionService'

// ============================================================================
// Hooks
// ============================================================================

export {
  usePermission,
  useRole,
  useAnyRole,
  useCurrentRole,
  usePermissions,
  useFilteredNavigation,
  useAuthzErrorHandler,
  useCanPerformAction,
  useIsTeamLead,
  useAllPermissions,
} from './hooks'

// ============================================================================
// Components
// ============================================================================

export {
  Protected,
  ProtectedButton,
  ProtectedLink,
  RouteGuard,
  type ProtectedProps,
  type ProtectedButtonProps,
  type ProtectedLinkProps,
  type RouteGuardProps,
} from './components'

// ============================================================================
// Navigation
// ============================================================================

export { NAV_CONFIG, type NavItemConfig } from './navigationConfig'

// ============================================================================
// Data Filters
// ============================================================================

export {
  filterLeaderboardByRole,
  filterDashboardByRole,
  filterAnalyticsByRole,
  type DataFilterContext,
  type LeaderboardDeveloperEntry,
  type LeaderboardTeamEntry,
  type DashboardData,
  type AnalyticsData,
} from './dataFilters'

// ============================================================================
// Error Handling
// ============================================================================

export {
  getAuthErrorMessage,
  getAuthzErrorMessage,
  sanitizeErrorMessage,
  logAuthzFailure,
  getRecentAuthzFailures,
  clearAuthzFailureLogs,
  type AuthErrorType,
  type AuthzErrorType,
} from './errors'
