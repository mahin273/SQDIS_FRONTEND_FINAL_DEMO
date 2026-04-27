/**
 * Property-based tests for filtering utilities
 */

import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import {
  applyFilters,
  searchFilter,
  dateRangeFilter,
  multiValueFilter,
  combineFilters,
} from './filtering'

describe('Filtering Utilities - Property Tests', () => {
  describe('applyFilters', () => {
    it('should return all items when no filters are provided', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            maxLength: 50,
          }),
          (items) => {
            const result = applyFilters(items, {})
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should return all items when filter values are null or undefined', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            maxLength: 50,
          }),
          (items) => {
            const result = applyFilters(items, { name: null, age: undefined })
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter by exact string match (case-insensitive)', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              name: fc.constantFrom('Alice', 'Bob', 'Charlie'),
              age: fc.integer(),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.constantFrom('alice', 'ALICE', 'Alice'),
          (items, filterValue) => {
            const result = applyFilters(items, { name: filterValue })
            result.forEach((item) => {
              expect(item.name.toLowerCase()).toContain(filterValue.toLowerCase())
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter by array of values', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              status: fc.constantFrom('active', 'inactive', 'pending'),
              value: fc.integer(),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.array(fc.constantFrom('active', 'pending'), { minLength: 1, maxLength: 2 }),
          (items, allowedStatuses) => {
            const result = applyFilters(items, { status: allowedStatuses })
            result.forEach((item) => {
              expect(allowedStatuses).toContain(item.status)
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should return all items when array filter is empty', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ status: fc.string(), value: fc.integer() }), {
            maxLength: 50,
          }),
          (items) => {
            const result = applyFilters(items, { status: [] })
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter by date range', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              date: fc.date({ min: new Date('2020-01-01'), max: new Date('2025-12-31') })
                .filter((d) => !isNaN(d.getTime()))
                .map((d) => d.toISOString()),
              value: fc.integer(),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.date({ min: new Date('2022-01-01'), max: new Date('2023-12-31') })
            .filter((d) => !isNaN(d.getTime())),
          fc.date({ min: new Date('2024-01-01'), max: new Date('2025-12-31') })
            .filter((d) => !isNaN(d.getTime())),
          (items, start, end) => {
            const result = applyFilters(items, {
              date: { start: start.toISOString(), end: end.toISOString() },
            })
            result.forEach((item) => {
              const itemDate = new Date(item.date)
              expect(itemDate >= start).toBe(true)
              expect(itemDate <= end).toBe(true)
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should apply multiple filters correctly', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              name: fc.constantFrom('Alice', 'Bob', 'Charlie'),
              age: fc.integer({ min: 18, max: 65 }),
              status: fc.constantFrom('active', 'inactive'),
            }),
            { minLength: 10, maxLength: 30 }
          ),
          (items) => {
            const result = applyFilters(items, {
              name: 'Alice',
              status: ['active'],
            })
            result.forEach((item) => {
              expect(item.name.toLowerCase()).toContain('alice')
              expect(item.status).toBe('active')
            })
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('searchFilter', () => {
    it('should return all items when query is empty', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), email: fc.emailAddress() }), {
            maxLength: 50,
          }),
          (items) => {
            const result = searchFilter(items, '', ['name', 'email'])
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter items matching query in any search field', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              name: fc.constantFrom('Alice Smith', 'Bob Jones', 'Charlie Brown'),
              email: fc.emailAddress(),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.constantFrom('alice', 'bob', 'charlie'),
          (items, query) => {
            const result = searchFilter(items, query, ['name', 'email'])
            result.forEach((item) => {
              const matchesName = item.name.toLowerCase().includes(query.toLowerCase())
              const matchesEmail = item.email.toLowerCase().includes(query.toLowerCase())
              expect(matchesName || matchesEmail).toBe(true)
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should be case-insensitive', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              name: fc.constantFrom('Alice', 'Bob', 'Charlie'),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.constantFrom('ALICE', 'alice', 'Alice'),
          (items, query) => {
            const result = searchFilter(items, query, ['name'])
            result.forEach((item) => {
              expect(item.name.toLowerCase()).toContain(query.toLowerCase())
            })
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('dateRangeFilter', () => {
    it('should return all items when no date range is provided', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              date: fc.date({ min: new Date('2020-01-01'), max: new Date('2025-12-31') })
                .filter((d) => !isNaN(d.getTime()))
                .map((d) => d.toISOString()),
              value: fc.integer(),
            }),
            { maxLength: 50 }
          ),
          (items) => {
            const result = dateRangeFilter(items, 'date')
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter items within date range', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              date: fc.date({ min: new Date('2020-01-01'), max: new Date('2025-12-31') })
                .filter((d) => !isNaN(d.getTime()))
                .map((d) => d.toISOString()),
              value: fc.integer(),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.date({ min: new Date('2022-01-01'), max: new Date('2023-12-31') })
            .filter((d) => !isNaN(d.getTime())),
          fc.date({ min: new Date('2024-01-01'), max: new Date('2025-12-31') })
            .filter((d) => !isNaN(d.getTime())),
          (items, start, end) => {
            const result = dateRangeFilter(items, 'date', start, end)
            result.forEach((item) => {
              const itemDate = new Date(item.date)
              expect(itemDate >= start).toBe(true)
              expect(itemDate <= end).toBe(true)
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter with only start date', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              date: fc.date({ min: new Date('2020-01-01'), max: new Date('2025-12-31') })
                .filter((d) => !isNaN(d.getTime()))
                .map((d) => d.toISOString()),
              value: fc.integer(),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.date({ min: new Date('2023-01-01'), max: new Date('2024-12-31') })
            .filter((d) => !isNaN(d.getTime())),
          (items, start) => {
            const result = dateRangeFilter(items, 'date', start)
            result.forEach((item) => {
              const itemDate = new Date(item.date)
              expect(itemDate >= start).toBe(true)
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter with only end date', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              date: fc.date({ min: new Date('2020-01-01'), max: new Date('2025-12-31') })
                .filter((d) => !isNaN(d.getTime()))
                .map((d) => d.toISOString()),
              value: fc.integer(),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          fc.date({ min: new Date('2023-01-01'), max: new Date('2024-12-31') })
            .filter((d) => !isNaN(d.getTime())),
          (items, end) => {
            const result = dateRangeFilter(items, 'date', undefined, end)
            result.forEach((item) => {
              const itemDate = new Date(item.date)
              expect(itemDate <= end).toBe(true)
            })
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('multiValueFilter', () => {
    it('should return all items when values array is empty', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ status: fc.string(), value: fc.integer() }), {
            maxLength: 50,
          }),
          (items) => {
            const result = multiValueFilter(items, 'status', [])
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should filter items matching any value in array', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              status: fc.constantFrom('active', 'inactive', 'pending', 'archived'),
              value: fc.integer(),
            }),
            { minLength: 10, maxLength: 30 }
          ),
          fc.array(fc.constantFrom('active', 'pending'), { minLength: 1, maxLength: 2 }),
          (items, allowedValues) => {
            const result = multiValueFilter(items, 'status', allowedValues)
            result.forEach((item) => {
              expect(allowedValues).toContain(item.status)
            })
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('combineFilters', () => {
    it('should apply all filter functions in sequence', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              name: fc.constantFrom('Alice', 'Bob', 'Charlie'),
              age: fc.integer({ min: 18, max: 65 }),
              status: fc.constantFrom('active', 'inactive'),
            }),
            { minLength: 10, maxLength: 30 }
          ),
          (items) => {
            const filterByName = (items: typeof items) =>
              items.filter((item) => item.name.toLowerCase().includes('a'))
            const filterByStatus = (items: typeof items) =>
              items.filter((item) => item.status === 'active')

            const result = combineFilters(items, filterByName, filterByStatus)

            result.forEach((item) => {
              expect(item.name.toLowerCase()).toContain('a')
              expect(item.status).toBe('active')
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should return original items when no filter functions provided', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), value: fc.integer() }), {
            maxLength: 50,
          }),
          (items) => {
            const result = combineFilters(items)
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
