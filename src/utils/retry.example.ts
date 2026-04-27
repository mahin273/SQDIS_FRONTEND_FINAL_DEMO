/**
 * Example usage of retry utilities
 * This file demonstrates how to use the retry logic with exponential backoff
 */

import { retryWithBackoff, isRecoverableError } from './retry'
import { useRetry } from '@/hooks/useRetry'
import { ErrorDisplay, InlineErrorDisplay } from '@/components/ui/error-display'

// ============================================================================
// Example 1: Basic retry with exponential backoff
// ============================================================================

async function fetchDataWithRetry() {
  return retryWithBackoff(
    async () => {
      const response = await fetch('/api/data')
      if (!response.ok) {
        throw { statusCode: response.status, message: response.statusText }
      }
      return response.json()
    },
    {
      maxAttempts: 3,
      initialDelay: 1000,
      backoffMultiplier: 2,
      onRetry: (attempt, error) => {
        console.log(`Retry attempt ${attempt}:`, error.message)
      },
    }
  )
}

// ============================================================================
// Example 2: Using the useRetry hook in a component
// ============================================================================

function DataFetchingComponent() {
  const fetchData = async () => {
    const response = await fetch('/api/data')
    if (!response.ok) {
      throw { statusCode: response.status, message: response.statusText }
    }
    return response.json()
  }

  const { execute, retry, isRetrying, error, retryState } = useRetry(fetchData, {
    maxAttempts: 3,
    initialDelay: 1000,
    backoffMultiplier: 2,
  })

  // Execute on mount
  React.useEffect(() => {
    execute()
  }, [])

  if (isRetrying) {
    return <div>Loading...</div>
  }

  if (error) {
    return (
      <ErrorDisplay
        error={error}
        onRetry={retry}
        retryCount={retryState.attempt}
        maxRetries={retryState.maxAttempts}
      />
    )
  }

  return <div>Data loaded successfully</div>
}

// ============================================================================
// Example 3: Inline error display for smaller errors
// ============================================================================

function FormWithRetry() {
  const submitForm = async (data: any) => {
    const response = await fetch('/api/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw { statusCode: response.status, message: 'Failed to submit form' }
    }
    return response.json()
  }

  const { execute, retry, error, retryState } = useRetry(submitForm)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        execute()
      }}
    >
      {/* Form fields */}
      
      {error && (
        <InlineErrorDisplay
          error={error}
          onRetry={retry}
          retryCount={retryState.attempt}
          maxRetries={retryState.maxAttempts}
        />
      )}
      
      <button type="submit">Submit</button>
    </form>
  )
}

// ============================================================================
// Example 4: Custom error recovery logic
// ============================================================================

async function fetchWithCustomRecovery() {
  try {
    return await retryWithBackoff(
      async () => {
        const response = await fetch('/api/data')
        if (!response.ok) {
          throw { statusCode: response.status, message: response.statusText }
        }
        return response.json()
      },
      {
        maxAttempts: 3,
        initialDelay: 1000,
        backoffMultiplier: 2,
      }
    )
  } catch (error) {
    // Check if error is recoverable
    if (isRecoverableError(error)) {
      console.error('Recoverable error after max retries:', error)
      // Could show a "Try again later" message
    } else {
      console.error('Non-recoverable error:', error)
      // Could redirect to error page or show specific error message
    }
    throw error
  }
}

// ============================================================================
// Example 5: Using ErrorBoundary with retry limits
// ============================================================================

function AppWithErrorBoundary() {
  return (
    <ErrorBoundary
      maxRetries={3}
      onRetry={(retryCount) => {
        console.log(`Error boundary retry attempt ${retryCount}`)
      }}
    >
      <App />
    </ErrorBoundary>
  )
}

// ============================================================================
// Example 6: React Query integration with retry
// ============================================================================

function useDataWithRetry() {
  return useQuery({
    queryKey: ['data'],
    queryFn: () =>
      retryWithBackoff(
        async () => {
          const response = await fetch('/api/data')
          if (!response.ok) {
            throw { statusCode: response.status, message: response.statusText }
          }
          return response.json()
        },
        {
          maxAttempts: 3,
          initialDelay: 1000,
          backoffMultiplier: 2,
        }
      ),
    // React Query will also retry, but our retry logic provides exponential backoff
    retry: false, // Disable React Query retry since we handle it ourselves
  })
}

export {
  fetchDataWithRetry,
  DataFetchingComponent,
  FormWithRetry,
  fetchWithCustomRecovery,
  AppWithErrorBoundary,
  useDataWithRetry,
}
