import * as React from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from './button'

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  maxRetries?: number
  onRetry?: (retryCount: number) => void
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  retryCount: number
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null, retryCount: 0 }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log to console for development
    console.error('Error caught by boundary:', error, errorInfo)
    
    // Log to monitoring service for production
    // This provides an integration point for error tracking services like Sentry, LogRocket, etc.
    this.logErrorToMonitoringService(error, errorInfo)
  }

  private logErrorToMonitoringService(error: Error, errorInfo: React.ErrorInfo) {
    // Integration point for error tracking services
    // In production, this would send errors to services like Sentry, LogRocket, DataDog, etc.
    
    const errorData = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    }

    // Log to console in development (monitoring service integration point)
    if (process.env.NODE_ENV === 'development') {
      console.log('[Error Tracking Integration Point]', errorData)
    }

    // In production, integrate with your monitoring service:
    // Example for Sentry:
    // if (window.Sentry) {
    //   window.Sentry.captureException(error, {
    //     contexts: {
    //       react: {
    //         componentStack: errorInfo.componentStack,
    //       },
    //     },
    //   })
    // }

    // Example for LogRocket:
    // if (window.LogRocket) {
    //   window.LogRocket.captureException(error, {
    //     extra: errorData,
    //   })
    // }

    // Example for custom API endpoint:
    // fetch('/api/errors', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(errorData),
    // }).catch(console.error)
  }

  handleRetry = () => {
    const { maxRetries = 3, onRetry } = this.props
    const { retryCount } = this.state

    // Check if we've reached max retries
    if (retryCount >= maxRetries) {
      console.warn(`Max retry attempts (${maxRetries}) reached`)
      return
    }

    const newRetryCount = retryCount + 1

    // Call onRetry callback if provided
    if (onRetry) {
      onRetry(newRetryCount)
    }

    // Reset error state and increment retry count
    this.setState({ hasError: false, error: null, retryCount: newRetryCount })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      const { maxRetries = 3 } = this.props
      const { retryCount } = this.state
      const canRetry = retryCount < maxRetries

      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center p-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
            Something went wrong
          </h2>
          <p className="mt-2 text-center text-slate-600 dark:text-slate-400">
            An unexpected error occurred. Please try again.
          </p>
          {this.state.error && (
            <pre className="mt-4 max-w-md overflow-auto rounded-lg bg-slate-100 p-4 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {this.state.error.message}
            </pre>
          )}
          {canRetry ? (
            <div className="mt-6 flex flex-col items-center gap-2">
              <Button onClick={this.handleRetry}>
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Retry attempt {retryCount} of {maxRetries}
              </p>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center gap-2">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                Max retry attempts reached
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Please refresh the page or contact support
              </p>
            </div>
          )}
        </div>
      )
    }

    return this.props.children
  }
}
