import type { PermissionString } from './types'

/**
 * Validate if a string is a valid permission string
 * 
 * Valid formats:
 * - "category:action" (e.g., "team:create")
 * - "category:action:scope" (e.g., "team:edit:own")
 * 
 * @param permission - String to validate
 * @returns True if the string is a valid permission format
 * 
 * @example
 * ```ts
 * isValidPermissionString('team:create') // true
 * isValidPermissionString('team:edit:own') // true
 * isValidPermissionString('invalid') // false
 * isValidPermissionString('too:many:parts:here') // false
 * ```
 */
export function isValidPermissionString(permission: string): boolean {
  if (!permission || typeof permission !== 'string') {
    return false
  }

  const parts = permission.split(':')

  // Must have 2 or 3 parts
  if (parts.length < 2 || parts.length > 3) {
    return false
  }

  // All parts must be non-empty
  return parts.every((part) => part.length > 0)
}

/**
 * Parse a permission string into its components
 * 
 * Breaks down a permission string into category, action, and optional scope.
 * Returns null if the permission string is invalid.
 * 
 * @param permission - Permission string to parse
 * @returns Object with category, action, and optional scope, or null if invalid
 * 
 * @example
 * ```ts
 * parsePermissionString('team:create')
 * // { category: 'team', action: 'create', scope: undefined }
 * 
 * parsePermissionString('team:edit:own')
 * // { category: 'team', action: 'edit', scope: 'own' }
 * 
 * parsePermissionString('invalid')
 * // null
 * ```
 */
export function parsePermissionString(permission: PermissionString): {
  category: string
  action: string
  scope?: string
} | null {
  if (!isValidPermissionString(permission)) {
    return null
  }

  const parts = permission.split(':')

  return {
    category: parts[0],
    action: parts[1],
    scope: parts[2],
  }
}

/**
 * Create a permission string from components
 * 
 * Constructs a properly formatted permission string from category, action, and optional scope.
 * 
 * @param category - Permission category (e.g., 'team', 'project')
 * @param action - Permission action (e.g., 'create', 'edit', 'delete')
 * @param scope - Optional scope modifier (e.g., 'own', 'team', 'all')
 * @returns Formatted permission string
 * 
 * @example
 * ```ts
 * createPermissionString('team', 'create')
 * // 'team:create'
 * 
 * createPermissionString('team', 'edit', 'own')
 * // 'team:edit:own'
 * ```
 */
export function createPermissionString(
  category: string,
  action: string,
  scope?: string
): PermissionString {
  if (scope) {
    return `${category}:${action}:${scope}`
  }
  return `${category}:${action}`
}

/**
 * Check if a permission matches a pattern
 * 
 * Supports wildcards (*) in the pattern for flexible permission matching.
 * Useful for checking if a permission falls under a broader category.
 * 
 * @param permission - Permission string to check
 * @param pattern - Pattern to match against (supports * wildcard)
 * @returns True if the permission matches the pattern
 * 
 * @example
 * ```ts
 * matchesPermissionPattern('team:create', 'team:*')
 * // true
 * 
 * matchesPermissionPattern('team:edit:own', 'team:edit:*')
 * // true
 * 
 * matchesPermissionPattern('project:create', 'team:*')
 * // false
 * 
 * matchesPermissionPattern('team:create', '*:create')
 * // true
 * ```
 */
export function matchesPermissionPattern(
  permission: PermissionString,
  pattern: PermissionString
): boolean {
  const permParts = permission.split(':')
  const patternParts = pattern.split(':')

  if (patternParts.length > permParts.length) {
    return false
  }

  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i] !== '*' && patternParts[i] !== permParts[i]) {
      return false
    }
  }

  return true
}
