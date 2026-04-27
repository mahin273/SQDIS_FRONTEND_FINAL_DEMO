import { lazy } from 'react'

export { PageLoader } from './PageLoader'
export { NotificationBell } from './NotificationBell'
export { ExportButton } from './ExportButton'
export { VirtualList } from './VirtualList'
export { StaleDataIndicator } from './StaleDataIndicator'
export { StaleDataWrapper } from './StaleDataWrapper'
export { ConnectivityBanner } from './ConnectivityBanner'

// Lazy load ComparisonModal since it uses recharts (large library)
export const ComparisonModal = lazy(() => import('./ComparisonModal').then(m => ({ default: m.ComparisonModal })))
