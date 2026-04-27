import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CommitDetailModal } from './CommitDetailModal'
import type { Commit } from '@/types'

const mockCommit: Commit = {
  id: 'commit-1',
  sha: 'abc123def456',
  message: 'Add new feature for user authentication',
  authorEmail: 'john.doe@example.com',
  authorName: 'John Doe',
  developerId: 'dev-1',
  repositoryId: 'repo-1',
  repository: {
    id: 'repo-1',
    name: 'my-awesome-repo',
    url: 'https://github.com/owner/my-awesome-repo.git',
    organizationId: 'org-1',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  classification: 'FEATURE',
  linesAdded: 150,
  linesDeleted: 25,
  churnRatio: 0.143,
  createdAt: '2024-01-15T10:30:00Z',
}

describe('CommitDetailModal', () => {
  it('should not render when isOpen is false', () => {
    const { container } = render(
      <CommitDetailModal isOpen={false} onClose={vi.fn()} commit={mockCommit} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('should not render when commit is null', () => {
    const { container } = render(
      <CommitDetailModal isOpen={true} onClose={vi.fn()} commit={null} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('should render commit details when open with valid commit', () => {
    render(<CommitDetailModal isOpen={true} onClose={vi.fn()} commit={mockCommit} />)

    // Check for modal title
    expect(screen.getByText('Commit Details')).toBeInTheDocument()

    // Check for commit message
    expect(screen.getByText('Add new feature for user authentication')).toBeInTheDocument()

    // Check for classification badge
    expect(screen.getByText('Feature')).toBeInTheDocument()

    // Check for author information
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('john.doe@example.com')).toBeInTheDocument()

    // Check for SHA
    expect(screen.getByText('abc123def456')).toBeInTheDocument()

    // Check for repository name
    expect(screen.getByText('my-awesome-repo')).toBeInTheDocument()

    // Check for code changes
    expect(screen.getByText('+150')).toBeInTheDocument()
    expect(screen.getByText('-25')).toBeInTheDocument()
    expect(screen.getByText('175')).toBeInTheDocument() // Total changes

    // Check for churn ratio
    expect(screen.getByText('14.3%')).toBeInTheDocument()
  })

  it('should display GitHub link when repository URL is available', () => {
    render(<CommitDetailModal isOpen={true} onClose={vi.fn()} commit={mockCommit} />)

    const githubLink = screen.getByText('View on GitHub')
    expect(githubLink).toBeInTheDocument()
    expect(githubLink.closest('a')).toHaveAttribute(
      'href',
      'https://github.com/owner/my-awesome-repo/commit/abc123def456'
    )
    expect(githubLink.closest('a')).toHaveAttribute('target', '_blank')
    expect(githubLink.closest('a')).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('should not display GitHub link when repository URL is missing', () => {
    const commitWithoutUrl = {
      ...mockCommit,
      repository: {
        ...mockCommit.repository,
        url: undefined,
      },
    }

    render(<CommitDetailModal isOpen={true} onClose={vi.fn()} commit={commitWithoutUrl} />)

    expect(screen.queryByText('View on GitHub')).not.toBeInTheDocument()
  })

  it('should call onClose when close button is clicked', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<CommitDetailModal isOpen={true} onClose={onClose} commit={mockCommit} />)

    // Find and click the close button (X icon)
    const closeButton = screen.getByRole('button', { name: '' })
    await user.click(closeButton)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('should display correct classification colors for different types', () => {
    const classifications: Array<{ type: Commit['classification']; label: string }> = [
      { type: 'FEATURE', label: 'Feature' },
      { type: 'BUGFIX', label: 'Bugfix' },
      { type: 'REFACTOR', label: 'Refactor' },
      { type: 'TEST', label: 'Test' },
      { type: 'DOCUMENTATION', label: 'Documentation' },
      { type: 'CHORE', label: 'Chore' },
      { type: 'STYLE', label: 'Style' },
      { type: 'PERFORMANCE', label: 'Performance' },
    ]

    classifications.forEach(({ type, label }) => {
      const commit = { ...mockCommit, classification: type }
      const { unmount } = render(
        <CommitDetailModal isOpen={true} onClose={vi.fn()} commit={commit} />
      )

      expect(screen.getByText(label)).toBeInTheDocument()
      unmount()
    })
  })

  it('should format date correctly', () => {
    render(<CommitDetailModal isOpen={true} onClose={vi.fn()} commit={mockCommit} />)

    // Check that date is formatted (exact format may vary by locale)
    expect(screen.getByText(/January 15, 2024/)).toBeInTheDocument()
  })

  it('should display total lines changed correctly', () => {
    render(<CommitDetailModal isOpen={true} onClose={vi.fn()} commit={mockCommit} />)

    // Total = 150 + 25 = 175
    expect(screen.getByText('175')).toBeInTheDocument()
  })

  it('should display churn ratio as percentage', () => {
    const commitWithHighChurn = {
      ...mockCommit,
      linesAdded: 100,
      linesDeleted: 80,
      churnRatio: 0.444,
    }

    render(<CommitDetailModal isOpen={true} onClose={vi.fn()} commit={commitWithHighChurn} />)

    expect(screen.getByText('44.4%')).toBeInTheDocument()
  })

  it('should handle commits with zero lines changed', () => {
    const emptyCommit = {
      ...mockCommit,
      linesAdded: 0,
      linesDeleted: 0,
      churnRatio: 0,
    }

    render(<CommitDetailModal isOpen={true} onClose={vi.fn()} commit={emptyCommit} />)

    expect(screen.getByText('+0')).toBeInTheDocument()
    expect(screen.getByText('-0')).toBeInTheDocument()
    expect(screen.getByText('0.0%')).toBeInTheDocument()
  })
})
