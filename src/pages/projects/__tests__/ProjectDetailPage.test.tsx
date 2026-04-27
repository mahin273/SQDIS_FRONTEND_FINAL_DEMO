import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProjectDetailPage } from '../ProjectDetailPage'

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

describe('ProjectDetailPage', () => {
  it('renders project header with name and description', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    expect(screen.getByText('SQDIS Platform')).toBeInTheDocument()
    expect(screen.getByText(/Main platform application/i)).toBeInTheDocument()
  })

  it('renders back to projects link', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    expect(screen.getByText('Back to Projects')).toBeInTheDocument()
  })

  it('renders stat cards with metrics', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    expect(screen.getByText('Total Commits')).toBeInTheDocument()
    expect(screen.getByText('Bugs Fixed')).toBeInTheDocument()
    // Coverage appears multiple times (stat card + repositories)
    const coverageLabels = screen.getAllByText('Coverage')
    expect(coverageLabels.length).toBeGreaterThan(0)
    expect(screen.getByText('SQS Trend')).toBeInTheDocument()
  })

  it('renders risky modules section', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    expect(screen.getByText('Risky Modules')).toBeInTheDocument()
    expect(screen.getByText('src/services/payment.ts')).toBeInTheDocument()
    expect(screen.getByText('HIGH')).toBeInTheDocument()
  })

  it('renders repositories section', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    expect(screen.getByText('Repositories')).toBeInTheDocument()
    expect(screen.getByText('sqdis-backend')).toBeInTheDocument()
    expect(screen.getByText('sqdis-frontend')).toBeInTheDocument()
  })

  it('renders assigned teams section', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    expect(screen.getByText('Assigned Teams')).toBeInTheDocument()
    expect(screen.getByText('Platform Team')).toBeInTheDocument()
    expect(screen.getByText('Frontend Team')).toBeInTheDocument()
  })

  it('renders SQS history chart section', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    expect(screen.getByText('SQS History')).toBeInTheDocument()
  })

  it('opens add repository modal when clicking add button', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    const addRepoButton = screen.getByRole('button', { name: /add repository/i })
    fireEvent.click(addRepoButton)
    
    expect(screen.getByPlaceholderText('Search repositories...')).toBeInTheDocument()
  })

  it('opens assign team modal when clicking assign button', () => {
    renderWithProviders(<ProjectDetailPage />)
    
    const assignTeamButton = screen.getByRole('button', { name: /assign team/i })
    fireEvent.click(assignTeamButton)
    
    expect(screen.getByPlaceholderText('Search teams...')).toBeInTheDocument()
  })
})
