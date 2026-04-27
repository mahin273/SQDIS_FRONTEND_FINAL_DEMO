# RBAC (Role-Based Access Control) System

A comprehensive permission management system for the SQDIS frontend application. This system provides centralized permission logic, route-level protection, navigation filtering, and consistent permission checking across all pages.

## Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Role Hierarchy](#role-hierarchy)
- [Permission System](#permission-system)
- [API Reference](#api-reference)
  - [Hooks](#hooks)
  - [Components](#components)
  - [Services](#services)
  - [Utilities](#utilities)
- [Common Usage Patterns](#common-usage-patterns)
- [Migration Guide](#migration-guide)

## Overview

The RBAC system provides:

- **Role Hierarchy**: Clear hierarchy from OWNER → ADMIN → TEAM_LEAD → DEVELOPER → VIEWER
- **Permission Matrix**: Centralized mapping of roles to permissions
- **Route Protection**: Declarative route-level access control
- **Navigation Filtering**: Automatic filtering of navigation items based on permissions
- **UI Components**: Permission-aware components for buttons, links, and content
- **Data Filtering**: Role-based filtering for leaderboards, dashboards, and analytics
- **Error Handling**: User-friendly error messages and security logging

### Key Design Principles

1. **Centralized Permission Logic**: All permission rules defined in a single source of truth
2. **Declarative API**: Developers declare required permissions; the system enforces them
3. **Type Safety**: Full TypeScript support with compile-time permission checking
4. **Performance**: Minimal re-renders through optimized React hooks and memoization
5. **Backward Compatibility**: Works seamlessly with existing role checks

## Quick Start

### Basic Permission Check

```tsx
import { usePermission, Protected } from '@/rbac'

function MyComponent() {
  const { hasPermission } = usePermission('team:create')
  
  return (
    <div>
      {hasPermission && <button>Create Team</button>}
    </div>
  )
}
```

### Protected Component

```tsx
import { Protected } from '@/rbac'

function TeamManagement() {
  return (
    <Protected permission="team:manage" fallback={<div>Access Denied</div>}>
      <TeamManagementPanel />
    </Protected>
  )
}
```

### Protected Button

```tsx
import { ProtectedButton } from '@/rbac'

function TeamActions() {
  return (
    <div>
      <ProtectedButton 
        permission="team:create" 
        onClick={handleCreate}
      >
        Create Team
      </ProtectedButton>
      
      <ProtectedButton 
        permission="team:delete" 
        hideIfUnauthorized
        onClick={handleDelete}
      >
        Delete Team
      </ProtectedButton>
    </div>
  )
}
```

### Protected Route

```tsx
import { ProtectedRoute } from '@/routes/ProtectedRoute'

// In your router configuration
<Route element={<ProtectedRoute requiredRole="ADMIN" />}>
  <Route path="/admin/settings" element={<AdminSettings />} />
</Route>

<Route element={<ProtectedRoute permission="team:manage" />}>
  <Route path="/teams/:id/edit" element={<EditTeam />} />
</Route>
```

## Role Hierarchy

The system defines five roles in a clear hierarchy:

| Role | Level | Description |
|------|-------|-------------|
| OWNER | 5 | Full control over organization, including deletion and OWNER role management |
| ADMIN | 4 | Administrative privileges, cannot manage OWNER role |
| TEAM_LEAD | 3 | Can manage own teams and team resources |
| DEVELOPER | 2 | Can view and contribute to team resources |
| VIEWER | 1 | Read-only access to team resources |

Higher roles inherit all permissions of lower roles.

## Permission System

### Permission String Format

Permissions use a string format: `category:action` or `category:action:scope`

**Examples:**
- `team:create` - Permission to create teams
- `member:delete` - Permission to delete members
- `settings:manage` - Permission to manage settings
- `team:edit:own` - Permission to edit own teams only
- `analytics:view:team` - Permission to view team analytics

### Permission Categories

- `organization` - Organization-level settings and configuration
- `team` - Team management and membership
- `project` - Project creation and management
- `sprint` - Sprint planning and tracking
- `release` - Release management
- `member` - Organization member management
- `developer` - Developer-specific features
- `settings` - User and organization settings
- `reports` - Report generation and viewing
- `analytics` - Analytics and metrics viewing

### Permission Actions

- `view` - Read access to resource
- `create` - Create new instances of resource
- `edit` - Modify existing resource
- `delete` - Remove resource
- `manage` - Full control over resource (includes all above)
- `invite` - Special action for inviting members

### Permission Scopes

- `own` - User's own resources
- `team` - Resources belonging to user's team(s)
- `all` - All resources in organization
- `profile` - User's own profile/settings

## API Reference

### Hooks

#### `usePermission(permission: PermissionString)`

Check if the current user has a specific permission.

```tsx
const { hasPermission, reason } = usePermission('team:create')

if (hasPermission) {
  // User can create teams
} else {
  console.log(reason) // Why permission was denied
}
```

#### `useRole(requiredRole: UserRole)`

Check if the current user has a required role level or higher.

```tsx
const isAdmin = useRole('ADMIN')

if (isAdmin) {
  // User is ADMIN or OWNER
}
```

#### `useAnyRole(requiredRoles: UserRole[])`

Check if the current user has any of the specified roles.

```tsx
const canManageTeams = useAnyRole(['ADMIN', 'OWNER', 'TEAM_LEAD'])

if (canManageTeams) {
  // User can manage teams
}
```

#### `useCurrentRole()`

Get the current user's role.

```tsx
const role = useCurrentRole()

return <div>Your role: {role}</div>
```

#### `usePermissions(permissions: PermissionString[])`

Check multiple permissions at once.

```tsx
const perms = usePermissions(['team:create', 'team:edit', 'team:delete'])

if (perms['team:create']) {
  // Show create button
}
if (perms['team:edit']) {
  // Show edit button
}
```

#### `useFilteredNavigation()`

Get navigation items filtered by user permissions.

```tsx
const navItems = useFilteredNavigation()

return (
  <nav>
    {navItems.map(item => (
      <NavLink key={item.path} to={item.path}>
        {item.icon} {item.label}
      </NavLink>
    ))}
  </nav>
)
```

### Components

#### `<Protected>`

Wrapper component that conditionally renders children based on permissions.

**Props:**
- `permission?: PermissionString` - Permission to check
- `requiredRole?: UserRole` - Required role level
- `requiredRoles?: UserRole[]` - Array of acceptable roles
- `fallback?: ReactNode` - Content to render when unauthorized
- `children: ReactNode` - Content to render when authorized

```tsx
<Protected permission="team:view" fallback={<div>No access</div>}>
  <TeamContent />
</Protected>

<Protected requiredRole="ADMIN">
  <AdminPanel />
</Protected>

<Protected requiredRoles={['ADMIN', 'OWNER']}>
  <SettingsPage />
</Protected>
```

#### `<ProtectedButton>`

Button component that disables or hides based on permissions.

**Props:**
- `permission?: PermissionString` - Permission to check
- `requiredRole?: UserRole` - Required role level
- `hideIfUnauthorized?: boolean` - Hide button instead of disabling
- All standard button props

```tsx
<ProtectedButton permission="team:create" onClick={handleCreate}>
  Create Team
</ProtectedButton>

<ProtectedButton 
  permission="team:delete" 
  hideIfUnauthorized 
  onClick={handleDelete}
>
  Delete Team
</ProtectedButton>
```

#### `<ProtectedLink>`

Link component that conditionally renders based on permissions.

**Props:**
- `to: string` - Target route
- `permission?: PermissionString` - Permission to check
- `requiredRole?: UserRole` - Required role level
- All standard Link props

```tsx
<ProtectedLink to="/teams/create" permission="team:create">
  Create New Team
</ProtectedLink>

<ProtectedLink to="/admin/settings" requiredRole="ADMIN">
  Admin Settings
</ProtectedLink>
```

### Services

#### `PermissionService`

Centralized service for checking permissions and roles.

```tsx
import { permissionService } from '@/rbac'

const context = {
  userId: 'user-123',
  role: 'DEVELOPER',
  organizationId: 'org-456',
  teamIds: ['team-1']
}

// Check permission
const result = permissionService.hasPermission('team:create', context)
console.log(result.hasPermission) // true or false
console.log(result.reason) // Why permission was denied

// Check role
const hasRole = permissionService.hasRole('DEVELOPER', 'TEAM_LEAD')
console.log(hasRole) // false (DEVELOPER < TEAM_LEAD)

// Check any role
const hasAnyRole = permissionService.hasAnyRole('DEVELOPER', ['ADMIN', 'DEVELOPER'])
console.log(hasAnyRole) // true

// Get all permissions for a role
const permissions = permissionService.getPermissionsForRole('ADMIN')
console.log(permissions) // ['organization:view', 'organization:edit', ...]
```

### Utilities

#### `isValidPermissionString(permission: string)`

Validate if a string is a valid permission format.

```tsx
import { isValidPermissionString } from '@/rbac'

isValidPermissionString('team:create') // true
isValidPermissionString('team:edit:own') // true
isValidPermissionString('invalid') // false
```

#### `parsePermissionString(permission: PermissionString)`

Parse a permission string into its components.

```tsx
import { parsePermissionString } from '@/rbac'

const parsed = parsePermissionString('team:edit:own')
// { category: 'team', action: 'edit', scope: 'own' }
```

#### `createPermissionString(category, action, scope?)`

Create a permission string from components.

```tsx
import { createPermissionString } from '@/rbac'

createPermissionString('team', 'create') // 'team:create'
createPermissionString('team', 'edit', 'own') // 'team:edit:own'
```

#### `matchesPermissionPattern(permission, pattern)`

Check if a permission matches a pattern (supports wildcards).

```tsx
import { matchesPermissionPattern } from '@/rbac'

matchesPermissionPattern('team:create', 'team:*') // true
matchesPermissionPattern('team:edit:own', 'team:edit:*') // true
matchesPermissionPattern('project:create', 'team:*') // false
```

## Common Usage Patterns

### Pattern 1: Conditional Rendering

```tsx
import { usePermission } from '@/rbac'

function TeamList() {
  const { hasPermission: canCreate } = usePermission('team:create')
  
  return (
    <div>
      <h1>Teams</h1>
      {canCreate && (
        <button onClick={handleCreate}>Create Team</button>
      )}
      <TeamListContent />
    </div>
  )
}
```

### Pattern 2: Protected Actions

```tsx
import { usePermission } from '@/rbac'
import { useToast } from '@/components/ui/toast'

function TeamActions({ teamId }) {
  const { hasPermission } = usePermission('team:delete')
  const { addToast } = useToast()
  
  const handleDelete = () => {
    if (!hasPermission) {
      addToast({
        type: 'error',
        title: 'Access Denied',
        message: "You don't have permission to delete teams"
      })
      return
    }
    
    // Proceed with delete
    deleteTeam(teamId)
  }
  
  return <button onClick={handleDelete}>Delete</button>
}
```

### Pattern 3: Role-Based UI

```tsx
import { useCurrentRole } from '@/rbac'

function Dashboard() {
  const role = useCurrentRole()
  
  return (
    <div>
      <h1>Dashboard</h1>
      {role === 'OWNER' && <OwnerDashboard />}
      {role === 'ADMIN' && <AdminDashboard />}
      {role === 'TEAM_LEAD' && <TeamLeadDashboard />}
      {(role === 'DEVELOPER' || role === 'VIEWER') && <DeveloperDashboard />}
    </div>
  )
}
```

### Pattern 4: Batch Permission Checks

```tsx
import { usePermissions } from '@/rbac'

function TeamManagement() {
  const perms = usePermissions([
    'team:create',
    'team:edit',
    'team:delete',
    'team:manage'
  ])
  
  return (
    <div>
      {perms['team:create'] && <CreateButton />}
      {perms['team:edit'] && <EditButton />}
      {perms['team:delete'] && <DeleteButton />}
      {perms['team:manage'] && <ManageButton />}
    </div>
  )
}
```

### Pattern 5: Data Filtering

```tsx
import { filterLeaderboardByRole } from '@/rbac'
import { useAuthStore } from '@/stores/authStore'

function Leaderboard() {
  const user = useAuthStore(state => state.user)
  const { developers, teams } = useLeaderboardData()
  
  const context = {
    userId: user.id,
    role: user.role,
    teamIds: user.teamIds,
    organizationId: user.organizationId
  }
  
  const filtered = filterLeaderboardByRole(developers, teams, context)
  
  return (
    <div>
      <DeveloperLeaderboard developers={filtered.developers} />
      <TeamLeaderboard teams={filtered.teams} />
    </div>
  )
}
```

### Pattern 6: Error Handling

```tsx
import { useAuthzErrorHandler } from '@/rbac'
import { useToast } from '@/components/ui/toast'

function MyComponent() {
  const { addToast } = useToast()
  const { handleAuthzError } = useAuthzErrorHandler(addToast)
  const { hasPermission } = usePermission('team:delete')
  
  const handleDelete = () => {
    if (!hasPermission) {
      handleAuthzError('delete_team', 'forbidden_action')
      return
    }
    // Proceed with delete
  }
  
  return <button onClick={handleDelete}>Delete</button>
}
```

## Migration Guide

### Migrating from Direct Role Checks

**Before:**
```tsx
import { useAuthStore } from '@/stores/authStore'

function MyComponent() {
  const user = useAuthStore(state => state.user)
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'OWNER'
  
  return (
    <div>
      {isAdmin && <AdminButton />}
    </div>
  )
}
```

**After:**
```tsx
import { useAnyRole } from '@/rbac'

function MyComponent() {
  const isAdmin = useAnyRole(['ADMIN', 'OWNER'])
  
  return (
    <div>
      {isAdmin && <AdminButton />}
    </div>
  )
}
```

### Migrating Conditional Buttons

**Before:**
```tsx
function TeamActions() {
  const user = useAuthStore(state => state.user)
  const canCreate = user?.role === 'ADMIN' || user?.role === 'OWNER'
  
  return (
    <button disabled={!canCreate} onClick={handleCreate}>
      Create Team
    </button>
  )
}
```

**After:**
```tsx
import { ProtectedButton } from '@/rbac'

function TeamActions() {
  return (
    <ProtectedButton permission="team:create" onClick={handleCreate}>
      Create Team
    </ProtectedButton>
  )
}
```

### Migrating Route Protection

**Before:**
```tsx
function ProtectedRoute() {
  const user = useAuthStore(state => state.user)
  
  if (!user) {
    return <Navigate to="/login" />
  }
  
  if (user.role !== 'ADMIN' && user.role !== 'OWNER') {
    return <Navigate to="/dashboard" />
  }
  
  return <Outlet />
}
```

**After:**
```tsx
import { ProtectedRoute } from '@/routes/ProtectedRoute'

// In router configuration
<Route element={<ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />}>
  <Route path="/admin" element={<AdminPage />} />
</Route>
```

### Migrating Navigation Filtering

**Before:**
```tsx
function Sidebar() {
  const user = useAuthStore(state => state.user)
  
  const navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Teams', path: '/teams' },
    ...(user?.role === 'ADMIN' || user?.role === 'OWNER' 
      ? [{ label: 'Admin', path: '/admin' }] 
      : [])
  ]
  
  return (
    <nav>
      {navItems.map(item => (
        <NavLink key={item.path} to={item.path}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
```

**After:**
```tsx
import { useFilteredNavigation } from '@/rbac'

function Sidebar() {
  const navItems = useFilteredNavigation()
  
  return (
    <nav>
      {navItems.map(item => (
        <NavLink key={item.path} to={item.path}>
          {item.icon} {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
```

## Best Practices

1. **Use Permission Strings Over Role Checks**: Prefer `usePermission('team:create')` over `useRole('ADMIN')` for more granular control

2. **Centralize Permission Logic**: Don't duplicate permission checks across components; use the RBAC system

3. **Use Protected Components**: Prefer `<Protected>` and `<ProtectedButton>` over manual conditional rendering

4. **Handle Errors Gracefully**: Always provide fallback UI or error messages for unauthorized access

5. **Test with Different Roles**: Test your UI with all role levels to ensure proper access control

6. **Document Custom Permissions**: If you add new permissions to the matrix, document them clearly

7. **Use Type Safety**: Leverage TypeScript types for compile-time permission checking

8. **Avoid Hardcoding Roles**: Use the role hierarchy and permission matrix instead of hardcoding role names

## Troubleshooting

### Permission Check Always Returns False

- Verify the user is authenticated
- Check that the permission string is correctly formatted
- Ensure the permission exists in the PERMISSION_MATRIX for the user's role
- Check browser console for any RBAC-related errors

### Navigation Items Not Filtering

- Verify navigation items have correct permission/role requirements in NAV_CONFIG
- Check that useFilteredNavigation is being used in the Sidebar component
- Ensure the user's role is correctly set in the auth store

### Protected Route Not Working

- Verify the ProtectedRoute component is wrapping the route correctly
- Check that requiredRole, requiredRoles, or permission props are set
- Ensure the /forbidden route exists for unauthorized access

### Button Not Disabling

- Verify ProtectedButton is being used instead of regular Button
- Check that permission or requiredRole prop is set correctly
- Ensure the permission exists in the PERMISSION_MATRIX

## Support

For issues, questions, or contributions, please refer to the main project documentation or contact the development team.
