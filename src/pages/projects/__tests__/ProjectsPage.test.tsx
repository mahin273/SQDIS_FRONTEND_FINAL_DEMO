import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProjectsPage } from '../ProjectsPage'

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

describe('ProjectsPage', () => {
  it('renders page header', () => {
    renderWithProviders(<ProjectsPage />)
    
    expect(screen.getByText('Projects')).toBeInTheDocument()
    expect(screen.getByText(/manage and monitor/i)).toBeInTheDocument()
  })

  it('renders create project button', () => {
    renderWithProviders(<ProjectsPage />)
    
    expect(screen.getByRole('button', { name: /create project/i })).toBeInTheDocument()
  })

  it('renders project cards', () => {
    renderWithProviders(<ProjectsPage />)
    
    expect(screen.getByText('SQDIS Platform')).toBeInTheDocument()
    expect(screen.getByText('Mobile App')).toBeInTheDocument()
    expect(screen.getByText('API Gateway')).toBeInTheDocument()
  })

  it('renders search input', () => {
    renderWithProviders(<ProjectsPage />)
    
    expect(screen.getByPlaceholderText('Search projects...')).toBeInTheDocument()
  })

  it('filters projects by search query', () => {
    renderWithProviders(<ProjectsPage />)
    
    const searchInput = screen.getByPlaceholderText('Search projects...')
    fireEvent.change(searchInput, { target: { value: 'Mobile' } })
    
    expect(screen.getByText('Mobile App')).toBeInTheDocument()
    expect(screen.queryByText('API Gateway')).not.toBeInTheDocument()
  })

  it('opens create project modal when clicking create button', () => {
    renderWithProviders(<ProjectsPage />)
    
    const createButton = screen.getByRole('button', { name: /create project/i })
    fireEvent.click(createButton)
    
    expect(screen.getByText('Create New Project')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter project name')).toBeInTheDocument()
  })

  it('displays SQS scores on project cards', () => {
    renderWithProviders(<ProjectsPage />)
    
    // Check that SQS label exists
    const sqsLabels = screen.getAllByText('SQS')
    expect(sqsLabels.length).toBeGreaterThan(0)
  })
})
