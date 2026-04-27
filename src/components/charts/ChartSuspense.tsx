import { Suspense, type ReactNode } from 'react'
import { Skeleton } from '@/components/ui'

/**
 * Suspense wrapper for lazy-loaded chart components
 * Displays a skeleton loader while the chart component is loading
 */
export function ChartSuspense({ 
  children, 
  height = 200,
  width = '100%' 
}: { 
  children: ReactNode
  height?: number | string
  width?: number | string
}) {
  return (
    <Suspense 
      fallback={
        <div className="flex items-center justify-center" style={{ height, width }}>
          <Skeleton height={height} width={width} />
        </div>
      }
    >
      {children}
    </Suspense>
  )
}
