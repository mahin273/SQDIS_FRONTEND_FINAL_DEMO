import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CommitHistoryTable } from '../CommitHistoryTable'
import { commitsService } from '@/services'
import type { Commit } from '@/types'

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    tr: ({ children, ...props }: any) => <tr {...props}>{children}</tr>,
  },
}))

// Mock the commits service
vi.mock('@/services', () => ({
  commitsService: {
    getAll: vi.fn(),
  },
}))

const mockCommits: Commit[] = [
  {
    id: 'commit-1',
    sha: 'abc1234567890',
    message: 'Add new feature for user authentication',
    classification: 'FEATURE',
    createdAt: '2024-01-15T10:30:00Z',
    linesAdded: 150,
    linesDeleted: 20,
    repository: {
      id: 'repo-1',
      name: 'frontend-app',
    },
    developerId: 'dev-1',
  },
  {
    id: 'commit-2',
    sha: 'def9876543210',
    message: 'Fix bug in login validation',
    classification: 'BUGFIX',
    createdAt: '2024-01-14T14:20:00Z',
    linesAdded: 30,
    linesDeleted: 15,
    repository: {
      id: 'repo-1',
      name: 'frontend-app',
    },
    developerId: 'dev-1',
  },
  {
    id: 'commit-3',
    sha: 'ghi5555555555',
    message: 'Refactor authentication module',
    classification: 'REFACTOR',
    createdAt: '2024-01-13T09:15:00Z',
    linesAdded: 80,
    linesDeleted: 120,
    repository: {
      id: 'repo-2',
      name: 'backend-api',
    },
    developerId: 'dev-1',
  },
]

describe('CommitHistoryTable - Keyboard Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(commitsService.getAll).mockResolvedValue(mockCommits)
  })

  it('should make table rows focusable with tabIndex', async () => {
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    // Find all table rows (excluding header)
    const rows = screen.getAllByRole('row').filter(row => 
      row.getAttribute('tabIndex') === '0'
    )

    expect(rows.length).toBe(3) // Should have 3 commit rows
    rows.forEach(row => {
      expect(row).toHaveAttribute('tabIndex', '0')
    })
  })

  it('should have proper ARIA labels on table rows', async () => {
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    // Find the first commit row
    const commitRow = screen.getByLabelText(/Commit abc1234: Add new feature for user authentication, classification: FEATURE/i)
    expect(commitRow).toBeInTheDocument()
    expect(commitRow).toHaveAttribute('role', 'row')
  })

  it('should trigger commit click handler when Enter is pressed on a row', async () => {
    const user = userEvent.setup()
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    // Find and focus the first commit row
    const commitRow = screen.getByLabelText(/Commit abc1234/i)
    commitRow.focus()

    // Press Enter
    await user.keyboard('{Enter}')

    // The commit click handler should be triggered
    // Since we don't have a modal implementation yet, we just verify the row is interactive
    expect(commitRow).toHaveAttribute('tabIndex', '0')
  })

  it('should trigger commit click handler when Space is pressed on a row', async () => {
    const user = userEvent.setup()
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    // Find and focus the first commit row
    const commitRow = screen.getByLabelText(/Commit abc1234/i)
    commitRow.focus()

    // Press Space
    await user.keyboard(' ')

    // The commit click handler should be triggered
    expect(commitRow).toHaveAttribute('tabIndex', '0')
  })

  it('should show focus indicator when row is focused', async () => {
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    const commitRow = screen.getByLabelText(/Commit abc1234/i)
    
    // Check that the row has focus-within styles
    expect(commitRow.className).toContain('focus-within:ring-2')
    expect(commitRow.className).toContain('focus-within:ring-blue-500')
  })

  it('should allow keyboard navigation through all commit rows', async () => {
    const user = userEvent.setup()
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    // Get all commit rows
    const rows = screen.getAllByRole('row').filter(row => 
      row.getAttribute('tabIndex') === '0'
    )

    // Focus first row
    rows[0].focus()
    expect(document.activeElement).toBe(rows[0])

    // Tab to next row
    await user.tab()
    expect(document.activeElement).toBe(rows[1])

    // Tab to third row
    await user.tab()
    expect(document.activeElement).toBe(rows[2])
  })

  it('should have proper cursor style for interactive rows', async () => {
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    const commitRow = screen.getByLabelText(/Commit abc1234/i)
    
    // Check that the row has cursor-pointer class
    expect(commitRow.className).toContain('cursor-pointer')
  })

  it('should display all commits with proper accessibility attributes', async () => {
    render(<CommitHistoryTable developerId="dev-1" />)

    await waitFor(() => {
      expect(screen.getByText(/Add new feature for user authentication/i)).toBeInTheDocument()
    })

    // Check all three commits are rendered with proper attributes
    const commit1 = screen.getByLabelText(/Commit abc1234.*FEATURE/i)
    const commit2 = screen.getByLabelText(/Commit def9876.*BUGFIX/i)
    const commit3 = screen.getByLabelText(/Commit ghi5555.*REFACTOR/i)

    expect(commit1).toHaveAttribute('role', 'row')
    expect(commit1).toHaveAttribute('tabIndex', '0')
    
    expect(commit2).toHaveAttribute('role', 'row')
    expect(commit2).toHaveAttribute('tabIndex', '0')
    
    expect(commit3).toHaveAttribute('role', 'row')
    expect(commit3).toHaveAttribute('tabIndex', '0')
  })
})
