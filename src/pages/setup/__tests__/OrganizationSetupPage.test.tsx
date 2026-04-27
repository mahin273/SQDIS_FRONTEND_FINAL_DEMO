import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { OrganizationSetupPage } from '../OrganizationSetupPage'

// Mock the stores
vi.mock('@/stores', () => ({
  useOrganizationStore: vi.fn(() => ({
    setOrganizations: vi.fn(),
    setCurrentOrganization: vi.fn(),
  })),
}))

// Mock the organization service
vi.mock('@/services', () => ({
  organizationService: {
    create: vi.fn().mockResolvedValue({ id: '1', name: 'Test Org', slug: 'test-org' }),
    acceptInvitation: vi.fn().mockResolvedValue({ id: '1', name: 'Test Org', slug: 'test-org' }),
    getMyOrganizations: vi.fn().mockResolvedValue([]),
  },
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

describe('OrganizationSetupPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders welcome message', () => {
    renderWithProviders(<OrganizationSetupPage />)
    
    expect(screen.getByText('Welcome to SQDIS')).toBeInTheDocument()
    expect(screen.getByText(/let's get you set up with an organization/i)).toBeInTheDocument()
  })

  it('renders choice cards', () => {
    renderWithProviders(<OrganizationSetupPage />)
    
    expect(screen.getByText('Create an organization')).toBeInTheDocument()
    expect(screen.getByText('Join an organization')).toBeInTheDocument()
  })

  it('shows create form when clicking create option', () => {
    renderWithProviders(<OrganizationSetupPage />)
    
    fireEvent.click(screen.getByText('Create an organization'))
    
    expect(screen.getByText('Create your organization')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Organization name')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /create/i })).toBeInTheDocument()
  })

  it('shows join form when clicking join option', () => {
    renderWithProviders(<OrganizationSetupPage />)
    
    fireEvent.click(screen.getByText('Join an organization'))
    
    expect(screen.getByText('Join an organization')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Invitation code')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /join/i })).toBeInTheDocument()
  })

  it('allows going back from create form', () => {
    renderWithProviders(<OrganizationSetupPage />)
    
    fireEvent.click(screen.getByText('Create an organization'))
    fireEvent.click(screen.getByRole('button', { name: /back/i }))
    
    expect(screen.getByText('Create an organization')).toBeInTheDocument()
    expect(screen.getByText('Join an organization')).toBeInTheDocument()
  })
})
