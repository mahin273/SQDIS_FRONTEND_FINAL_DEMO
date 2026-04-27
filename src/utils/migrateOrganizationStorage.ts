/**
 * Migration utility to fix organization storage
 * This ensures that organizations in localStorage have the role field
 */

import { organizationService } from '@/services'

export async function migrateOrganizationStorage(): Promise<void> {
  try {
    // Check if we're in a browser environment
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return
    }

    const storageKey = 'organization-storage'
    const stored = localStorage.getItem(storageKey)
    
    if (!stored) {
      console.log('[Migration] No organization storage found, skipping migration')
      return
    }

    const parsed = JSON.parse(stored)
    const currentOrg = parsed?.state?.currentOrganization || parsed?.currentOrganization
    
    // Check if current organization exists but doesn't have a role
    if (currentOrg && !currentOrg.role) {
      console.log('[Migration] Found organization without role, fetching fresh data...')
      
      try {
        // Fetch fresh organization data with roles
        const orgs = await organizationService.getMyOrganizations()
        
        if (orgs.length > 0) {
          // Find the matching organization
          const matchingOrg = orgs.find(o => o.id === currentOrg.id) || orgs[0]
          
          // Update localStorage with the organization that has role
          const updatedState = {
            state: {
              currentOrganization: matchingOrg,
              organizations: orgs,
            },
            version: 0,
          }
          
          localStorage.setItem(storageKey, JSON.stringify(updatedState))
          console.log('[Migration] Updated organization storage with role:', matchingOrg.role)
          
          // Force page reload to apply changes
          setTimeout(() => {
            window.location.reload()
          }, 100)
        }
      } catch (apiError) {
        console.error('[Migration] Failed to fetch organizations:', apiError)
        // Don't reload on API error
      }
    } else if (currentOrg?.role) {
      console.log('[Migration] Organization already has role:', currentOrg.role)
    } else {
      console.log('[Migration] No current organization found')
    }
  } catch (error) {
    console.error('[Migration] Failed to migrate organization storage:', error)
    // Don't throw - let the app continue even if migration fails
  }
}
