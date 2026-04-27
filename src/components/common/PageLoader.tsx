import { Spinner } from '@/components/ui'

export function PageLoader() {
  return (
    <div className="flex h-screen items-center justify-center" data-testid="page-loader">
      <Spinner size="lg" />
    </div>
  )
}
