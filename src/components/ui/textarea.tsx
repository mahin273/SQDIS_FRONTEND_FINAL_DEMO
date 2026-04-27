import * as React from 'react'
import { cn } from '@/lib/utils'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string
  success?: boolean
  successMessage?: string
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, success, successMessage, id, ...props }, ref) => {
    // Generate unique IDs for accessibility
    const textareaId = id || React.useId()
    const errorId = `${textareaId}-error`
    const successId = `${textareaId}-success`
    
    return (
      <div className="relative">
        <textarea
          id={textareaId}
          className={cn(
            'flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-destructive focus-visible:ring-destructive',
            success && !error && 'border-green-500 focus-visible:ring-green-500',
            className
          )}
          ref={ref}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={
            error ? errorId : success && successMessage ? successId : undefined
          }
          {...props}
        />
        {error && (
          <p id={errorId} className="mt-1 text-xs text-destructive" role="alert">
            {error}
          </p>
        )}
        {success && successMessage && !error && (
          <p id={successId} className="mt-1 text-xs text-green-600 dark:text-green-400" role="status">
            {successMessage}
          </p>
        )}
      </div>
    )
  }
)
Textarea.displayName = 'Textarea'

export { Textarea }
