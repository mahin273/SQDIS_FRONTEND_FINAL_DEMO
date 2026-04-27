import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { usePrefetch } from './usePrefetch'
import { developersService } from '@/services/developers.service'
import { releasesService } from '@/services/releases.service'

// Mock services
vi.mock('@/services/developers.service')
vi.mock('@/services/releases.service')

// Test component that uses prefetch
function TestComponent() {
  const { prefetchDeveloperProfile, prefetchReleaseDetail } = usePrefetch()

  return (
    <div>
      <button
        onMouseEnter={() => prefetchDeveloperProfile('dev-1')}
        data-testid="developer-link"
      >
        Developer Profile
      </button>
      <button
        onMouseEnter={() => prefetchReleaseDetail('rel-1')}
        data-testid="release-link"
      >
        Release Detail
      </button>
    </div>
  )
}

describe('usePrefetch Integration Tests', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: 1000 * 60 * 5,
        },
      },
    })
    vi.clearAllMocks()
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  )

  it('should prefetch developer data on hover', async () => {
    const user = userEvent.setup()
    const mockDeveloper = { id: 'dev-1', name: 'John Doe', dqs: 85 }
    const mockHistory = [{ date: '2024-01-01', value: 85 }]
    const mockCommits = [{ id: 'commit-1', message: 'Test commit' }]

    vi.mocked(developersService.getById).mockResolvedValue(mockDeveloper)
    vi.mocked(developersService.getDqsHistory).mockResolvedValue(mockHistory)
    vi.mocked(developersService.getRecentCommits).mockResolvedValue(mockCommits)

    render(<TestComponent />, { wrapper })

    const developerLink = screen.getByTestId('developer-link')
    
    // Hover over the link
    await user.hover(developerLink)

    // Wait for prefetch to complete
    await waitFor(() => {
      expect(developersService.getById).toHaveBeenCalledWith('dev-1')
      expect(developersService.getDqsHistory).toHaveBeenCalledWith('dev-1')
      expect(developersService.getRecentCommits).toHaveBeenCalledWith('dev-1', 10)
    })

    // Verify data is cached
    const cachedDeveloper = queryClient.getQueryData(['developers', 'detail', 'dev-1'])
    expect(cachedDeveloper).toEqual(mockDeveloper)
  })

  it('should prefetch release data on hover', async () => {
    const user = userEvent.setup()
    const mockRelease = { id: 'rel-1', name: 'v1.0.0', status: 'IN_PROGRESS' }
    const mockReadiness = { score: 75 }

    vi.mocked(releasesService.getById).mockResolvedValue(mockRelease)
    vi.mocked(releasesService.getReadiness).mockResolvedValue(mockReadiness)

    render(<TestComponent />, { wrapper })

    const releaseLink = screen.getByTestId('release-link')
    
    // Hover over the link
    await user.hover(releaseLink)

    // Wait for prefetch to complete
    await waitFor(() => {
      expect(releasesService.getById).toHaveBeenCalledWith('rel-1')
      expect(releasesService.getReadiness).toHaveBeenCalledWith('rel-1')
    })

    // Verify data is cached
    const cachedRelease = queryClient.getQueryData(['releases', 'detail', 'rel-1'])
    expect(cachedRelease).toEqual(mockRelease)
  })

  it('should not make duplicate requests for already cached data', async () => {
    const user = userEvent.setup()
    const mockDeveloper = { id: 'dev-1', name: 'John Doe', dqs: 85 }

    vi.mocked(developersService.getById).mockResolvedValue(mockDeveloper)
    vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
    vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

    render(<TestComponent />, { wrapper })

    const developerLink = screen.getByTestId('developer-link')
    
    // First hover
    await user.hover(developerLink)
    await waitFor(() => {
      expect(developersService.getById).toHaveBeenCalledTimes(1)
    })

    // Move away and hover again
    await user.unhover(developerLink)
    await user.hover(developerLink)

    // Should not make additional requests since data is cached
    await waitFor(() => {
      expect(developersService.getById).toHaveBeenCalledTimes(1)
    })
  })

  it('should handle prefetch errors without breaking the UI', async () => {
    const user = userEvent.setup()
    
    vi.mocked(developersService.getById).mockRejectedValue(new Error('API Error'))
    vi.mocked(developersService.getDqsHistory).mockRejectedValue(new Error('API Error'))
    vi.mocked(developersService.getRecentCommits).mockRejectedValue(new Error('API Error'))

    render(<TestComponent />, { wrapper })

    const developerLink = screen.getByTestId('developer-link')
    
    // Hover should not throw error
    await user.hover(developerLink)

    // Component should still be rendered
    expect(developerLink).toBeInTheDocument()
  })

  it('should prefetch data in the background without blocking UI', async () => {
    const user = userEvent.setup()
    
    // Simulate slow API response
    vi.mocked(developersService.getById).mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ id: 'dev-1', name: 'John Doe' }), 1000))
    )
    vi.mocked(developersService.getDqsHistory).mockResolvedValue([])
    vi.mocked(developersService.getRecentCommits).mockResolvedValue([])

    render(<TestComponent />, { wrapper })

    const developerLink = screen.getByTestId('developer-link')
    
    // Hover should return immediately without waiting for API
    const startTime = Date.now()
    await user.hover(developerLink)
    const endTime = Date.now()

    // Hover should complete quickly (< 100ms)
    expect(endTime - startTime).toBeLessThan(100)

    // Component should still be interactive
    expect(developerLink).toBeInTheDocument()
  })
})
