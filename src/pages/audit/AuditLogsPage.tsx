import { AuditLogQuery } from '@/components/audit/AuditLogQuery'
import { useOrganizationStore } from '@/stores'

export function AuditLogsPage() {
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
        <h1 className="text-3xl font-bold">Audit Logs</h1>
        <p className="text-muted-foreground mt-2">
          View and search all audit log entries for your organization
        </p>
      </div>
      <AuditLogQuery organizationId={currentOrganization.id} />
    </div>
  )
}
