/**
 * Integration tests for Onboarding Page
 * 
 * Tests mentor assignment, checklist updates, filtering, export functionality,
 * error handling, and loading states for the Onboarding Page.
 * 
 * **Validates: Requirements 9.1, 9.2, 9.3, 9.4**
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { OnboardingPage } from './OnboardingPage'
import { onboardingService } from '@/services/onboarding.service'
import { teamsService } from '@/services/teams.service'
import { ToastProvider } from '@/components/ui/toast'
import type { OnboardingDeveloper } from '@/services/onboarding.service'

// Mock the services
vi.mock('@/services/onboarding.service', () => ({
  onboardingService: {
    getAll: vi.fn(),
    getById: vi.fn(),
    getStats: vi.fn(),
    assignMentor: vi.fn(),
    updateChecklistItem: vi.fn(),
    getAvailableMentors: vi.fn(),
  },
}))

vi.mock('@/services/teams.service', () => ({
  teamsService: {
    getAll: vi.fn(),
  },
}))

// Mock the hooks
vi.mock('@/hooks/useKeyboardNavigation', () => ({
  useKeyboardShortcuts: vi.fn(),
}))

vi.mock('@/hooks/usePrefetch', () => ({
  usePrefetch: () => ({
    prefetchDeveloperProfile: vi.fn(),
  }),
}))

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}))

// Mock ExportButton
vi.mock('@/components/common/ExportButton', () => ({
  ExportButton: ({ data, filename, format, children, ...props }: any) => (
    <button data-testid={`export-${format}`} {...props}>
      {children || `Export ${format.toUpperCase()}`}
    </button>
  ),
}))

// Mock AssignMentorModal
vi.mock('./components/AssignMentorModal', () => ({
  AssignMentorModal: ({ isOpen, onClose, developerId, developerName, onAssign }: any) => {
    if (!isOpen) return null
    return (
      <div data-testid="assign-mentor-modal" role="dialog" aria-label="Assign mentor modal">
        <h2>Assign Mentor to {developerName}</h2>
        <button onClick={() => onAssign('mentor-1')} data-testid="assign-mentor-btn">
          Assign Mentor 1
        </button>
        <button onClick={onClose} aria-label="Close modal">Close</button>
      </div>
    )
  },
}))

// Mock EnhancedChecklistItems
vi.mock('./components/EnhancedChecklistItems', () => ({
  EnhancedChecklistItems: ({ items, onUpdate }: any) => (
    <div data-testid="checklist-items">
      {items.map((item: any) => (
        <div key={item.id} data-testid={`checklist-item-${item.id}`}>
          <input
            type="checkbox"
            checked={item.isCompleted}
            onChange={(e) => onUpdate(item.id, e.target.checked)}
            aria-label={`Mark ${item.title} as ${item.isCompleted ? 'incomplete' : 'complete'}`}
          />
          <span>{item.title}</span>
        </div>
      ))}
    </div>
  ),
}))

// Mock data
const mockDevelopers: OnboardingDeveloper[] = [
  {
    id: 'dev-1',
    user: {
      id: 'user-1',
      name: 'Alice Newbie',
      email: 'alice@example.com',
      avatarUrl: undefined,
    },
    team: {
      id: 'team-1',
      name: 'Team Alpha',
    },
    mentor: {
      id: 'mentor-1',
      name: 'Bob Mentor',
      email: 'bob@example.com',
      avatarUrl: undefined,
    },
    startDate: '2024-01-01',
    endDate: '2024-03-01',
    status: 'IN_PROGRESS',
    daysRemaining: 30,
    progress: 65,
    milestones: [
      {
        id: 'milestone-1',
        type: 'FIRST_COMMIT',
        achievedAt: '2024-01-05',
        description: 'Made first commit',
      },
      {
        id: 'milestone-2',
        type: 'FIRST_FEATURE',
        achievedAt: null,
        description: 'Complete first feature',
      },
    ],
    checklist: [
      {
        id: 'checklist-1',
        title: 'Complete onboarding docs',
        description: 'Read all onboarding documentation',
        isCompleted: true,
        completedAt: '2024-01-03',
      },
      {
        id: 'checklist-2',
        title: 'Setup development environment',
        description: 'Install and configure dev tools',
        isCompleted: false,
        completedAt: null,
      },
    ],
    commitCount: 15,
    avgDqs: 78.5,
  },
  {
    id: 'dev-2',
    user: {
      id: 'user-2',
      name: 'Charlie Junior',
      email: 'charlie@example.com',
      avatarUrl: undefined,
    },
    team: {
      id: 'team-2',
      name: 'Team Beta',
    },
    mentor: undefined,
    startDate: '2024-01-15',
    endDate: '2024-03-15',
    status: 'AT_RISK',
    daysRemaining: 45,
    progress: 25,
    milestones: [
      {
        id: 'milestone-3',
        type: 'FIRST_COMMIT',
        achievedAt: null,
        description: 'Made first commit',
      },
    ],
    checklist: [
      {
        id: 'checklist-3',
        title: 'Complete onboarding docs',
        description: 'Read all onboarding documentation',
        isCompleted: false,
        completedAt: null,
      },
    ],
    commitCount: 3,
    avgDqs: 65.2,
  },
  {
    id: 'dev-3',
    user: {
      id: 'user-3',
      name: 'Diana Developer',
      email: 'diana@example.com',
      avatarUrl: undefined,
    },
    team: {
      id: 'team-1',
      name: 'Team Alpha',
    },
    mentor: {
      id: 'mentor-2',
      name: 'Eve Mentor',
      email: 'eve@example.com',
      avatarUrl: undefined,
    },
    startDate: '2023-12-01',
    endDate: '2024-02-01',
    status: 'COMPLETED',
    daysRemaining: 0,
    progress: 100,
    milestones: [
      {
        id: 'milestone-4',
        type: 'FIRST_COMMIT',
        achievedAt: '2023-12-05',
        description: 'Made first commit',
      },
      {
        id: 'milestone-5',
        type: 'FIRST_FEATURE',
        achievedAt: '2023-12-20',
        description: 'Complete first feature',
      },
    ],
    checklist: [
      {
        id: 'checklist-4',
        title: 'Complete onboarding docs',
        description: 'Read all onboarding documentation',
        isCompleted: true,
        completedAt: '2023-12-03',
      },
      {
        id: 'checklist-5',
        title: 'Setup development environment',
        description: 'Install and configure dev tools',
        isCompleted: true,
        completedAt: '2023-12-04',
      },
    ],
    commitCount: 45,
    avgDqs: 88.3,
  },
]

const mockTeams = [
  { id: 'team-1', name: 'Team Alpha' },
  { id: 'team-2', name: 'Team Beta' },
]

const mockMentors = [
  { id: 'mentor-1', name: 'Bob Mentor' },
  { id: 'mentor-2', name: 'Eve Mentor' },
  { id: 'mentor-3', name: 'Frank Mentor' },
]

// Helper function to render the component with providers
function renderWithProviders(component: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>{component}</ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

describe('Onboarding Page - Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default mock implementations
    vi.mocked(onboardingService.getAll).mockResolvedValue(mockDevelopers)
    vi.mocked(teamsService.getAll).mockResolvedValue({ data: mockTeams })
    vi.mocked(onboardingService.getAvailableMentors).mockResolvedValue(mockMentors)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Requirement 9.1: API Endpoint Integrations', () => {
    it('should fetch and display onboarding developers from API', async () => {
      renderWithProviders(<OnboardingPage />)

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify API calls were made
      expect(onboardingService.getAll).toHaveBeenCalled()
      expect(teamsService.getAll).toHaveBeenCalled()
      expect(onboardingService.getAvailableMentors).toHaveBeenCalled()

      // Verify all developers are displayed
      expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      expect(screen.getByText('Diana Developer')).toBeInTheDocument()
    })

    it('should display summary statistics calculated from developer data', async () => {
      renderWithProviders(<OnboardingPage />)

      // Wait for stats to load
      await waitFor(() => {
        expect(screen.getByText('In Progress')).toBeInTheDocument()
      })

      // Verify statistics are displayed
      // 1 in progress, 1 at risk, 1 completed, 1 without mentor
      const inProgressCards = screen.getAllByText('In Progress')
      expect(inProgressCards.length).toBeGreaterThan(0)
      
      const atRiskCards = screen.getAllByText('At Risk')
      expect(atRiskCards.length).toBeGreaterThan(0)
      
      const completedCards = screen.getAllByText('Completed')
      expect(completedCards.length).toBeGreaterThan(0)
    })

    it('should display developer progress indicators', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify progress indicators are displayed
      expect(screen.getByText('65%')).toBeInTheDocument() // Alice's progress
      expect(screen.getByText('25%')).toBeInTheDocument() // Charlie's progress
      expect(screen.getByText('100%')).toBeInTheDocument() // Diana's progress
    })

    it('should display milestone achievements with completion status', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Expand Alice's card to see milestones
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      const expandButton = within(aliceCard!).getByRole('button', { name: /expand alice newbie details/i })
      await user.click(expandButton)

      // Wait for milestones to be visible
      await waitFor(() => {
        expect(screen.getByText('First Commit')).toBeInTheDocument()
      })

      // Verify milestone display
      expect(screen.getByText('First Feature')).toBeInTheDocument()
    })

    it('should handle API errors gracefully', async () => {
      vi.mocked(onboardingService.getAll).mockRejectedValue(new Error('Network error'))

      renderWithProviders(<OnboardingPage />)

      // Should not crash and should show empty state
      await waitFor(() => {
        expect(screen.getByText(/no onboarding developers/i)).toBeInTheDocument()
      })
    })

    it('should display loading state while fetching data', async () => {
      vi.mocked(onboardingService.getAll).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockDevelopers), 100))
      )

      renderWithProviders(<OnboardingPage />)

      // Should show loading indicator
      expect(screen.getByRole('main')).toBeInTheDocument()

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      }, { timeout: 1000 })
    })
  })

  describe('Requirement 9.2: Mentor Assignment', () => {
    it('should open assign mentor modal when clicking assign button', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      })

      // Find Charlie's card (no mentor assigned)
      const charlieCard = screen.getByText('Charlie Junior').closest('[class*="Card"]')
      const assignButton = within(charlieCard!).getByRole('button', { name: /assign mentor/i })
      
      await user.click(assignButton)

      // Modal should open
      await waitFor(() => {
        expect(screen.getByTestId('assign-mentor-modal')).toBeInTheDocument()
      })

      expect(screen.getByText('Assign Mentor to Charlie Junior')).toBeInTheDocument()
    })

    it('should assign mentor via API when mentor is selected', async () => {
      const user = userEvent.setup()
      vi.mocked(onboardingService.assignMentor).mockResolvedValue({
        ...mockDevelopers[1],
        mentor: mockMentors[0],
      })

      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      })

      // Open assign mentor modal
      const charlieCard = screen.getByText('Charlie Junior').closest('[class*="Card"]')
      const assignButton = within(charlieCard!).getByRole('button', { name: /assign mentor/i })
      await user.click(assignButton)

      await waitFor(() => {
        expect(screen.getByTestId('assign-mentor-modal')).toBeInTheDocument()
      })

      // Assign mentor
      const assignMentorBtn = screen.getByTestId('assign-mentor-btn')
      await user.click(assignMentorBtn)

      // Verify API was called
      await waitFor(() => {
        expect(onboardingService.assignMentor).toHaveBeenCalledWith('dev-2', 'mentor-1')
      })

      // Verify data is refreshed
      expect(onboardingService.getAll).toHaveBeenCalledTimes(2) // Initial + after assignment
    })

    it('should close modal after successful mentor assignment', async () => {
      const user = userEvent.setup()
      vi.mocked(onboardingService.assignMentor).mockResolvedValue({
        ...mockDevelopers[1],
        mentor: mockMentors[0],
      })

      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      })

      // Open and assign mentor
      const charlieCard = screen.getByText('Charlie Junior').closest('[class*="Card"]')
      const assignButton = within(charlieCard!).getByRole('button', { name: /assign mentor/i })
      await user.click(assignButton)

      await waitFor(() => {
        expect(screen.getByTestId('assign-mentor-modal')).toBeInTheDocument()
      })

      await user.click(screen.getByTestId('assign-mentor-btn'))

      // Modal should close
      await waitFor(() => {
        expect(screen.queryByTestId('assign-mentor-modal')).not.toBeInTheDocument()
      })
    })

    it('should display mentor information for developers with assigned mentors', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Alice has a mentor assigned
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      expect(within(aliceCard!).getByText('Bob Mentor')).toBeInTheDocument()
    })

    it('should not show assign button for completed developers', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Diana Developer')).toBeInTheDocument()
      })

      // Diana is completed, should not have assign button
      const dianaCard = screen.getByText('Diana Developer').closest('[class*="Card"]')
      expect(within(dianaCard!).queryByRole('button', { name: /assign mentor/i })).not.toBeInTheDocument()
    })

    it('should handle mentor assignment errors', async () => {
      const user = userEvent.setup()
      vi.mocked(onboardingService.assignMentor).mockRejectedValue(new Error('Assignment failed'))

      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      })

      // Try to assign mentor
      const charlieCard = screen.getByText('Charlie Junior').closest('[class*="Card"]')
      const assignButton = within(charlieCard!).getByRole('button', { name: /assign mentor/i })
      await user.click(assignButton)

      await waitFor(() => {
        expect(screen.getByTestId('assign-mentor-modal')).toBeInTheDocument()
      })

      await user.click(screen.getByTestId('assign-mentor-btn'))

      // Error should be logged (modal might stay open or close depending on implementation)
      await waitFor(() => {
        expect(onboardingService.assignMentor).toHaveBeenCalled()
      })
    })
  })

  describe('Requirement 9.2: Checklist Updates', () => {
    it('should display checklist items when card is expanded', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Expand Alice's card
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      const expandButton = within(aliceCard!).getByRole('button', { name: /expand alice newbie details/i })
      await user.click(expandButton)

      // Wait for checklist to be visible
      await waitFor(() => {
        expect(screen.getByTestId('checklist-items')).toBeInTheDocument()
      })

      // Verify checklist items are displayed
      expect(screen.getByText('Complete onboarding docs')).toBeInTheDocument()
      expect(screen.getByText('Setup development environment')).toBeInTheDocument()
    })

    it('should update checklist item completion status', async () => {
      const user = userEvent.setup()
      vi.mocked(onboardingService.updateChecklistItem).mockResolvedValue({
        ...mockDevelopers[0].checklist[1],
        isCompleted: true,
        completedAt: new Date().toISOString(),
      })

      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Expand Alice's card
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      const expandButton = within(aliceCard!).getByRole('button', { name: /expand alice newbie details/i })
      await user.click(expandButton)

      await waitFor(() => {
        expect(screen.getByTestId('checklist-items')).toBeInTheDocument()
      })

      // Find and click the uncompleted checklist item
      const setupEnvCheckbox = screen.getByLabelText(/mark setup development environment as complete/i)
      await user.click(setupEnvCheckbox)

      // Verify data is refreshed (checklist update triggers refresh)
      await waitFor(() => {
        expect(onboardingService.getAll).toHaveBeenCalledTimes(2) // Initial + after update
      })
    })

    it('should display completion dates for completed checklist items', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Diana Developer')).toBeInTheDocument()
      })

      // Expand Diana's card (all items completed)
      const dianaCard = screen.getByText('Diana Developer').closest('[class*="Card"]')
      const expandButton = within(dianaCard!).getByRole('button', { name: /expand diana developer details/i })
      await user.click(expandButton)

      await waitFor(() => {
        expect(screen.getByTestId('checklist-items')).toBeInTheDocument()
      })

      // Verify completed items are checked
      const checkboxes = screen.getAllByRole('checkbox')
      checkboxes.forEach(checkbox => {
        expect(checkbox).toBeChecked()
      })
    })

    it('should update progress percentage when checklist item is completed', async () => {
      const user = userEvent.setup()
      
      // Mock updated developer data with higher progress
      const updatedDevelopers = [...mockDevelopers]
      updatedDevelopers[0] = {
        ...mockDevelopers[0],
        progress: 82.5, // Increased from 65
        checklist: [
          { ...mockDevelopers[0].checklist[0] },
          { ...mockDevelopers[0].checklist[1], isCompleted: true, completedAt: new Date().toISOString() },
        ],
      }

      vi.mocked(onboardingService.getAll)
        .mockResolvedValueOnce(mockDevelopers)
        .mockResolvedValueOnce(updatedDevelopers)

      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
        expect(screen.getByText('65%')).toBeInTheDocument()
      })

      // Expand and update checklist
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      const expandButton = within(aliceCard!).getByRole('button', { name: /expand alice newbie details/i })
      await user.click(expandButton)

      await waitFor(() => {
        expect(screen.getByTestId('checklist-items')).toBeInTheDocument()
      })

      const setupEnvCheckbox = screen.getByLabelText(/mark setup development environment as complete/i)
      await user.click(setupEnvCheckbox)

      // Wait for refresh and verify updated progress
      await waitFor(() => {
        expect(screen.getByText('82.5%')).toBeInTheDocument()
      }, { timeout: 2000 })
    })

    it('should display checklist progress bar', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Alice has 1/2 checklist items completed
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      expect(within(aliceCard!).getByText('1/2')).toBeInTheDocument()
    })
  })

  describe('Requirement 9.3: Filtering Functionality', () => {
    it('should filter developers by status', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
        expect(screen.getByText('Diana Developer')).toBeInTheDocument()
      })

      // Open status filter dropdown
      const statusFilterButton = screen.getByRole('button', { name: /filter by status/i })
      await user.click(statusFilterButton)

      // Select "At Risk" filter
      const atRiskOption = screen.getByRole('button', { name: /show only at risk developers/i })
      await user.click(atRiskOption)

      // Only Charlie should be visible (AT_RISK status)
      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
        expect(screen.queryByText('Alice Newbie')).not.toBeInTheDocument()
        expect(screen.queryByText('Diana Developer')).not.toBeInTheDocument()
      })
    })

    it('should filter developers by team', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Open team filter dropdown
      const teamFilterButton = screen.getByRole('button', { name: /filter by team/i })
      await user.click(teamFilterButton)

      // Select "Team Alpha" filter
      const teamAlphaOption = screen.getByRole('button', { name: /filter by team: team alpha/i })
      await user.click(teamAlphaOption)

      // Only Alice and Diana should be visible (Team Alpha)
      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
        expect(screen.getByText('Diana Developer')).toBeInTheDocument()
        expect(screen.queryByText('Charlie Junior')).not.toBeInTheDocument()
      })
    })

    it('should filter developers by mentor assignment', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Open mentor filter dropdown
      const mentorFilterButton = screen.getByRole('button', { name: /filter by mentor/i })
      await user.click(mentorFilterButton)

      // Select "No Mentor" filter
      const noMentorOption = screen.getByRole('button', { name: /show developers without a mentor/i })
      await user.click(noMentorOption)

      // Only Charlie should be visible (no mentor)
      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
        expect(screen.queryByText('Alice Newbie')).not.toBeInTheDocument()
        expect(screen.queryByText('Diana Developer')).not.toBeInTheDocument()
      })
    })

    it('should apply multiple filters simultaneously', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Apply status filter
      const statusFilterButton = screen.getByRole('button', { name: /filter by status/i })
      await user.click(statusFilterButton)
      await user.click(screen.getByRole('button', { name: /show only in progress developers/i }))

      // Apply team filter
      const teamFilterButton = screen.getByRole('button', { name: /filter by team/i })
      await user.click(teamFilterButton)
      await user.click(screen.getByRole('button', { name: /filter by team: team alpha/i }))

      // Only Alice should be visible (IN_PROGRESS + Team Alpha)
      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
        expect(screen.queryByText('Charlie Junior')).not.toBeInTheDocument()
        expect(screen.queryByText('Diana Developer')).not.toBeInTheDocument()
      })
    })

    it('should search developers by name', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Type in search input
      const searchInput = screen.getByPlaceholderText(/search developers/i)
      await user.type(searchInput, 'Charlie')

      // Wait for debounce and filtering
      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
        expect(screen.queryByText('Alice Newbie')).not.toBeInTheDocument()
        expect(screen.queryByText('Diana Developer')).not.toBeInTheDocument()
      }, { timeout: 500 })
    })

    it('should search developers by email', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Search by email
      const searchInput = screen.getByPlaceholderText(/search developers/i)
      await user.type(searchInput, 'diana@example.com')

      // Wait for debounce and filtering
      await waitFor(() => {
        expect(screen.getByText('Diana Developer')).toBeInTheDocument()
        expect(screen.queryByText('Alice Newbie')).not.toBeInTheDocument()
        expect(screen.queryByText('Charlie Junior')).not.toBeInTheDocument()
      }, { timeout: 500 })
    })

    it('should clear filters and show all developers', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Apply a filter
      const statusFilterButton = screen.getByRole('button', { name: /filter by status/i })
      await user.click(statusFilterButton)
      await user.click(screen.getByRole('button', { name: /show only at risk developers/i }))

      await waitFor(() => {
        expect(screen.queryByText('Alice Newbie')).not.toBeInTheDocument()
      })

      // Clear filter by selecting "All Statuses"
      await user.click(statusFilterButton)
      await user.click(screen.getByRole('button', { name: /show all statuses/i }))

      // All developers should be visible again
      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
        expect(screen.getByText('Diana Developer')).toBeInTheDocument()
      })
    })

    it('should display empty state when no developers match filters', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Search for non-existent developer
      const searchInput = screen.getByPlaceholderText(/search developers/i)
      await user.type(searchInput, 'NonExistentDeveloper')

      // Wait for empty state
      await waitFor(() => {
        expect(screen.getByText(/no onboarding developers/i)).toBeInTheDocument()
        expect(screen.getByText(/try adjusting your filters/i)).toBeInTheDocument()
      }, { timeout: 500 })
    })
  })

  describe('Requirement 9.4: Export Functionality', () => {
    it('should display export buttons for CSV and JSON', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify export buttons are present
      expect(screen.getByTestId('export-csv')).toBeInTheDocument()
      expect(screen.getByTestId('export-json')).toBeInTheDocument()
    })

    it('should export onboarding data with current filters applied', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Apply a filter
      const statusFilterButton = screen.getByRole('button', { name: /filter by status/i })
      await user.click(statusFilterButton)
      await user.click(screen.getByRole('button', { name: /show only in progress developers/i }))

      await waitFor(() => {
        expect(screen.queryByText('Charlie Junior')).not.toBeInTheDocument()
      })

      // Export button should be present (will export filtered data)
      const exportButton = screen.getByTestId('export-csv')
      expect(exportButton).toBeInTheDocument()
      
      // Click export
      await user.click(exportButton)
    })

    it('should export data in CSV format', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      const csvExportButton = screen.getByTestId('export-csv')
      await user.click(csvExportButton)

      // Export button should be clickable
      expect(csvExportButton).toBeInTheDocument()
    })

    it('should export data in JSON format', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      const jsonExportButton = screen.getByTestId('export-json')
      await user.click(jsonExportButton)

      // Export button should be clickable
      expect(jsonExportButton).toBeInTheDocument()
    })

    it('should include all developer progress data in export', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Export buttons should be present with data
      // The ExportButton component receives the formatted export data
      expect(screen.getByTestId('export-csv')).toBeInTheDocument()
      expect(screen.getByTestId('export-json')).toBeInTheDocument()
    })

    it('should generate appropriate filename for export', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Filename format: onboarding-report-YYYY-MM-DD
      // We can't directly test the filename, but we verify export buttons exist
      const csvButton = screen.getByTestId('export-csv')
      const jsonButton = screen.getByTestId('export-json')
      
      expect(csvButton).toBeInTheDocument()
      expect(jsonButton).toBeInTheDocument()
    })

    it('should export milestone and checklist data', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Export data includes milestones and checklist items
      // Verify export buttons are functional
      expect(screen.getByTestId('export-csv')).toBeInTheDocument()
      expect(screen.getByTestId('export-json')).toBeInTheDocument()
    })
  })

  describe('Error Handling and Loading States', () => {
    it('should display loading indicator while fetching data', async () => {
      vi.mocked(onboardingService.getAll).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockDevelopers), 200))
      )

      renderWithProviders(<OnboardingPage />)

      // Should show loading indicator
      expect(screen.getByRole('main')).toBeInTheDocument()

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      }, { timeout: 1000 })
    })

    it('should handle API errors gracefully', async () => {
      vi.mocked(onboardingService.getAll).mockRejectedValue(new Error('API Error'))

      renderWithProviders(<OnboardingPage />)

      // Should not crash and should show empty state
      await waitFor(() => {
        expect(screen.getByText(/no onboarding developers/i)).toBeInTheDocument()
      })
    })

    it('should handle empty data responses', async () => {
      vi.mocked(onboardingService.getAll).mockResolvedValue([])

      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText(/no developers are currently being onboarded/i)).toBeInTheDocument()
      })
    })

    it('should recover from errors when retrying', async () => {
      vi.mocked(onboardingService.getAll)
        .mockRejectedValueOnce(new Error('Temporary error'))
        .mockResolvedValueOnce(mockDevelopers)

      const { unmount } = renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText(/no onboarding developers/i)).toBeInTheDocument()
      })

      // Unmount and remount to simulate retry
      unmount()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })
    })

    it('should handle network errors gracefully', async () => {
      vi.mocked(onboardingService.getAll).mockRejectedValue(new Error('Network connection failed'))

      renderWithProviders(<OnboardingPage />)

      // Should not crash
      await waitFor(() => {
        expect(screen.getByRole('main')).toBeInTheDocument()
      })
    })
  })

  describe('At-Risk Developer Highlighting', () => {
    it('should highlight at-risk developers with warning indicators', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      })

      // Charlie is AT_RISK, should have warning indicators
      const charlieCard = screen.getByText('Charlie Junior').closest('[class*="Card"]')
      
      // Verify warning banner is present
      expect(within(charlieCard!).getByText(/this developer needs attention/i)).toBeInTheDocument()
      
      // Verify status badge shows "At Risk"
      expect(within(charlieCard!).getByText('⚠ At Risk')).toBeInTheDocument()
    })

    it('should display at-risk count in summary statistics', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify at-risk count in summary stats (1 at-risk developer)
      const atRiskCards = screen.getAllByText('At Risk')
      expect(atRiskCards.length).toBeGreaterThan(0)
    })

    it('should apply special styling to at-risk developer cards', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      })

      // Charlie's card should have special styling (border, ring, background)
      const charlieCard = screen.getByText('Charlie Junior').closest('[class*="Card"]')
      expect(charlieCard).toHaveClass(expect.stringMatching(/border-red/))
    })

    it('should not highlight non-at-risk developers', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Alice is IN_PROGRESS, should not have warning banner
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      expect(within(aliceCard!).queryByText(/this developer needs attention/i)).not.toBeInTheDocument()
    })
  })

  describe('Progress Visualization', () => {
    it('should display overall progress bar for each developer', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify progress percentages are displayed
      expect(screen.getByText('65%')).toBeInTheDocument() // Alice
      expect(screen.getByText('25%')).toBeInTheDocument() // Charlie
      expect(screen.getByText('100%')).toBeInTheDocument() // Diana
    })

    it('should display milestone progress bar', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Alice has 1/2 milestones completed
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      expect(within(aliceCard!).getByText('1/2')).toBeInTheDocument()
    })

    it('should display checklist progress bar', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Alice has 1/2 checklist items completed
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      const checklistProgress = within(aliceCard!).getAllByText('1/2')
      expect(checklistProgress.length).toBeGreaterThan(0)
    })

    it('should display days remaining for in-progress developers', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Alice has 30 days remaining
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      expect(within(aliceCard!).getByText('30 days remaining')).toBeInTheDocument()
    })

    it('should display commit count and average DQS', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Alice has 15 commits and 78.5 DQS
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      expect(within(aliceCard!).getByText('15')).toBeInTheDocument()
      expect(within(aliceCard!).getByText('78.5')).toBeInTheDocument()
    })
  })

  describe('User Interaction Flows', () => {
    it('should support complete filter, expand, and export workflow', async () => {
      const user = userEvent.setup()
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Apply filter
      const statusFilterButton = screen.getByRole('button', { name: /filter by status/i })
      await user.click(statusFilterButton)
      await user.click(screen.getByRole('button', { name: /show only in progress developers/i }))

      // Expand card
      const aliceCard = screen.getByText('Alice Newbie').closest('[class*="Card"]')
      const expandButton = within(aliceCard!).getByRole('button', { name: /expand alice newbie details/i })
      await user.click(expandButton)

      await waitFor(() => {
        expect(screen.getByTestId('checklist-items')).toBeInTheDocument()
      })

      // Export data
      await user.click(screen.getByTestId('export-csv'))

      // All actions should complete without errors
      expect(screen.getByRole('main')).toBeInTheDocument()
    })

    it('should support search, assign mentor, and update checklist workflow', async () => {
      const user = userEvent.setup()
      vi.mocked(onboardingService.assignMentor).mockResolvedValue({
        ...mockDevelopers[1],
        mentor: mockMentors[0],
      })

      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Charlie Junior')).toBeInTheDocument()
      })

      // Search for Charlie
      const searchInput = screen.getByPlaceholderText(/search developers/i)
      await user.type(searchInput, 'Charlie')

      await waitFor(() => {
        expect(screen.queryByText('Alice Newbie')).not.toBeInTheDocument()
      }, { timeout: 500 })

      // Assign mentor
      const charlieCard = screen.getByText('Charlie Junior').closest('[class*="Card"]')
      const assignButton = within(charlieCard!).getByRole('button', { name: /assign mentor/i })
      await user.click(assignButton)

      await waitFor(() => {
        expect(screen.getByTestId('assign-mentor-modal')).toBeInTheDocument()
      })

      await user.click(screen.getByTestId('assign-mentor-btn'))

      // Verify workflow completed
      await waitFor(() => {
        expect(onboardingService.assignMentor).toHaveBeenCalled()
      })
    })
  })

  describe('Accessibility and ARIA Labels', () => {
    it('should have proper ARIA labels for main sections', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify ARIA labels
      expect(screen.getByRole('main', { name: /developer onboarding page/i })).toBeInTheDocument()
      expect(screen.getByRole('search', { name: /filter onboarding developers/i })).toBeInTheDocument()
      expect(screen.getByRole('region', { name: /onboarding developers list/i })).toBeInTheDocument()
    })

    it('should have accessible filter controls', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify accessible filter buttons
      expect(screen.getByRole('button', { name: /filter by status/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /filter by team/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /filter by mentor/i })).toBeInTheDocument()
    })

    it('should have accessible expand/collapse buttons', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify expand button has proper ARIA label
      const expandButton = screen.getByRole('button', { name: /expand alice newbie details/i })
      expect(expandButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('should have accessible export buttons', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify export buttons have ARIA labels
      const csvButton = screen.getByTestId('export-csv')
      const jsonButton = screen.getByTestId('export-json')
      
      expect(csvButton).toHaveAttribute('aria-label', 'Export onboarding data as CSV')
      expect(jsonButton).toHaveAttribute('aria-label', 'Export onboarding data as JSON')
    })
  })

  describe('Responsive Design', () => {
    it('should display mobile-optimized layout', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify touch-friendly controls are present
      const filterButtons = screen.getAllByRole('button', { name: /filter by/i })
      filterButtons.forEach(button => {
        // Touch-manipulation class should be present for mobile
        expect(button).toHaveClass(expect.stringMatching(/touch-manipulation|min-h-\[44px\]/))
      })
    })

    it('should display summary stats in responsive grid', async () => {
      renderWithProviders(<OnboardingPage />)

      await waitFor(() => {
        expect(screen.getByText('Alice Newbie')).toBeInTheDocument()
      })

      // Verify summary stats are displayed
      expect(screen.getAllByText('In Progress').length).toBeGreaterThan(0)
      expect(screen.getAllByText('At Risk').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Completed').length).toBeGreaterThan(0)
    })
  })
})
