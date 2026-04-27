/**
 * Property-based tests for sorting utilities
 */

import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import {
  sortBy,
  sortByMultiple,
  toggleSortOrder,
  createSortComparator,
  type SortConfig,
} from './sorting'

describe('Sorting Utilities - Property Tests', () => {
  describe('sortBy', () => {
    it('should maintain array length', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            maxLength: 50,
          }),
          fc.constantFrom('name', 'age'),
          fc.constantFrom('asc', 'desc'),
          (items, field, order) => {
            const result = sortBy(items, field, order)
            expect(result.length).toBe(items.length)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not mutate original array', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            minLength: 1,
            maxLength: 50,
          }),
          fc.constantFrom('name', 'age'),
          (items, field) => {
            const original = [...items]
            sortBy(items, field, 'asc')
            expect(items).toEqual(original)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should sort numbers in ascending order correctly', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ value: fc.integer() }), {
            minLength: 2,
            maxLength: 50,
          }),
          (items) => {
            const result = sortBy(items, 'value', 'asc')
            for (let i = 1; i < result.length; i++) {
              expect(result[i].value).toBeGreaterThanOrEqual(result[i - 1].value)
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should sort numbers in descending order correctly', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ value: fc.integer() }), {
            minLength: 2,
            maxLength: 50,
          }),
          (items) => {
            const result = sortBy(items, 'value', 'desc')
            for (let i = 1; i < result.length; i++) {
              expect(result[i].value).toBeLessThanOrEqual(result[i - 1].value)
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should sort strings in ascending order correctly (case-insensitive)', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string({ minLength: 1, maxLength: 20 }) }), {
            minLength: 2,
            maxLength: 50,
          }),
          (items) => {
            const result = sortBy(items, 'name', 'asc')
            for (let i = 1; i < result.length; i++) {
              const prev = result[i - 1].name.toLowerCase()
              const curr = result[i].name.toLowerCase()
              expect(curr >= prev).toBe(true)
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should sort strings in descending order correctly (case-insensitive)', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string({ minLength: 1, maxLength: 20 }) }), {
            minLength: 2,
            maxLength: 50,
          }),
          (items) => {
            const result = sortBy(items, 'name', 'desc')
            for (let i = 1; i < result.length; i++) {
              const prev = result[i - 1].name.toLowerCase()
              const curr = result[i].name.toLowerCase()
              expect(curr <= prev).toBe(true)
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle null and undefined values', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              value: fc.option(fc.integer(), { nil: null }),
            }),
            { minLength: 2, maxLength: 20 }
          ),
          (items) => {
            const result = sortBy(items, 'value', 'asc')
            expect(result.length).toBe(items.length)
            // Null values should be at the end for ascending order
            const nullIndex = result.findIndex((item) => item.value == null)
            if (nullIndex !== -1) {
              for (let i = nullIndex + 1; i < result.length; i++) {
                expect(result[i].value).toBeNull()
              }
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should sort by nested field using dot notation', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              user: fc.record({
                age: fc.integer({ min: 0, max: 100 }),
              }),
            }),
            { minLength: 2, maxLength: 20 }
          ),
          (items) => {
            const result = sortBy(items, 'user.age', 'asc')
            for (let i = 1; i < result.length; i++) {
              expect(result[i].user.age).toBeGreaterThanOrEqual(result[i - 1].user.age)
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('sortByMultiple', () => {
    it('should maintain array length', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            maxLength: 50,
          }),
          fc.array(
            fc.record({
              field: fc.constantFrom('name', 'age'),
              order: fc.constantFrom('asc', 'desc'),
            }) as fc.Arbitrary<SortConfig<any>>,
            { minLength: 1, maxLength: 2 }
          ),
          (items, sortConfigs) => {
            const result = sortByMultiple(items, sortConfigs)
            expect(result.length).toBe(items.length)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not mutate original array', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            minLength: 1,
            maxLength: 50,
          }),
          (items) => {
            const original = [...items]
            const sortConfigs: SortConfig<any>[] = [
              { field: 'name', order: 'asc' },
              { field: 'age', order: 'desc' },
            ]
            sortByMultiple(items, sortConfigs)
            expect(items).toEqual(original)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should return original array when no sort configs provided', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            maxLength: 50,
          }),
          (items) => {
            const result = sortByMultiple(items, [])
            expect(result).toEqual(items)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should apply primary sort correctly', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ priority: fc.integer({ min: 1, max: 5 }), name: fc.string() }), {
            minLength: 2,
            maxLength: 30,
          }),
          (items) => {
            const sortConfigs: SortConfig<any>[] = [
              { field: 'priority', order: 'asc' },
              { field: 'name', order: 'asc' },
            ]
            const result = sortByMultiple(items, sortConfigs)

            // Check primary sort (priority)
            for (let i = 1; i < result.length; i++) {
              expect(result[i].priority).toBeGreaterThanOrEqual(result[i - 1].priority)
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should apply secondary sort when primary values are equal', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              priority: fc.constantFrom(1, 2, 3),
              name: fc.string({ minLength: 1, maxLength: 10 }),
            }),
            { minLength: 5, maxLength: 20 }
          ),
          (items) => {
            const sortConfigs: SortConfig<any>[] = [
              { field: 'priority', order: 'asc' },
              { field: 'name', order: 'asc' },
            ]
            const result = sortByMultiple(items, sortConfigs)

            // Check that items with same priority are sorted by name
            for (let i = 1; i < result.length; i++) {
              if (result[i].priority === result[i - 1].priority) {
                const prevName = result[i - 1].name.toLowerCase()
                const currName = result[i].name.toLowerCase()
                expect(currName >= prevName).toBe(true)
              }
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('toggleSortOrder', () => {
    it('should toggle asc to desc', () => {
      expect(toggleSortOrder('asc')).toBe('desc')
    })

    it('should toggle desc to asc', () => {
      expect(toggleSortOrder('desc')).toBe('asc')
    })

    it('should be reversible', () => {
      fc.assert(
        fc.property(fc.constantFrom('asc', 'desc'), (order) => {
          const toggled = toggleSortOrder(order)
          const toggledBack = toggleSortOrder(toggled)
          expect(toggledBack).toBe(order)
        }),
        { numRuns: 20 }
      )
    })
  })

  describe('createSortComparator', () => {
    it('should create a valid comparator function', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ value: fc.integer() }), {
            minLength: 2,
            maxLength: 50,
          }),
          (items) => {
            const comparator = createSortComparator('value', 'asc')
            const result = [...items].sort(comparator)

            for (let i = 1; i < result.length; i++) {
              expect(result[i].value).toBeGreaterThanOrEqual(result[i - 1].value)
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should produce same result as sortBy', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            minLength: 1,
            maxLength: 30,
          }),
          fc.constantFrom('name', 'age'),
          fc.constantFrom('asc', 'desc'),
          (items, field, order) => {
            const comparator = createSortComparator(field, order)
            const result1 = [...items].sort(comparator)
            const result2 = sortBy(items, field, order)

            expect(result1).toEqual(result2)
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
