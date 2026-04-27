/**
 * Property-based tests for export utilities
 */

import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { convertToCSV, convertToJSON, exportAsCSV, exportAsJSON } from './export'

describe('Export Utilities - Property Tests', () => {
  describe('convertToCSV', () => {
    it('should return empty string for empty array', () => {
      fc.assert(
        fc.property(fc.constant([]), (data) => {
          const result = convertToCSV(data)
          expect(result).toBe('')
        })
      )
    })

    it('should include all specified columns in header', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ a: fc.string(), b: fc.integer(), c: fc.boolean() }), {
            minLength: 1,
            maxLength: 10,
          }),
          fc.array(fc.constantFrom('a', 'b', 'c'), { minLength: 1, maxLength: 3 }),
          (data, columns) => {
            const result = convertToCSV(data, columns)
            const lines = result.split('\n')
            const header = lines[0]

            columns.forEach((col) => {
              expect(header).toContain(col)
            })
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should have correct number of rows (header + data rows)', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), age: fc.integer() }), {
            minLength: 1,
            maxLength: 50,
          }),
          (data) => {
            const result = convertToCSV(data)
            const lines = result.split('\n')
            expect(lines.length).toBe(data.length + 1) // +1 for header
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should escape values containing commas', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              text: fc.string().filter((s) => s.includes(',')),
            }),
            { minLength: 1, maxLength: 10 }
          ),
          (data) => {
            const result = convertToCSV(data)
            const lines = result.split('\n')

            // Check that values with commas are wrapped in quotes
            lines.slice(1).forEach((line) => {
              expect(line).toMatch(/"[^"]*,[^"]*"/)
            })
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
              a: fc.option(fc.string(), { nil: null }),
              b: fc.option(fc.integer(), { nil: undefined }),
            }),
            { minLength: 1, maxLength: 10 }
          ),
          (data) => {
            const result = convertToCSV(data)
            expect(result).toBeDefined()
            expect(typeof result).toBe('string')
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('convertToJSON', () => {
    it('should produce valid JSON', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), value: fc.integer() }), {
            maxLength: 20,
          }),
          (data) => {
            const result = convertToJSON(data)
            expect(() => JSON.parse(result)).not.toThrow()
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should preserve data when parsed back', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ id: fc.uuid(), count: fc.nat() }), {
            maxLength: 20,
          }),
          (data) => {
            const json = convertToJSON(data)
            const parsed = JSON.parse(json)
            expect(parsed).toEqual(data)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should format with indentation when pretty is true', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ a: fc.string() }), { minLength: 1, maxLength: 5 }),
          (data) => {
            const result = convertToJSON(data, true)
            expect(result).toContain('\n')
            expect(result).toContain('  ') // 2-space indentation
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not format with indentation when pretty is false', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ a: fc.string() }), { minLength: 1, maxLength: 5 }),
          (data) => {
            const result = convertToJSON(data, false)
            expect(result).not.toContain('\n')
          }
        ),
        { numRuns: 20 }
      )
    })
  })

  describe('exportAsCSV and exportAsJSON', () => {
    it('should not throw errors when called', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({ name: fc.string(), value: fc.integer() }), {
            maxLength: 10,
          }),
          fc.string({ minLength: 1, maxLength: 20 }),
          (data, filename) => {
            // These functions create DOM elements and trigger downloads
            // We just verify they don't throw errors
            expect(() => exportAsCSV(data, filename)).not.toThrow()
            expect(() => exportAsJSON(data, filename)).not.toThrow()
          }
        ),
        { numRuns: 50 }
      )
    })
  })
})
