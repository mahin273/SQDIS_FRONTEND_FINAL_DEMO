import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TeamsPage } from '../TeamsPage'

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
    circle: (props: any) => <circle {...props} />,
  },
  AnimatePresence: ({ children }: any) => children,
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

describe('TeamsPage', () => {
  it('renders page header', () => {
    renderWithProviders(<TeamsPage />)
    
    expect(screen.getByText('Teams')).toBeInTheDocument()
    expect(screen.getByText(/manage and monitor/i)).toBeInTheDocument()
  })

  it('renders create team button', () => {
    renderWithProviders(<TeamsPage />)
    
    expect(screen.getByRole('button', { name: /create team/i })).toBeInTheDocument()
  })

  it('renders team cards', () => {
    renderWithProviders(<TeamsPage />)
    
    expect(screen.getByText('Platform Team')).toBeInTheDocument()
    expect(screen.getByText('Frontend Team')).toBeInTheDocument()
  })

  it('renders search input', () => {
    renderWithProviders(<TeamsPage />)
    
    expect(screen.getByPlaceholderText('Search teams...')).toBeInTheDocument()
  })

  it('filters teams by search query', () => {
    renderWithProviders(<TeamsPage />)
    
    const searchInput = screen.getByPlaceholderText('Search teams...')
    fireEvent.change(searchInput, { target: { value: 'Platform' } })
    
    expect(screen.getByText('Platform Team')).toBeInTheDocument()
    expect(screen.queryByText('Frontend Team')).not.toBeInTheDocument()
  })

  it('opens create team modal when clicking create button', () => {
    renderWithProviders(<TeamsPage />)
    
    const createButton = screen.getByRole('button', { name: /create team/i })
    fireEvent.click(createButton)
    
    expect(screen.getByText('Create New Team')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter team name')).toBeInTheDocument()
  })

  it('displays DQS scores on team cards', () => {
    renderWithProviders(<TeamsPage />)
    
    // Check that Avg DQS label exists
    const dqsLabels = screen.getAllByText('Avg DQS')
    expect(dqsLabels.length).toBeGreaterThan(0)
  })
})
