import { RealTimeAuditMonitor } from '@/components/audit/RealTimeAuditMonitor'
import { useOrganizationStore } from '@/stores'

export function RealTimeAuditMonitorPage() {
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
        <h1 className="text-3xl font-bold">Real-Time Audit Monitor</h1>
        <p className="text-muted-foreground mt-2">
          Monitor audit events in real-time and receive security alerts
        </p>
      </div>
      <RealTimeAuditMonitor organizationId={currentOrganization.id} />
    </div>
  )
}
