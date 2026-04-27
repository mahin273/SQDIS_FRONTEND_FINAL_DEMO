/**
 * Property-based tests for ExportButton component
 * 
 * **Feature: frontend-pages-completion, Property 14: Data Export Functionality**
 * 
 * For any page with export functionality and any export format (CSV or JSON),
 * clicking export should generate a downloadable file containing current filtered
 * data in the specified format.
 * 
 * **Validates Requirements:** 2.10, 3.5, 4.10, 6.10
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fc from 'fast-check'
import { ExportButton } from './ExportButton'
import { ToastProvider } from '@/components/ui/toast'
import * as exportUtils from '@/utils/export'

// Mock the export utilities
vi.mock('@/utils/export', () => ({
  exportAsCSV: vi.fn(),
  exportAsJSON: vi.fn(),
}))

describe('ExportButton - Property Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset mock implementations to default (no-op)
    vi.mocked(exportUtils.exportAsCSV).mockImplementation(() => {})
    vi.mocked(exportUtils.exportAsJSON).mockImplementation(() => {})
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  const renderWithToast = (ui: React.ReactElement) => {
    return render(<ToastProvider>{ui}</ToastProvider>)
  }

  // Arbitraries for generating test data
  const dataItemArbitrary = fc.record({
    id: fc.oneof(fc.integer(), fc.uuid()),
    name: fc.string({ minLength: 1, maxLength: 50 }),
    value: fc.oneof(fc.integer(), fc.float(), fc.string()),
    status: fc.constantFrom('active', 'inactive', 'pending'),
  })

  const dataArrayArbitrary = fc.array(dataItemArbitrary, {
    minLength: 1,
    maxLength: 20,
  })

  const filenameArbitrary = fc
    .string({ minLength: 1, maxLength: 30 })
    .filter((s) => s.trim().length > 0)
    .map((s) => s.replace(/[^a-zA-Z0-9_-]/g, '_'))

  const formatArbitrary = fc.constantFrom('csv', 'json') as fc.Arbitrary<'csv' | 'json'>

  const columnsArbitrary = fc.array(fc.constantFrom('id', 'name', 'value', 'status'), {
    minLength: 1,
    maxLength: 4,
  })

  describe('Property 14: Data Export Functionality', () => {
    it('should call appropriate export function for any data and format combination', async () => {
      await fc.assert(
        fc.asyncProperty(
          dataArrayArbitrary,
          filenameArbitrary,
          formatArbitrary,
          async (data, filename, format) => {
            const user = userEvent.setup()

            const { container } = renderWithToast(
              <ExportButton data={data} filename={filename} format={format} />
            )

            const button = within(container).getByRole('button', {
              name: new RegExp(`export as ${format}`, 'i'),
            })

            await user.click(button)

            await waitFor(() => {
              if (format === 'csv') {
                expect(exportUtils.exportAsCSV).toHaveBeenCalledWith(
                  data,
                  expect.stringContaining(filename),
                  undefined
                )
              } else {
                expect(exportUtils.exportAsJSON).toHaveBeenCalledWith(
                  data,
                  expect.stringContaining(filename)
                )
              }
            }, { timeout: 500 })

            cleanup()
          }
        ),
        { numRuns: 50 }
      )
    }, 30000)

    it('should generate correct filename with extension for any format', async () => {
      await fc.assert(
        fc.asyncProperty(
          dataArrayArbitrary,
          filenameArbitrary,
          formatArbitrary,
          async (data, filename, format) => {
            const user = userEvent.setup()

            const { container } = renderWithToast(
              <ExportButton data={data} filename={filename} format={format} />
            )

            const button = within(container).getByRole('button', {
              name: new RegExp(`export as ${format}`, 'i'),
            })

            await user.click(button)

            const expectedExtension = format === 'csv' ? '.csv' : '.json'
            const expectedFilename = filename.endsWith(expectedExtension)
              ? filename
              : `${filename}${expectedExtension}`

            await waitFor(() => {
              if (format === 'csv') {
                expect(exportUtils.exportAsCSV).toHaveBeenCalledWith(
                  data,
                  expectedFilename,
                  undefined
                )
              } else {
                expect(exportUtils.exportAsJSON).toHaveBeenCalledWith(
                  data,
                  expectedFilename
                )
              }
            }, { timeout: 500 })

            cleanup()
          }
        ),
        { numRuns: 50 }
      )
    }, 30000)

    it('should export with specified columns for CSV format', async () => {
      await fc.assert(
        fc.asyncProperty(
          dataArrayArbitrary,
          filenameArbitrary,
          columnsArbitrary,
          async (data, filename, columns) => {
            const user = userEvent.setup()

            const { container } = renderWithToast(
              <ExportButton
                data={data}
                filename={filename}
                format="csv"
                columns={columns}
              />
            )

            const button = within(container).getByRole('button', {
              name: /export as csv/i,
            })

            await user.click(button)

            await waitFor(() => {
              expect(exportUtils.exportAsCSV).toHaveBeenCalledWith(
                data,
                expect.any(String),
                columns
              )
            }, { timeout: 500 })

            cleanup()
          }
        ),
        { numRuns: 50 }
      )
    }, 30000)

    it('should preserve data integrity - exported data should match input data', async () => {
      await fc.assert(
        fc.asyncProperty(
          dataArrayArbitrary,
          filenameArbitrary,
          formatArbitrary,
          async (data, filename, format) => {
            // Clear mocks before each iteration
            vi.clearAllMocks()
            
            const user = userEvent.setup()

            const { container } = renderWithToast(
              <ExportButton data={data} filename={filename} format={format} />
            )

            const button = within(container).getByRole('button', {
              name: new RegExp(`export as ${format}`, 'i'),
            })

            await user.click(button)

            await waitFor(() => {
              if (format === 'csv') {
                const calls = vi.mocked(exportUtils.exportAsCSV).mock.calls
                expect(calls.length).toBeGreaterThan(0)
                const call = calls[calls.length - 1] // Get the last call
                expect(call[0]).toEqual(data)
              } else {
                const calls = vi.mocked(exportUtils.exportAsJSON).mock.calls
                expect(calls.length).toBeGreaterThan(0)
                const call = calls[calls.length - 1] // Get the last call
                expect(call[0]).toEqual(data)
              }
            }, { timeout: 500 })

            cleanup()
          }
        ),
        { numRuns: 50 }
      )
    }, 30000)

    it('should have correct accessibility attributes for any format', () => {
      fc.assert(
        fc.property(
          dataArrayArbitrary,
          filenameArbitrary,
          formatArbitrary,
          (data, filename, format) => {
            const { container } = renderWithToast(
              <ExportButton data={data} filename={filename} format={format} />
            )

            const button = within(container).getByRole('button', {
              name: new RegExp(`export as ${format}`, 'i'),
            })

            expect(button).toHaveAttribute(
              'aria-label',
              `Export as ${format.toUpperCase()}`
            )

            cleanup()
          }
        ),
        { numRuns: 50 }
      )
    })
  })

  describe('Edge Cases', () => {
    it('should handle empty data array correctly', () => {
      fc.assert(
        fc.property(filenameArbitrary, formatArbitrary, (filename, format) => {
          const { container } = renderWithToast(
            <ExportButton data={[]} filename={filename} format={format} />
          )

          const button = within(container).getByRole('button', {
            name: new RegExp(`export as ${format}`, 'i'),
          })

          // Button should be disabled for empty data
          expect(button).toBeDisabled()

          cleanup()
        }),
        { numRuns: 30 }
      )
    })

    it('should handle data with null and undefined values', async () => {
      const nullableData = fc.array(
        fc.record({
          id: fc.integer(),
          name: fc.option(fc.string(), { nil: null }),
          value: fc.option(fc.integer(), { nil: undefined }),
        }),
        { minLength: 1, maxLength: 10 }
      )

      await fc.assert(
        fc.asyncProperty(
          nullableData,
          filenameArbitrary,
          formatArbitrary,
          async (data, filename, format) => {
            const user = userEvent.setup()

            const { container } = renderWithToast(
              <ExportButton data={data} filename={filename} format={format} />
            )

            const button = within(container).getByRole('button', {
              name: new RegExp(`export as ${format}`, 'i'),
            })

            await user.click(button)

            await waitFor(() => {
              if (format === 'csv') {
                expect(exportUtils.exportAsCSV).toHaveBeenCalled()
              } else {
                expect(exportUtils.exportAsJSON).toHaveBeenCalled()
              }
            }, { timeout: 500 })

            cleanup()
          }
        ),
        { numRuns: 30 }
      )
    }, 20000)
  })
})
