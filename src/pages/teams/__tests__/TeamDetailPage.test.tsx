import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TeamDetailPage } from '../TeamDetailPage'

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
    circle: (props: any) => <circle {...props} />,
  },
  AnimatePresence: ({ children }: any) => children,
}))

// Mock recharts to avoid rendering issues
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
  AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  Area: () => null,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
})

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{ui}</BrowserRouter>
    </QueryClientProvider>
  )
}

describe('TeamDetailPage', () => {
  it('renders team header with name and description', () => {
    renderWithProviders(<TeamDetailPage />)
    
    expect(screen.getByText('Platform Team')).toBeInTheDocument()
    expect(screen.getByText(/Core platform development/i)).toBeInTheDocument()
  })

  it('renders back to teams link', () => {
    renderWithProviders(<TeamDetailPage />)
    
    expect(screen.getByText('Back to Teams')).toBeInTheDocument()
  })

  it('renders stat cards with metrics', () => {
    renderWithProviders(<TeamDetailPage />)
    
    expect(screen.getByText('Total Commits')).toBeInTheDocument()
    expect(screen.getByText('Bugs Fixed')).toBeInTheDocument()
    expect(screen.getByText('Coverage')).toBeInTheDocument()
    expect(screen.getByText('DQS Trend')).toBeInTheDocument()
  })

  it('renders team members section', () => {
    renderWithProviders(<TeamDetailPage />)
    
    expect(screen.getByText('Team Members')).toBeInTheDocument()
    // Alice Johnson appears multiple times (as lead and in members list)
    const aliceElements = screen.getAllByText('Alice Johnson')
    expect(aliceElements.length).toBeGreaterThan(0)
    expect(screen.getByText('Bob Smith')).toBeInTheDocument()
  })

  it('renders team lead badge', () => {
    renderWithProviders(<TeamDetailPage />)
    
    // Alice Johnson is the lead
    const leadBadges = screen.getAllByText('Lead')
    expect(leadBadges.length).toBeGreaterThan(0)
  })

  it('renders assigned projects section', () => {
    renderWithProviders(<TeamDetailPage />)
    
    expect(screen.getByText('Assigned Projects')).toBeInTheDocument()
    expect(screen.getByText('SQDIS Platform')).toBeInTheDocument()
    expect(screen.getByText('API Gateway')).toBeInTheDocument()
  })

  it('renders DQS history chart section', () => {
    renderWithProviders(<TeamDetailPage />)
    
    expect(screen.getByText('Team DQS History')).toBeInTheDocument()
  })

  it('opens add member modal when clicking add button', () => {
    renderWithProviders(<TeamDetailPage />)
    
    const addMemberButton = screen.getByRole('button', { name: /add member/i })
    fireEvent.click(addMemberButton)
    
    expect(screen.getByText('Add Team Member')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search users...')).toBeInTheDocument()
  })

  it('opens assign lead modal when clicking assign lead button', () => {
    renderWithProviders(<TeamDetailPage />)
    
    const assignLeadButton = screen.getByRole('button', { name: /assign lead/i })
    fireEvent.click(assignLeadButton)
    
    expect(screen.getByText('Assign Team Lead')).toBeInTheDocument()
  })
})
