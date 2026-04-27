/**
 * Sorting utility functions for multi-field sorting
 */

export type SortOrder = 'asc' | 'desc'

export interface SortConfig<T> {
  field: keyof T | string
  order: SortOrder
}

/**
 * Sort items by a single field
 */
export function sortBy<T>(
  items: T[],
  field: keyof T | string,
  order: SortOrder = 'asc'
): T[] {
  const sorted = [...items].sort((a, b) => {
    const aValue = getNestedValue(a, field as string)
    const bValue = getNestedValue(b, field as string)

    return compareValues(aValue, bValue, order)
  })

  return sorted
}

/**
 * Sort items by multiple fields (multi-column sorting)
 */
export function sortByMultiple<T>(
  items: T[],
  sortConfigs: SortConfig<T>[]
): T[] {
  if (sortConfigs.length === 0) {
    return items
  }

  const sorted = [...items].sort((a, b) => {
    for (const config of sortConfigs) {
      const aValue = getNestedValue(a, config.field as string)
      const bValue = getNestedValue(b, config.field as string)

      const comparison = compareValues(aValue, bValue, config.order)

      // If values are not equal, return the comparison result
      if (comparison !== 0) {
        return comparison
      }

      // If equal, continue to next sort config
    }

    return 0
  })

  return sorted
}

/**
 * Compare two values based on sort order
 */
function compareValues(a: any, b: any, order: SortOrder): number {
  // Handle null/undefined values
  if (a == null && b == null) return 0
  if (a == null) return order === 'asc' ? 1 : -1
  if (b == null) return order === 'asc' ? -1 : 1

  // Handle numbers
  if (typeof a === 'number' && typeof b === 'number') {
    return order === 'asc' ? a - b : b - a
  }

  // Handle dates
  if (a instanceof Date && b instanceof Date) {
    return order === 'asc'
      ? a.getTime() - b.getTime()
      : b.getTime() - a.getTime()
  }

  // Handle strings (case-insensitive)
  const aStr = String(a).toLowerCase()
  const bStr = String(b).toLowerCase()

  if (aStr < bStr) {
    return order === 'asc' ? -1 : 1
  }
  if (aStr > bStr) {
    return order === 'asc' ? 1 : -1
  }

  return 0
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj)
}

/**
 * Toggle sort order
 */
export function toggleSortOrder(currentOrder: SortOrder): SortOrder {
  return currentOrder === 'asc' ? 'desc' : 'asc'
}

/**
 * Create a sort comparator function for Array.sort()
 */
export function createSortComparator<T>(
  field: keyof T | string,
  order: SortOrder = 'asc'
): (a: T, b: T) => number {
  return (a: T, b: T) => {
    const aValue = getNestedValue(a, field as string)
    const bValue = getNestedValue(b, field as string)
    return compareValues(aValue, bValue, order)
  }
}
