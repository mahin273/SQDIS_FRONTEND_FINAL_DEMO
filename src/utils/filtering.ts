/**
 * Filtering utility functions for consistent filter logic across pages
 */

/**
 * Generic filter function that applies multiple filter criteria
 */
export function applyFilters<T>(
  items: T[],
  filters: Record<string, any>
): T[] {
  return items.filter((item) => {
    return Object.entries(filters).every(([key, value]) => {
      // Skip undefined or null filter values
      if (value === undefined || value === null) {
        return true
      }

      // Handle array filters (e.g., multiple classifications)
      if (Array.isArray(value)) {
        if (value.length === 0) {
          return true
        }
        const itemValue = getNestedValue(item, key)
        return value.includes(itemValue)
      }

      // Handle date range filters
      if (typeof value === 'object' && 'start' in value && 'end' in value) {
        const itemValue = getNestedValue(item, key)
        const itemDate = new Date(itemValue as string)
        const startDate = value.start ? new Date(value.start) : null
        const endDate = value.end ? new Date(value.end) : null

        if (startDate && itemDate < startDate) {
          return false
        }
        if (endDate && itemDate > endDate) {
          return false
        }
        return true
      }

      // Handle string filters (case-insensitive partial match)
      if (typeof value === 'string') {
        const itemValue = String(getNestedValue(item, key) ?? '')
        return itemValue.toLowerCase().includes(value.toLowerCase())
      }

      // Handle exact match for other types
      return getNestedValue(item, key) === value
    })
  })
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj)
}

/**
 * Filter items by search query across multiple fields
 */
export function searchFilter<T>(
  items: T[],
  query: string,
  searchFields: (keyof T)[]
): T[] {
  if (!query || query.trim() === '') {
    return items
  }

  const lowerQuery = query.toLowerCase()

  return items.filter((item) => {
    return searchFields.some((field) => {
      const value = String(item[field] ?? '')
      return value.toLowerCase().includes(lowerQuery)
    })
  })
}

/**
 * Filter items by date range
 */
export function dateRangeFilter<T>(
  items: T[],
  dateField: keyof T,
  startDate?: string | Date,
  endDate?: string | Date
): T[] {
  if (!startDate && !endDate) {
    return items
  }

  const start = startDate ? new Date(startDate) : null
  const end = endDate ? new Date(endDate) : null

  return items.filter((item) => {
    const itemDate = new Date(item[dateField] as string)

    if (start && itemDate < start) {
      return false
    }
    if (end && itemDate > end) {
      return false
    }
    return true
  })
}

/**
 * Filter items by multiple values in a field
 */
export function multiValueFilter<T>(
  items: T[],
  field: keyof T,
  values: any[]
): T[] {
  if (!values || values.length === 0) {
    return items
  }

  return items.filter((item) => values.includes(item[field]))
}

/**
 * Combine multiple filter functions
 */
export function combineFilters<T>(
  items: T[],
  ...filterFns: Array<(items: T[]) => T[]>
): T[] {
  return filterFns.reduce((filtered, filterFn) => filterFn(filtered), items)
}
