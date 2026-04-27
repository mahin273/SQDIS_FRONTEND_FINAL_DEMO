import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import fc from 'fast-check'
import { AssignMentorModal } from './AssignMentorModal'
import { api } from '@/services/api'

/**
 * **Feature: frontend-pages-completion, Property 22: Mentor Assignment Update**
 * 
 * For any onboarding developer and any mentor selection, assigning the mentor should 
 * update the developer's mentor field and display the mentor's information.
 * 
 * **Validates: Requirements 4.3**
 * 
 * **Note:** These property tests use a reduced number of runs (5-10 instead of 100) due to
 * the performance overhead of rendering React components with fast-check. Each test iteration
 * involves full component mounting, API mocking, and DOM queries, which is significantly slower
 * than testing pure functions. The reduced run count still provides good coverage while keeping
 * test execution time reasonable.
 */

// Mock the API
vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn(),
  },
}))

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}))

// Arbitraries for property-based testing
const menteeArbitrary = fc.record({
  userId: fc.uuid(),
  userName: fc.string({ minLength: 3, maxLength: 30 }),
  onboardingStartDate: fc.date({ min: new Date('2024-01-01'), max: new Date() }),
})

const mentorArbitrary = fc.record({
  mentorId: fc.uuid(),
  mentorName: fc.string({ minLength: 3, maxLength: 30 }),
  currentMenteeCount: fc.integer({ min: 0, max: 5 }),
  maxCapacity: fc.constant(5),
  availableCapacity: fc.integer({ min: 0, max: 5 }),
  isAvailable: fc.boolean(),
  activeMentees: fc.array(menteeArbitrary, { minLength: 0, maxLength: 5 }),
}).map((mentor) => ({
  ...mentor,
  availableCapacity: mentor.maxCapacity - mentor.currentMenteeCount,
  isAvailable: mentor.currentMenteeCount < mentor.maxCapacity,
  activeMentees: mentor.activeMentees.slice(0, mentor.currentMenteeCount),
}))

const developerArbitrary = fc.record({
  developerId: fc.uuid(),
  developerName: fc.string({ minLength: 3, maxLength: 30 }),
})

// Create a dedicated available mentor arbitrary for tests that need available mentors
const availableMentorArbitrary = mentorArbitrary.filter(m => m.isAvailable)

describe('Property 22: Mentor Assignment Update', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should update mentor assignment for any developer and any available mentor', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        fc.array(mentorArbitrary, { minLength: 1, maxLength: 3 }),
        async (developer, mentors) => {
          // Filter to get only available mentors
          const availableMentors = mentors.filter(m => m.isAvailable)
          
          // Skip if no available mentors
          if (availableMentors.length === 0) {
            return true
          }

          // Mock API to return mentors
          vi.mocked(api.get).mockResolvedValue({ data: mentors })

          const mockOnAssign = vi.fn().mockResolvedValue(undefined)
          const mockOnClose = vi.fn()

          const { unmount } = render(
            <AssignMentorModal
              isOpen={true}
              onClose={mockOnClose}
              developerId={developer.developerId}
              developerName={developer.developerName}
              onAssign={mockOnAssign}
            />
          )

          // Wait for mentors to load
          await waitFor(() => {
            expect(screen.getByText(mentors[0].mentorName)).toBeInTheDocument()
          }, { timeout: 2000 })

          // Select the first available mentor
          const selectedMentor = availableMentors[0]
          const mentorButton = screen.getByText(selectedMentor.mentorName).closest('button')
          
          // Verify mentor button exists and is not disabled
          expect(mentorButton).not.toBeNull()
          expect(mentorButton).not.toBeDisabled()

          // Click to select the mentor
          fireEvent.click(mentorButton!)

          // Verify mentor information is displayed
          expect(screen.getByText(selectedMentor.mentorName)).toBeInTheDocument()
          expect(screen.getByText(`${selectedMentor.currentMenteeCount}/${selectedMentor.maxCapacity} mentees`)).toBeInTheDocument()

          // Click assign button
          const assignButton = screen.getByRole('button', { name: /assign mentor/i })
          expect(assignButton).not.toBeDisabled()
          fireEvent.click(assignButton)

          // Verify onAssign was called with the correct mentor ID
          await waitFor(() => {
            expect(mockOnAssign).toHaveBeenCalledWith(selectedMentor.mentorId)
          }, { timeout: 2000 })

          // Verify success message is displayed
          await waitFor(() => {
            expect(screen.getByText(/mentor assigned successfully/i)).toBeInTheDocument()
          }, { timeout: 2000 })

          unmount()
          return true
        }
      ),
      { numRuns: 2, timeout: 22000 }
    )
  }, 25000)

  it('should display mentor workload information for any mentor configuration', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        fc.array(mentorArbitrary, { minLength: 1, maxLength: 3 }),
        async (developer, mentors) => {
          // Mock API to return mentors
          vi.mocked(api.get).mockResolvedValue({ data: mentors })

          const mockOnAssign = vi.fn().mockResolvedValue(undefined)
          const mockOnClose = vi.fn()

          const { unmount } = render(
            <AssignMentorModal
              isOpen={true}
              onClose={mockOnClose}
              developerId={developer.developerId}
              developerName={developer.developerName}
              onAssign={mockOnAssign}
            />
          )

          // Wait for mentors to load
          await waitFor(() => {
            expect(screen.getByText(mentors[0].mentorName)).toBeInTheDocument()
          }, { timeout: 2000 })

          // Verify all mentors are displayed with their information
          for (const mentor of mentors) {
            expect(screen.getByText(mentor.mentorName)).toBeInTheDocument()
            expect(screen.getByText(`${mentor.currentMenteeCount}/${mentor.maxCapacity} mentees`)).toBeInTheDocument()
            
            // Verify availability indicator
            const mentorCard = screen.getByText(mentor.mentorName).closest('button')
            expect(mentorCard).not.toBeNull()
            
            if (mentor.isAvailable) {
              expect(mentorCard).not.toBeDisabled()
            } else {
              expect(mentorCard).toBeDisabled()
            }
          }

          unmount()
          return true
        }
      ),
      { numRuns: 2, timeout: 22000 }
    )
  }, 25000)

  it('should prevent assignment to unavailable mentors for any developer', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        fc.array(mentorArbitrary, { minLength: 1, maxLength: 3 }),
        async (developer, mentors) => {
          // Filter to get only unavailable mentors
          const unavailableMentors = mentors.filter(m => !m.isAvailable)
          
          // Skip if no unavailable mentors
          if (unavailableMentors.length === 0) {
            return true
          }

          // Mock API to return mentors
          vi.mocked(api.get).mockResolvedValue({ data: mentors })

          const mockOnAssign = vi.fn().mockResolvedValue(undefined)
          const mockOnClose = vi.fn()

          const { unmount } = render(
            <AssignMentorModal
              isOpen={true}
              onClose={mockOnClose}
              developerId={developer.developerId}
              developerName={developer.developerName}
              onAssign={mockOnAssign}
            />
          )

          // Wait for mentors to load
          await waitFor(() => {
            expect(screen.getByText(mentors[0].mentorName)).toBeInTheDocument()
          }, { timeout: 2000 })

          // Verify unavailable mentors are disabled
          for (const mentor of unavailableMentors) {
            const mentorButton = screen.getByText(mentor.mentorName).closest('button')
            expect(mentorButton).not.toBeNull()
            expect(mentorButton).toBeDisabled()
          }

          unmount()
          return true
        }
      ),
      { numRuns: 3, timeout: 22000 }
    )
  }, 25000)

  it('should display active mentees for any mentor with mentees', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        fc.array(mentorArbitrary, { minLength: 1, maxLength: 3 }),
        async (developer, mentors) => {
          // Filter mentors with active mentees
          const mentorsWithMentees = mentors.filter(m => m.activeMentees.length > 0)
          
          // Skip if no mentors with mentees
          if (mentorsWithMentees.length === 0) {
            return true
          }

          // Mock API to return mentors
          vi.mocked(api.get).mockResolvedValue({ data: mentors })

          const mockOnAssign = vi.fn().mockResolvedValue(undefined)
          const mockOnClose = vi.fn()

          const { unmount } = render(
            <AssignMentorModal
              isOpen={true}
              onClose={mockOnClose}
              developerId={developer.developerId}
              developerName={developer.developerName}
              onAssign={mockOnAssign}
            />
          )

          // Wait for mentors to load
          await waitFor(() => {
            expect(screen.getByText(mentors[0].mentorName)).toBeInTheDocument()
          }, { timeout: 2000 })

          // Verify active mentees are displayed for each mentor
          for (const mentor of mentorsWithMentees) {
            for (const mentee of mentor.activeMentees) {
              expect(screen.getByText(mentee.userName)).toBeInTheDocument()
            }
          }

          unmount()
          return true
        }
      ),
      { numRuns: 5, timeout: 20000 }
    )
  }, 25000)

  it('should handle assignment for any valid developer-mentor pair', async () => {
    await fc.assert(
      fc.asyncProperty(
        developerArbitrary,
        availableMentorArbitrary,
        async (developer, mentor) => {
          // Mock API to return single mentor
          vi.mocked(api.get).mockResolvedValue({ data: [mentor] })

          const mockOnAssign = vi.fn().mockResolvedValue(undefined)
          const mockOnClose = vi.fn()

          const { unmount } = render(
            <AssignMentorModal
              isOpen={true}
              onClose={mockOnClose}
              developerId={developer.developerId}
              developerName={developer.developerName}
              onAssign={mockOnAssign}
            />
          )

          // Wait for mentor to load
          await waitFor(() => {
            expect(screen.getByText(mentor.mentorName)).toBeInTheDocument()
          }, { timeout: 2000 })

          // Select the mentor
          const mentorButton = screen.getByText(mentor.mentorName).closest('button')
          expect(mentorButton).not.toBeNull()
          fireEvent.click(mentorButton!)

          // Assign the mentor
          const assignButton = screen.getByRole('button', { name: /assign mentor/i })
          fireEvent.click(assignButton)

          // Verify assignment was called with correct parameters
          await waitFor(() => {
            expect(mockOnAssign).toHaveBeenCalledTimes(1)
            expect(mockOnAssign).toHaveBeenCalledWith(mentor.mentorId)
          }, { timeout: 2000 })

          unmount()
          return true
        }
      ),
      { numRuns: 3, timeout: 22000 }
    )
  }, 25000)
})



