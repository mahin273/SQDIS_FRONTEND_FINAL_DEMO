import { AuditAnalyticsDashboard } from '@/components/audit/AuditAnalyticsDashboard'
import { useOrganizationStore } from '@/stores'

export function AuditAnalyticsPage() {
  const currentOrganization = useOrganizationStore((state) => state.currentOrganization)

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">No organization selected</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Audit Analytics</h1>
        <p className="text-muted-foreground mt-2">
          View analytics and insights from audit log data
        </p>
      </div>
      <AuditAnalyticsDashboard organizationId={currentOrganization.id} />
    </div>
  )
}
