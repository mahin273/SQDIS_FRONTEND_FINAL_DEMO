import * as React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  showLabel?: boolean
  variant?: 'default' | 'success' | 'warning' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  animated?: boolean
  usePattern?: boolean // New prop for WCAG 2.1 AA compliance
}

const variantClasses = {
  default: 'bg-gradient-to-r from-blue-500 to-blue-600',
  success: 'bg-gradient-to-r from-green-500 to-emerald-600',
  warning: 'bg-gradient-to-r from-amber-500 to-orange-600',
  danger: 'bg-gradient-to-r from-red-500 to-rose-600',
}

const sizeClasses = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
}

// SVG patterns for non-color indicators (WCAG 2.1 AA compliance)
const PatternDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }}>
    <defs>
      <pattern id="progress-pattern-default" patternUnits="userSpaceOnUse" width="8" height="8">
        <path d="M 0 8 L 8 0" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
      </pattern>
      <pattern id="progress-pattern-success" patternUnits="userSpaceOnUse" width="6" height="6">
        <circle cx="3" cy="3" r="1" fill="rgba(255,255,255,0.3)" />
      </pattern>
      <pattern id="progress-pattern-warning" patternUnits="userSpaceOnUse" width="8" height="8">
        <path d="M 0 0 L 8 8 M 8 0 L 0 8" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
      </pattern>
      <pattern id="progress-pattern-danger" patternUnits="userSpaceOnUse" width="6" height="6">
        <rect x="0" y="0" width="3" height="3" fill="rgba(255,255,255,0.3)" />
        <rect x="3" y="3" width="3" height="3" fill="rgba(255,255,255,0.3)" />
      </pattern>
    </defs>
  </svg>
)

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  (
    {
      className,
      value,
      max = 100,
      showLabel = false,
      variant = 'default',
      size = 'md',
      animated = true,
      usePattern = false,
      ...props
    },
    ref
  ) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100)
    const patternId = `progress-pattern-${variant}`

    return (
      <div className={cn('w-full', className)} ref={ref} {...props}>
        {usePattern && <PatternDefs />}
        {showLabel && (
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-600 dark:text-slate-400">Progress</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {percentage.toFixed(0)}%
            </span>
          </div>
        )}
        <div
          className={cn(
            'w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700',
            sizeClasses[size]
          )}
        >
          {animated ? (
            <motion.div
              className={cn('h-full rounded-full', variantClasses[variant])}
              style={usePattern ? { backgroundImage: `url(#${patternId})` } : undefined}
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          ) : (
            <div
              className={cn('h-full rounded-full', variantClasses[variant])}
              style={
                usePattern
                  ? { width: `${percentage}%`, backgroundImage: `url(#${patternId})` }
                  : { width: `${percentage}%` }
              }
            />
          )}
        </div>
      </div>
    )
  }
)
Progress.displayName = 'Progress'

export { Progress }
