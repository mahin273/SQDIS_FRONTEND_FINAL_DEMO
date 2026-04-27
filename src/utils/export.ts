/**
 * Export utility functions for CSV and JSON generation
 */

/**
 * Convert data to CSV format
 */
export function convertToCSV<T extends Record<string, any>>(
  data: T[],
  columns?: string[]
): string {
  if (data.length === 0) {
    return ''
  }

  // Determine columns to export
  const cols = columns || Object.keys(data[0])

  // Create CSV header
  const header = cols.map(escapeCSVValue).join(',')

  // Create CSV rows
  const rows = data.map((item) =>
    cols.map((col) => escapeCSVValue(String(item[col] ?? ''))).join(',')
  )

  return [header, ...rows].join('\n')
}

/**
 * Escape CSV value to handle special characters
 */
function escapeCSVValue(value: string): string {
  // If value contains comma, newline, or quote, wrap in quotes and escape quotes
  if (value.includes(',') || value.includes('\n') || value.includes('"')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

/**
 * Convert data to JSON format
 */
export function convertToJSON<T>(data: T[], pretty = true): string {
  return JSON.stringify(data, null, pretty ? 2 : 0)
}

/**
 * Download data as a file
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Export data as CSV file
 */
export function exportAsCSV<T extends Record<string, any>>(
  data: T[],
  filename: string,
  columns?: string[]
): void {
  const csv = convertToCSV(data, columns)
  downloadFile(csv, filename, 'text/csv;charset=utf-8;')
}

/**
 * Export data as JSON file
 */
export function exportAsJSON<T>(data: T[], filename: string, pretty = true): void {
  const json = convertToJSON(data, pretty)
  downloadFile(json, filename, 'application/json;charset=utf-8;')
}
