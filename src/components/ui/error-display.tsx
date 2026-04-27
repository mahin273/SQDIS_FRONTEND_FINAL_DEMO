import * as React from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from './button'

interface ErrorDisplayProps {
  error: Error | string
  onRetry?: () => void
  retryCount?: number
  maxRetries?: number
  title?: string
  description?: string
  showErrorDetails?: boolean
}

/**
 * Reusable error display component with retry functionality
 * Implements Requirements 7.2, 7.3
 */
export function ErrorDisplay({
  error,
  onRetry,
  retryCount = 0,
  maxRetries = 3,
  title = 'Something went wrong',
  description = 'An error occurred while loading data. Please try again.',
  showErrorDetails = true,
}: ErrorDisplayProps) {
  const errorMessage = typeof error === 'string' ? error : error.message
  const canRetry = retryCount < maxRetries && onRetry

  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
        <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>
      <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-400">
        {description}
      </p>
      {showErrorDetails && errorMessage && (
        <pre className="mt-4 max-w-md overflow-auto rounded-lg bg-slate-100 p-3 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {errorMessage}
        </pre>
      )}
      {canRetry ? (
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button onClick={onRetry} size="sm">
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          {retryCount > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Retry attempt {retryCount} of {maxRetries}
            </p>
          )}
        </div>
      ) : onRetry && retryCount >= maxRetries ? (
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">
            Max retry attempts reached
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Please refresh the page or contact support
          </p>
        </div>
      ) : null}
    </div>
  )
}

/**
 * Inline error display for smaller error messages
 */
export function InlineErrorDisplay({
  error,
  onRetry,
  retryCount = 0,
  maxRetries = 3,
}: Pick<ErrorDisplayProps, 'error' | 'onRetry' | 'retryCount' | 'maxRetries'>) {
  const errorMessage = typeof error === 'string' ? error : error.message
  const canRetry = retryCount < maxRetries && onRetry

  return (
    <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
      <AlertTriangle className="h-5 w-5 flex-shrink-0 text-red-600 dark:text-red-400" />
      <div className="flex-1">
        <p className="text-sm text-red-800 dark:text-red-200">{errorMessage}</p>
        {retryCount > 0 && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
            Retry attempt {retryCount} of {maxRetries}
          </p>
        )}
      </div>
      {canRetry && (
        <Button onClick={onRetry} size="sm" variant="outline">
          <RefreshCw className="h-3 w-3" />
          Retry
        </Button>
      )}
    </div>
  )
}
