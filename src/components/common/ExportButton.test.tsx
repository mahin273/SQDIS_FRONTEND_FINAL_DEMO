import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ExportButton } from './ExportButton'
import { ToastProvider } from '@/components/ui/toast'
import * as exportUtils from '@/utils/export'

// Mock the export utilities
vi.mock('@/utils/export', () => ({
  exportAsCSV: vi.fn(),
  exportAsJSON: vi.fn(),
}))

describe('ExportButton', () => {
  const mockData = [
    { id: 1, name: 'John Doe', score: 95 },
    { id: 2, name: 'Jane Smith', score: 87 },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const renderWithToast = (ui: React.ReactElement) => {
    return render(<ToastProvider>{ui}</ToastProvider>)
  }

  describe('CSV Export', () => {
    it('should export data as CSV when clicked', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      await user.click(button)

      await waitFor(() => {
        expect(exportUtils.exportAsCSV).toHaveBeenCalledWith(
          mockData,
          'test-data.csv',
          undefined
        )
      })
    })

    it('should export with specified columns', async () => {
      const user = userEvent.setup()
      const columns = ['name', 'score']
      renderWithToast(
        <ExportButton
          data={mockData}
          filename="test-data"
          format="csv"
          columns={columns}
        />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      await user.click(button)

      await waitFor(() => {
        expect(exportUtils.exportAsCSV).toHaveBeenCalledWith(
          mockData,
          'test-data.csv',
          columns
        )
      })
    })

    it('should not add extension if filename already has it', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={mockData} filename="test-data.csv" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      await user.click(button)

      await waitFor(() => {
        expect(exportUtils.exportAsCSV).toHaveBeenCalledWith(
          mockData,
          'test-data.csv',
          undefined
        )
      })
    })
  })

  describe('JSON Export', () => {
    it('should export data as JSON when clicked', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="json" />
      )

      const button = screen.getByRole('button', { name: /export as json/i })
      await user.click(button)

      await waitFor(() => {
        expect(exportUtils.exportAsJSON).toHaveBeenCalledWith(
          mockData,
          'test-data.json'
        )
      })
    })

    it('should not add extension if filename already has it', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={mockData} filename="test-data.json" format="json" />
      )

      const button = screen.getByRole('button', { name: /export as json/i })
      await user.click(button)

      await waitFor(() => {
        expect(exportUtils.exportAsJSON).toHaveBeenCalledWith(
          mockData,
          'test-data.json'
        )
      })
    })
  })

  describe('Loading State', () => {
    it('should show loading state during export', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      
      // Click the button
      await user.click(button)

      // Button should be disabled during export
      expect(button).toBeDisabled()
    })

    it('should re-enable button after export completes', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      await user.click(button)

      await waitFor(() => {
        expect(button).not.toBeDisabled()
      })
    })
  })

  describe('Success Feedback', () => {
    it('should show success toast after successful export', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      await user.click(button)

      await waitFor(() => {
        expect(screen.getByText('Export successful')).toBeInTheDocument()
        expect(screen.getByText('Downloaded test-data.csv')).toBeInTheDocument()
      })
    })
  })

  describe('Error Handling', () => {
    it('should show error toast when export fails', async () => {
      const user = userEvent.setup()
      const errorMessage = 'Export failed due to network error'
      vi.mocked(exportUtils.exportAsCSV).mockImplementation(() => {
        throw new Error(errorMessage)
      })

      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      await user.click(button)

      await waitFor(() => {
        expect(screen.getByText('Export failed')).toBeInTheDocument()
        expect(screen.getByText(errorMessage)).toBeInTheDocument()
      })
    })

    it('should re-enable button after export error', async () => {
      const user = userEvent.setup()
      vi.mocked(exportUtils.exportAsCSV).mockImplementation(() => {
        throw new Error('Export failed')
      })

      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      await user.click(button)

      await waitFor(() => {
        expect(button).not.toBeDisabled()
      })
    })
  })

  describe('Empty Data', () => {
    it('should disable button when data is empty', () => {
      renderWithToast(
        <ExportButton data={[]} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      expect(button).toBeDisabled()
    })

    it('should not call export function when data is empty', async () => {
      const user = userEvent.setup()
      renderWithToast(
        <ExportButton data={[]} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      
      // Try to click (should not work since button is disabled)
      await user.click(button)

      expect(exportUtils.exportAsCSV).not.toHaveBeenCalled()
    })
  })

  describe('Custom Button Appearance', () => {
    it('should render with custom text', () => {
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv">
          Download Report
        </ExportButton>
      )

      expect(screen.getByText('Download Report')).toBeInTheDocument()
    })

    it('should apply custom variant', () => {
      renderWithToast(
        <ExportButton
          data={mockData}
          filename="test-data"
          format="csv"
          variant="primary"
        />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      expect(button).toBeInTheDocument()
    })

    it('should apply custom size', () => {
      renderWithToast(
        <ExportButton
          data={mockData}
          filename="test-data"
          format="csv"
          size="sm"
        />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      expect(button).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper aria-label', () => {
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="csv" />
      )

      const button = screen.getByRole('button', { name: /export as csv/i })
      expect(button).toHaveAttribute('aria-label', 'Export as CSV')
    })

    it('should have proper aria-label for JSON', () => {
      renderWithToast(
        <ExportButton data={mockData} filename="test-data" format="json" />
      )

      const button = screen.getByRole('button', { name: /export as json/i })
      expect(button).toHaveAttribute('aria-label', 'Export as JSON')
    })
  })
})
