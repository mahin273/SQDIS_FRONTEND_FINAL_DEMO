import * as React from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { exportAsCSV, exportAsJSON } from '@/utils/export'

export interface ExportButtonProps {
  /**
   * Data to export
   */
  data: any[]
  /**
   * Filename for the exported file (without extension)
   */
  filename: string
  /**
   * Export format
   */
  format: 'csv' | 'json'
  /**
   * Optional columns to include in CSV export
   * If not provided, all columns will be exported
   */
  columns?: string[]
  /**
   * Button variant
   */
  variant?: 'default' | 'primary' | 'outline' | 'ghost'
  /**
   * Button size
   */
  size?: 'default' | 'sm' | 'lg'
  /**
   * Custom button text
   */
  children?: React.ReactNode
}

/**
 * ExportButton component for exporting data as CSV or JSON
 * 
 * Features:
 * - CSV and JSON export formats
 * - Loading state during export generation
 * - Success/error feedback via toast notifications
 * - Customizable button appearance
 */
export function ExportButton({
  data,
  filename,
  format,
  columns,
  variant = 'outline',
  size = 'default',
  children,
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = React.useState(false)
  const { addToast } = useToast()

  const handleExport = React.useCallback(async () => {
    try {
      setIsExporting(true)

      // Simulate async operation for better UX
      await new Promise((resolve) => setTimeout(resolve, 100))

      // Generate filename with extension
      const extension = format === 'csv' ? '.csv' : '.json'
      const fullFilename = filename.endsWith(extension) ? filename : `${filename}${extension}`

      // Export based on format
      if (format === 'csv') {
        exportAsCSV(data, fullFilename, columns)
      } else {
        exportAsJSON(data, fullFilename)
      }

      // Show success feedback
      addToast({
        type: 'success',
        title: 'Export successful',
        message: `Downloaded ${fullFilename}`,
        duration: 3000,
      })
    } catch (error) {
      // Show error feedback
      addToast({
        type: 'error',
        title: 'Export failed',
        message: error instanceof Error ? error.message : 'An error occurred during export',
        duration: 5000,
      })
      console.error('Export error:', error)
    } finally {
      setIsExporting(false)
    }
  }, [data, filename, format, columns, addToast])

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleExport}
      disabled={isExporting || data.length === 0}
      isLoading={isExporting}
      aria-label={`Export as ${format.toUpperCase()}`}
    >
      {!isExporting && <Download className="h-4 w-4" />}
      {children || `Export ${format.toUpperCase()}`}
    </Button>
  )
}
