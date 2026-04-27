import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './button'
import { cn } from '@/lib/utils'

interface SectionErrorProps {
  title?: string
  message?: string
  onRetry?: () => void
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function SectionError({
  title = 'Failed to load',
  message = 'An error occurred while loading this section',
  onRetry,
  className,
  size = 'md',
}: SectionErrorProps) {
  const sizeClasses = {
    sm: {
      container: 'py-4',
      icon: 'h-6 w-6',
      iconWrapper: 'h-10 w-10',
      title: 'text-sm',
      message: 'text-xs',
      button: 'text-xs',
    },
    md: {
      container: 'py-8',
      icon: 'h-8 w-8',
      iconWrapper: 'h-12 w-12',
      title: 'text-base',
      message: 'text-sm',
      button: 'text-sm',
    },
    lg: {
      container: 'py-12',
      icon: 'h-10 w-10',
      iconWrapper: 'h-16 w-16',
      title: 'text-lg',
      message: 'text-base',
      button: 'text-base',
    },
  }

  const sizes = sizeClasses[size]

  return (
    <div className={cn('flex flex-col items-center justify-center', sizes.container, className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30',
          sizes.iconWrapper
        )}
      >
        <AlertCircle className={cn('text-red-600 dark:text-red-400', sizes.icon)} />
      </div>
      <h3 className={cn('mt-3 font-semibold text-slate-900 dark:text-slate-100', sizes.title)}>
        {title}
      </h3>
      <p className={cn('mt-1 text-center text-slate-600 dark:text-slate-400', sizes.message)}>
        {message}
      </p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm" className={cn('mt-4', sizes.button)}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      )}
    </div>
  )
}
