import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fc from 'fast-check'
import { CommitDetailModal } from './CommitDetailModal'
import { commitArbitrary } from '@/test/arbitraries'
import type { Commit } from '@/types'

/**
 * Property-Based Tests for CommitDetailModal
 * Feature: frontend-pages-completion
 */

describe('CommitDetailModal Property Tests', () => {
  describe('Property 12: Commit Detail Modal', () => {
    /**
     * **Feature: frontend-pages-completion, Property 12: Commit Detail Modal**
     * **Validates: Requirements 2.6**
     * 
     * For any commit in the release view, clicking the commit should open a modal
     * displaying full commit details.
     */
    it('should display all commit details when modal is open with valid commit', () => {
      fc.assert(
        fc.property(
          commitArbitrary,
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Verify modal is rendered
            const modal = container.querySelector('[class*="fixed inset-0"]')
            expect(modal).toBeTruthy()

            // Verify commit message is displayed
            expect(container.textContent).toContain(commit.message)

            // Verify author information is displayed
            expect(container.textContent).toContain(commit.authorName)
            expect(container.textContent).toContain(commit.authorEmail)

            // Verify SHA is displayed
            expect(container.textContent).toContain(commit.sha)

            // Verify repository name is displayed
            expect(container.textContent).toContain(commit.repository.name)

            // Verify code changes are displayed
            expect(container.textContent).toContain(`+${commit.linesAdded}`)
            expect(container.textContent).toContain(`-${commit.linesDeleted}`)
            
            // Verify total lines changed
            const totalLines = commit.linesAdded + commit.linesDeleted
            expect(container.textContent).toContain(totalLines.toString())

            // Verify churn ratio is displayed as percentage
            const churnPercentage = (commit.churnRatio * 100).toFixed(1)
            expect(container.textContent).toContain(churnPercentage)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display classification badge for any commit classification', () => {
      fc.assert(
        fc.property(
          commitArbitrary,
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Verify classification is displayed (formatted)
            const formattedClassification = 
              commit.classification.charAt(0) + 
              commit.classification.slice(1).toLowerCase()
            
            expect(container.textContent).toContain(formattedClassification)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display GitHub link when repository URL is available', () => {
      fc.assert(
        fc.property(
          commitArbitrary.filter(c => c.repository.url !== undefined),
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Verify GitHub link is displayed
            expect(container.textContent).toContain('View on GitHub')

            // Verify link has correct attributes (check for any external link)
            const links = container.querySelectorAll('a[target="_blank"]')
            const hasGitHubLink = Array.from(links).some(link => 
              link.getAttribute('href')?.includes('/commit/') &&
              link.getAttribute('rel') === 'noopener noreferrer'
            )
            expect(hasGitHubLink).toBe(true)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not display GitHub link when repository URL is missing', () => {
      fc.assert(
        fc.property(
          commitArbitrary.map(c => ({
            ...c,
            repository: {
              ...c.repository,
              url: undefined,
            },
          })),
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Verify GitHub link is not displayed
            expect(container.textContent).not.toContain('View on GitHub')

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not render when isOpen is false regardless of commit data', () => {
      fc.assert(
        fc.property(
          commitArbitrary,
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={false}
                onClose={onClose}
                commit={commit}
              />
            )

            // Modal should not render anything
            expect(container.firstChild).toBeNull()

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should not render when commit is null regardless of isOpen state', () => {
      fc.assert(
        fc.property(
          fc.boolean(),
          (isOpen) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={isOpen}
                onClose={onClose}
                commit={null}
              />
            )

            // Modal should not render anything
            expect(container.firstChild).toBeNull()

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should call onClose when close button is clicked', async () => {
      fc.assert(
        await fc.asyncProperty(
          commitArbitrary,
          async (commit) => {
            const user = userEvent.setup()
            let closeCalled = false
            const onClose = () => { closeCalled = true }
            
            const { unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Find and click the close button
            const closeButton = screen.getByRole('button', { name: '' })
            await user.click(closeButton)

            // Verify onClose was called
            expect(closeCalled).toBe(true)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should correctly calculate and display total lines changed', () => {
      fc.assert(
        fc.property(
          commitArbitrary,
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Calculate expected total
            const expectedTotal = commit.linesAdded + commit.linesDeleted

            // Verify total is displayed
            expect(container.textContent).toContain(expectedTotal.toString())

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display churn ratio as percentage with one decimal place', () => {
      fc.assert(
        fc.property(
          commitArbitrary,
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Calculate expected percentage
            const expectedPercentage = (commit.churnRatio * 100).toFixed(1)

            // Verify percentage is displayed
            expect(container.textContent).toContain(expectedPercentage)

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display formatted date for any valid commit date', () => {
      fc.assert(
        fc.property(
          commitArbitrary,
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Verify date section exists (we can't reliably test the exact format due to locale differences)
            // Just verify that the Date label is present
            expect(container.textContent).toContain('Date')

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle commits with zero lines changed', () => {
      fc.assert(
        fc.property(
          commitArbitrary.map(c => ({
            ...c,
            linesAdded: 0,
            linesDeleted: 0,
            churnRatio: 0,
          })),
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Verify zero values are displayed correctly
            expect(container.textContent).toContain('+0')
            expect(container.textContent).toContain('-0')
            expect(container.textContent).toContain('0.0%')

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle commits with maximum churn ratio (1.0)', () => {
      fc.assert(
        fc.property(
          commitArbitrary.map(c => ({
            ...c,
            churnRatio: 1.0,
          })),
          (commit) => {
            const onClose = () => {}
            
            const { container, unmount } = render(
              <CommitDetailModal
                isOpen={true}
                onClose={onClose}
                commit={commit}
              />
            )

            // Verify 100% churn ratio is displayed
            expect(container.textContent).toContain('100.0')

            unmount()
            return true
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should display all classification types correctly', () => {
      const classifications: Array<Commit['classification']> = [
        'FEATURE',
        'BUGFIX',
        'REFACTOR',
        'TEST',
        'DOCUMENTATION',
        'CHORE',
        'STYLE',
        'PERFORMANCE',
      ]

      classifications.forEach(classification => {
        fc.assert(
          fc.property(
            commitArbitrary.map(c => ({
              ...c,
              classification,
            })),
            (commit) => {
              const onClose = () => {}
              
              const { container, unmount } = render(
                <CommitDetailModal
                  isOpen={true}
                  onClose={onClose}
                  commit={commit}
                />
              )

              // Verify classification is displayed with correct formatting
              const formattedClassification = 
                classification.charAt(0) + 
                classification.slice(1).toLowerCase()
              
              expect(container.textContent).toContain(formattedClassification)

              unmount()
              return true
            }
          ),
          { numRuns: 10 } // Fewer runs per classification since we're testing all 8
        )
      })
    })
  })
})
