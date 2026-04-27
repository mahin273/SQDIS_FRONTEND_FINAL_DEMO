/**
 * Error handling utilities for RBAC system
 * 
 * Provides user-friendly error messages, error sanitization, and security logging
 * for authentication and authorization failures. Ensures error messages don't
 * expose sensitive system information while providing helpful feedback to users.
 * 
 * @module errors
 */

import type { UserRole } from '@/types'

/**
 * Authentication error types
 * 
 * Represents different types of authentication failures that can occur
 * when a user tries to access the system.
 */
export type AuthErrorType = 
  | 'not_authenticated'  // User is not logged in
  | 'session_expired'    // User's session has expired
  | 'invalid_token'      // Authentication token is invalid

/**
 * Authorization error types
 * 
 * Represents different types of authorization failures that can occur
 * when an authenticated user tries to access a resource or perform an action.
 */
export type AuthzErrorType = 
  | 'insufficient_permissions'  // User lacks required permission
  | 'forbidden_route'           // User cannot access the route
  | 'forbidden_action'          // User cannot perform the action
  | 'role_restricted'           // Action is restricted to certain roles

/**
 * Get user-friendly authentication error message
 * 
 * Converts technical authentication error types into user-friendly messages
 * that can be displayed in the UI.
 * 
 * @param errorType - Type of authentication error
 * @returns User-friendly error message
 * 
 * @example
 * ```ts
 * getAuthErrorMessage('not_authenticated')
 * // 'Please log in to continue'
 * 
 * getAuthErrorMessage('session_expired')
 * // 'Your session has expired. Please log in again'
 * ```
 */
export function getAuthErrorMessage(errorType: AuthErrorType): string {
  switch (errorType) {
    case 'not_authenticated':
      return 'Please log in to continue'
    case 'session_expired':
      return 'Your session has expired. Please log in again'
    case 'invalid_token':
      return 'Authentication failed. Please log in again'
    default:
      return 'Authentication required. Please log in'
  }
}

/**
 * Get user-friendly authorization error message
 * 
 * Converts technical authorization error types into user-friendly messages
 * that can be displayed in the UI. Optionally includes the user's role for context.
 * 
 * @param errorType - Type of authorization error
 * @param userRole - Current user role (optional, for context)
 * @returns User-friendly error message
 * 
 * @example
 * ```ts
 * getAuthzErrorMessage('insufficient_permissions')
 * // "You don't have permission to perform this action"
 * 
 * getAuthzErrorMessage('role_restricted', 'DEVELOPER')
 * // "This action is not available for your role (DEVELOPER)"
 * 
 * getAuthzErrorMessage('forbidden_route')
 * // "You don't have permission to access this page"
 * ```
 */
export function getAuthzErrorMessage(
  errorType: AuthzErrorType,
  userRole?: UserRole
): string {
  switch (errorType) {
    case 'insufficient_permissions':
      return "You don't have permission to perform this action"
    case 'forbidden_route':
      return "You don't have permission to access this page"
    case 'forbidden_action':
      return "You don't have permission to perform this action"
    case 'role_restricted':
      return userRole 
        ? `This action is not available for your role (${userRole})`
        : 'This action is restricted to certain roles'
    default:
      return "You don't have permission to perform this action"
  }
}

/**
 * Sanitize error message to prevent exposure of sensitive information
 * 
 * Removes technical details, permission names, role names, stack traces,
 * file paths, error codes, and internal IDs from error messages before
 * displaying them to users. This prevents information leakage while still
 * providing helpful feedback.
 * 
 * Security considerations:
 * - Removes permission strings (e.g., "team:create")
 * - Removes role names in technical format
 * - Removes stack traces and file paths
 * - Removes technical error codes
 * - Removes internal IDs and UUIDs
 * 
 * @param message - Raw error message that may contain sensitive information
 * @returns Sanitized error message safe to display to users
 * 
 * @example
 * ```ts
 * sanitizeErrorMessage('Role ADMIN does not have permission: team:delete')
 * // "your role does not have permission: this action"
 * 
 * sanitizeErrorMessage('Error at /src/rbac/permissionService.ts:42:10')
 * // "Error"
 * 
 * sanitizeErrorMessage('User id: abc-123-def does not have access')
 * // "User does not have access"
 * ```
 */
export function sanitizeErrorMessage(message: string): string {
  // Remove permission strings (e.g., "team:create", "member:delete")
  let sanitized = message.replace(/\b\w+:\w+(:\w+)?\b/g, 'this action')
  
  // Remove role names in technical format
  sanitized = sanitized.replace(/\b(OWNER|ADMIN|TEAM_LEAD|DEVELOPER|VIEWER)\b/g, 'your role')
  
  // Remove stack traces and file paths
  sanitized = sanitized.replace(/\s+at\s+.*/g, '')
  sanitized = sanitized.replace(/\/[\w\/.-]+\.(ts|tsx|js|jsx):\d+:\d+/g, '')
  
  // Remove technical error codes
  sanitized = sanitized.replace(/\b[A-Z_]+_ERROR\b/g, 'error')
  
  // Remove internal IDs and UUIDs
  sanitized = sanitized.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[ID]')
  sanitized = sanitized.replace(/\bid:\s*['"]?\w+['"]?/gi, '')
  
  // Ensure the message is user-friendly
  if (sanitized.length === 0 || sanitized.trim() === '') {
    return "You don't have permission to perform this action"
  }
  
  return sanitized.trim()
}

/**
 * Authorization failure log entry
 * 
 * Represents a single authorization failure event for security monitoring
 * and debugging purposes.
 */
interface AuthzFailureLog {
  /** ID of the user who attempted the action */
  userId: string
  /** Role of the user at the time of the attempt */
  userRole: UserRole
  /** Description of the action that was attempted */
  attemptedAction: string
  /** Route that was attempted to access (if applicable) */
  attemptedRoute?: string
  /** Timestamp when the failure occurred */
  timestamp: Date
  /** Result of the authorization check (always 'denied' for failures) */
  result: 'denied'
  /** Optional reason for the denial */
  reason?: string
}

/**
 * Log authorization failure for security monitoring
 * 
 * Records authorization failures for security monitoring and debugging.
 * In development, logs to console. In production, stores in session storage
 * (limited to last 50 entries) and can be sent to a logging service.
 * 
 * Use this function whenever an authorization check fails to maintain
 * an audit trail of access attempts.
 * 
 * @param failure - Authorization failure details (timestamp and result added automatically)
 * 
 * @example
 * ```ts
 * logAuthzFailure({
 *   userId: 'user-123',
 *   userRole: 'DEVELOPER',
 *   attemptedAction: 'delete_team',
 *   attemptedRoute: '/teams/456/delete',
 *   reason: 'Insufficient permissions'
 * })
 * ```
 */
export function logAuthzFailure(failure: Omit<AuthzFailureLog, 'timestamp' | 'result'>): void {
  const logEntry: AuthzFailureLog = {
    ...failure,
    timestamp: new Date(),
    result: 'denied',
  }
  
  // Log to console in development
  if (import.meta.env.DEV) {
    console.warn('[RBAC] Authorization failure:', {
      user: `${logEntry.userId} (${logEntry.userRole})`,
      action: logEntry.attemptedAction,
      route: logEntry.attemptedRoute,
      reason: logEntry.reason,
      timestamp: logEntry.timestamp.toISOString(),
    })
  }
  
  // In production, this would send to a logging service
  // Example: sendToLoggingService(logEntry)
  
  // Store in session storage for debugging (limited to last 50 entries)
  try {
    const existingLogs = sessionStorage.getItem('rbac_authz_failures')
    const logs: AuthzFailureLog[] = existingLogs ? JSON.parse(existingLogs) : []
    logs.push(logEntry)
    
    // Keep only last 50 entries
    const recentLogs = logs.slice(-50)
    sessionStorage.setItem('rbac_authz_failures', JSON.stringify(recentLogs))
  } catch (error) {
    // Silently fail if session storage is not available
    console.error('[RBAC] Failed to log authorization failure:', error)
  }
}

/**
 * Get recent authorization failures from session storage
 * 
 * Retrieves the list of recent authorization failures that have been logged
 * during the current session. Useful for debugging authorization issues and
 * security monitoring.
 * 
 * @returns Array of recent authorization failures (up to 50 most recent)
 * 
 * @example
 * ```ts
 * const failures = getRecentAuthzFailures()
 * console.log(`${failures.length} authorization failures in this session`)
 * 
 * failures.forEach(failure => {
 *   console.log(`${failure.userRole} tried to ${failure.attemptedAction}`)
 * })
 * ```
 */
export function getRecentAuthzFailures(): AuthzFailureLog[] {
  try {
    const existingLogs = sessionStorage.getItem('rbac_authz_failures')
    return existingLogs ? JSON.parse(existingLogs) : []
  } catch (error) {
    console.error('[RBAC] Failed to retrieve authorization failures:', error)
    return []
  }
}

/**
 * Clear authorization failure logs
 * 
 * Removes all authorization failure logs from session storage.
 * Useful for testing, privacy, or when starting a fresh monitoring session.
 * 
 * @example
 * ```ts
 * // Clear logs after reviewing them
 * const failures = getRecentAuthzFailures()
 * reviewFailures(failures)
 * clearAuthzFailureLogs()
 * 
 * // Clear logs for privacy when user logs out
 * clearAuthzFailureLogs()
 * ```
 */
export function clearAuthzFailureLogs(): void {
  try {
    sessionStorage.removeItem('rbac_authz_failures')
  } catch (error) {
    console.error('[RBAC] Failed to clear authorization failures:', error)
  }
}
