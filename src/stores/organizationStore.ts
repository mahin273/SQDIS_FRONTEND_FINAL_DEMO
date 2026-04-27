import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Organization } from '@/types'
import { setCurrentOrganizationId } from '@/services/api'

interface OrganizationState {
  currentOrganization: Organization | null
  organizations: Organization[]
  isLoading: boolean
  isHydrated: boolean

  // Actions
  setCurrentOrganization: (org: Organization | null) => void
  setOrganizations: (orgs: Organization[]) => void
  switchOrganization: (orgId: string) => void
  clearOrganization: () => void
  setHydrated: (hydrated: boolean) => void
}

export const useOrganizationStore = create<OrganizationState>()(
  persist(
    (set, get) => ({
      currentOrganization: null,
      organizations: [],
      isLoading: false,
      isHydrated: false,

      setCurrentOrganization: (org) => {
        set({ currentOrganization: org })
        // Sync with API service
        setCurrentOrganizationId(org?.id || null)
        console.debug('[OrganizationStore] Set current organization:', org?.id)
      },

      setOrganizations: (orgs) => {
        console.log('[OrganizationStore] Setting organizations:', orgs)
        set({ organizations: orgs })
        // If no current org is set, set the first one
        if (!get().currentOrganization && orgs.length > 0) {
          set({ currentOrganization: orgs[0] })
          // Sync with API service
          setCurrentOrganizationId(orgs[0].id)
          console.debug('[OrganizationStore] Auto-selected first organization:', orgs[0].id, 'with role:', orgs[0].role)
        }
      },

      switchOrganization: (orgId) => {
        const org = get().organizations.find((o) => o.id === orgId)
        if (org) {
          set({ currentOrganization: org })
          // Sync with API service
          setCurrentOrganizationId(org.id)
          console.debug('[OrganizationStore] Switched organization:', org.id)
        }
      },

      clearOrganization: () => {
        set({ currentOrganization: null, organizations: [] })
        // Sync with API service
        setCurrentOrganizationId(null)
        console.debug('[OrganizationStore] Cleared organization')
      },

      setHydrated: (hydrated) => {
        set({ isHydrated: hydrated })
      },
    }),
    {
      name: 'organization-storage',
      partialize: (state) => ({
        currentOrganization: state.currentOrganization, // This includes the role field
        organizations: state.organizations, // Also persist all organizations with roles
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('[OrganizationStore] Rehydration error:', error)
          return
        }
        // Sync organization ID with API service after rehydration
        if (state?.currentOrganization?.id) {
          setCurrentOrganizationId(state.currentOrganization.id)
          console.debug('[OrganizationStore] Rehydrated with organization:', state.currentOrganization.id, 'role:', state.currentOrganization.role)
        }
        // Mark as hydrated - use setTimeout to avoid circular reference
        setTimeout(() => {
          useOrganizationStore.setState({ isHydrated: true })
        }, 0)
      },
    }
  )
)

// Initialize organization ID from localStorage immediately on module load
// This ensures the API service has the organization ID before any requests are made
try {
  const stored = localStorage.getItem('organization-storage')
  if (stored) {
    const parsed = JSON.parse(stored)
    const orgId = parsed?.state?.currentOrganization?.id || parsed?.currentOrganization?.id
    if (orgId) {
      setCurrentOrganizationId(orgId)
      console.debug('[OrganizationStore] Initialized organization ID from localStorage:', orgId)
    }
  }
} catch (e) {
  console.error('[OrganizationStore] Failed to initialize from localStorage:', e)
}
