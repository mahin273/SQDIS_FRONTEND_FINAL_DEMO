import type { LucideProps } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: React.ComponentType<LucideProps>
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  size = 'md',
}: EmptyStateProps) {
  const sizeClasses = {
    sm: {
      container: 'py-6',
      icon: 'h-8 w-8',
      iconWrapper: 'h-12 w-12',
      title: 'text-sm',
      description: 'text-xs',
    },
    md: {
      container: 'py-8',
      icon: 'h-10 w-10',
      iconWrapper: 'h-16 w-16',
      title: 'text-base',
      description: 'text-sm',
    },
    lg: {
      container: 'py-12',
      icon: 'h-12 w-12',
      iconWrapper: 'h-20 w-20',
      title: 'text-lg',
      description: 'text-base',
    },
  }

  const sizes = sizeClasses[size]

  return (
    <div className={cn('flex flex-col items-center justify-center text-center', sizes.container, className)}>
      {Icon && (
        <div
          className={cn(
            'flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800',
            sizes.iconWrapper
          )}
        >
          <Icon className={cn('text-slate-400 dark:text-slate-500', sizes.icon)} />
        </div>
      )}
      <h3 className={cn('mt-4 font-semibold text-slate-900 dark:text-slate-100', sizes.title)}>
        {title}
      </h3>
      {description && (
        <p className={cn('mt-2 max-w-sm text-slate-600 dark:text-slate-400', sizes.description)}>
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
