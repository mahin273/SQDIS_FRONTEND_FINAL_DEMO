import { lazy } from 'react'

// Lazy load chart components to reduce initial bundle size
// Charts use recharts library which is large, so splitting them improves performance
export const ScoreGauge = lazy(() => import('./ScoreGauge').then(m => ({ default: m.ScoreGauge })))
export const TrendChart = lazy(() => import('./TrendChart').then(m => ({ default: m.TrendChart })))
export const CommitChart = lazy(() => import('./CommitChart').then(m => ({ default: m.CommitChart })))
export const HeatmapChart = lazy(() => import('./HeatmapChart').then(m => ({ default: m.HeatmapChart })))

// Export ChartSuspense wrapper for convenience
export { ChartSuspense } from './ChartSuspense'
