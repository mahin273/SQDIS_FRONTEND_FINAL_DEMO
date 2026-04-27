import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { UserRole } from '@/types'
import { useAuthStore, useOrganizationStore } from '@/stores'
import { organizationService } from '@/services'
import { PageLoader } from '@/components/common/PageLoader'
import { usePermission, useRole, useAnyRole } from '@/rbac/hooks'
import type { PermissionString } from '@/rbac/types'
import { logAuthzFailure } from '@/rbac/errors'

interface ProtectedRouteProps {
  requiredRole?: UserRole
  requiredRoles?: UserRole[]
  permission?: PermissionString
}

export function ProtectedRoute({ 
  requiredRole, 
  requiredRoles,
  permission 
}: ProtectedRouteProps = {}) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const { currentOrganization, organizations, setOrganizations, setCurrentOrganization, isHydrated } = useOrganizationStore()
  const [isLoading, setIsLoading] = useState(true)
  const location = useLocation()
  
  // Check permissions using RBAC hooks
  const permissionResult = usePermission(permission || '')
  const hasRole = useRole(requiredRole || 'VIEWER')
  const hasAnyRole = useAnyRole(requiredRoles || [])

  useEffect(() => {
    const fetchOrganizations = async () => {
      // Skip if not authenticated
      if (!isAuthenticated) {
        setIsLoading(false)
        return
      }

      // Wait for store hydration
      if (!isHydrated) {
        return
      }

      // If we have a current organization but it doesn't have a role, fetch fresh data
      if (currentOrganization && !currentOrganization.role) {
        console.log('[ProtectedRoute] Current organization missing role, fetching fresh data...')
        try {
          const orgs = await organizationService.getMyOrganizations()
          console.log('[ProtectedRoute] Fetched organizations with roles:', orgs)
          if (orgs.length > 0) {
            setOrganizations(orgs)
            // Find matching org or use first one
            const matchingOrg = orgs.find(o => o.id === currentOrganization.id) || orgs[0]
            setCurrentOrganization(matchingOrg)
            console.log('[ProtectedRoute] Updated organization with role:', matchingOrg.role)
          }
        } catch (error) {
          console.error('Failed to fetch organizations:', error)
        } finally {
          setIsLoading(false)
        }
        return
      }

      // If we already have a current organization with role, we're good
      if (currentOrganization) {
        console.log('[ProtectedRoute] Current organization has role:', currentOrganization.role)
        setIsLoading(false)
        return
      }

      // Fetch organizations from DB
      try {
        const orgs = await organizationService.getMyOrganizations()
        console.log('[ProtectedRoute] Fetched organizations:', orgs)
        if (orgs.length > 0) {
          setOrganizations(orgs)
          setCurrentOrganization(orgs[0])
          console.log('[ProtectedRoute] Set current organization with role:', orgs[0].role)
        }
      } catch (error) {
        console.error('Failed to fetch organizations:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchOrganizations()
  }, [isAuthenticated, isHydrated, currentOrganization, setOrganizations, setCurrentOrganization])

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Show loader while fetching organizations
  if (isLoading || !isHydrated) {
    return <PageLoader />
  }

  // Redirect to setup if no organization exists (except if already on setup page)
  if (!currentOrganization && organizations.length === 0 && !location.pathname.startsWith('/setup')) {
    return <Navigate to="/setup/organization" replace />
  }

  // Check role/permission requirements
  let hasAccess = true
  
  if (permission) {
    hasAccess = permissionResult.hasPermission
  } else if (requiredRole) {
    hasAccess = hasRole
  } else if (requiredRoles && requiredRoles.length > 0) {
    hasAccess = hasAnyRole
  }
  
  if (!hasAccess) {
    // Log authorization failure
    if (user) {
      logAuthzFailure({
        userId: user.id,
        userRole: user.role,
        attemptedAction: 'route_access',
        attemptedRoute: location.pathname,
        reason: permission 
          ? `Missing permission: ${permission}` 
          : requiredRole 
          ? `Requires role: ${requiredRole}` 
          : `Requires one of roles: ${requiredRoles?.join(', ')}`,
      })
    }
    
    return <Navigate to="/forbidden" replace />
  }

  return <Outlet />
}
