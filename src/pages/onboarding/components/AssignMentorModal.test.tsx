import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { AssignMentorModal } from './AssignMentorModal'
import { api } from '@/services/api'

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

describe('AssignMentorModal', () => {
  const mockOnClose = vi.fn()
  const mockOnAssign = vi.fn()

  const mockMentors = [
    {
      mentorId: 'mentor-1',
      mentorName: 'Alice Johnson',
      currentMenteeCount: 1,
      maxCapacity: 3,
      availableCapacity: 2,
      isAvailable: true,
      activeMentees: [
        {
          userId: 'user-1',
          userName: 'Bob Smith',
          onboardingStartDate: new Date('2024-01-15'),
        },
      ],
    },
    {
      mentorId: 'mentor-2',
      mentorName: 'Charlie Brown',
      currentMenteeCount: 2,
      maxCapacity: 3,
      availableCapacity: 1,
      isAvailable: true,
      activeMentees: [
        {
          userId: 'user-2',
          userName: 'David Lee',
          onboardingStartDate: new Date('2024-01-10'),
        },
        {
          userId: 'user-3',
          userName: 'Emma Wilson',
          onboardingStartDate: new Date('2024-01-20'),
        },
      ],
    },
    {
      mentorId: 'mentor-3',
      mentorName: 'Frank Miller',
      currentMenteeCount: 3,
      maxCapacity: 3,
      availableCapacity: 0,
      isAvailable: false,
      activeMentees: [
        {
          userId: 'user-4',
          userName: 'Grace Taylor',
          onboardingStartDate: new Date('2024-01-05'),
        },
        {
          userId: 'user-5',
          userName: 'Henry Davis',
          onboardingStartDate: new Date('2024-01-12'),
        },
        {
          userId: 'user-6',
          userName: 'Ivy Martinez',
          onboardingStartDate: new Date('2024-01-18'),
        },
      ],
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should display loading state initially', async () => {
    vi.mocked(api.get).mockImplementation(() => new Promise(() => {}))

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    expect(screen.getByRole('heading', { name: /assign mentor/i })).toBeInTheDocument()
    expect(screen.getByText(/select a mentor for john doe/i)).toBeInTheDocument()
    
    // Should show loading spinner
    const loader = document.querySelector('.animate-spin')
    expect(loader).toBeInTheDocument()
  })

  it('should display list of available mentors', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
      expect(screen.getByText('Charlie Brown')).toBeInTheDocument()
      expect(screen.getByText('Frank Miller')).toBeInTheDocument()
    })
  })

  it('should display mentor workload and availability', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      // Check workload display
      expect(screen.getByText('1/3 mentees')).toBeInTheDocument()
      expect(screen.getByText('2/3 mentees')).toBeInTheDocument()
      expect(screen.getByText('3/3 mentees')).toBeInTheDocument()

      // Check availability indicators
      const availableIndicators = screen.getAllByText('Available')
      expect(availableIndicators).toHaveLength(2) // Alice and Charlie

      expect(screen.getByText('At capacity')).toBeInTheDocument() // Frank
    })
  })

  it('should display active mentees for each mentor', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      // Check Alice's mentee
      expect(screen.getByText('Bob Smith')).toBeInTheDocument()

      // Check Charlie's mentees
      expect(screen.getByText('David Lee')).toBeInTheDocument()
      expect(screen.getByText('Emma Wilson')).toBeInTheDocument()

      // Check Frank's mentees
      expect(screen.getByText('Grace Taylor')).toBeInTheDocument()
      expect(screen.getByText('Henry Davis')).toBeInTheDocument()
      expect(screen.getByText('Ivy Martinez')).toBeInTheDocument()
    })
  })

  it('should allow selecting an available mentor', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })

    // Click on Alice Johnson
    const aliceButton = screen.getByText('Alice Johnson').closest('button')
    expect(aliceButton).not.toBeNull()
    fireEvent.click(aliceButton!)

    // Assign button should be enabled
    const assignButton = screen.getByRole('button', { name: /assign mentor/i })
    expect(assignButton).not.toBeDisabled()
  })

  it('should disable unavailable mentors', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Frank Miller')).toBeInTheDocument()
    })

    // Frank Miller's button should be disabled
    const frankButton = screen.getByText('Frank Miller').closest('button')
    expect(frankButton).toBeDisabled()
  })

  it('should call onAssign when assign button is clicked', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })
    mockOnAssign.mockResolvedValue(undefined)

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })

    // Select Alice Johnson
    const aliceButton = screen.getByText('Alice Johnson').closest('button')
    fireEvent.click(aliceButton!)

    // Click assign button
    const assignButton = screen.getByRole('button', { name: /assign mentor/i })
    fireEvent.click(assignButton)

    await waitFor(() => {
      expect(mockOnAssign).toHaveBeenCalledWith('mentor-1')
    })
  })

  it('should display success message after successful assignment', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })
    mockOnAssign.mockResolvedValue(undefined)

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })

    // Select and assign
    const aliceButton = screen.getByText('Alice Johnson').closest('button')
    fireEvent.click(aliceButton!)
    const assignButton = screen.getByRole('button', { name: /assign mentor/i })
    fireEvent.click(assignButton)

    await waitFor(() => {
      expect(screen.getByText(/mentor assigned successfully/i)).toBeInTheDocument()
    })
  })

  it('should display error message on assignment failure', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })
    mockOnAssign.mockRejectedValue(new Error('Assignment failed'))

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })

    // Select and assign
    const aliceButton = screen.getByText('Alice Johnson').closest('button')
    fireEvent.click(aliceButton!)
    const assignButton = screen.getByRole('button', { name: /assign mentor/i })
    fireEvent.click(assignButton)

    await waitFor(() => {
      expect(screen.getByText(/failed to assign mentor/i)).toBeInTheDocument()
    })
  })

  it('should display error state when API fails', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('API Error'))

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/failed to load available mentors/i)).toBeInTheDocument()
    })

    // Should show retry button
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
  })

  it('should retry fetching mentors when retry button is clicked', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/failed to load available mentors/i)).toBeInTheDocument()
    })

    // Mock successful response for retry
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    // Click retry
    const retryButton = screen.getByRole('button', { name: /retry/i })
    fireEvent.click(retryButton)

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })
  })

  it('should display empty state when no mentors are available', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] })

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/no mentors available/i)).toBeInTheDocument()
      expect(screen.getByText(/all mentors are currently at full capacity/i)).toBeInTheDocument()
    })
  })

  it('should close modal when cancel button is clicked', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })

    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    fireEvent.click(cancelButton)

    expect(mockOnClose).toHaveBeenCalled()
  })

  it('should reset state when modal is reopened', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockMentors })

    const { rerender } = render(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })

    // Select a mentor
    const aliceButton = screen.getByText('Alice Johnson').closest('button')
    fireEvent.click(aliceButton!)

    // Close modal
    rerender(
      <AssignMentorModal
        isOpen={false}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    // Reopen modal
    rerender(
      <AssignMentorModal
        isOpen={true}
        onClose={mockOnClose}
        developerId="dev-1"
        developerName="John Doe"
        onAssign={mockOnAssign}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
    })

    // Assign button should be disabled (no selection)
    const assignButton = screen.getByRole('button', { name: /assign mentor/i })
    expect(assignButton).toBeDisabled()
  })
})
