# RBAC System Migration Guide

This guide helps you migrate from direct role checks to the new RBAC (Role-Based Access Control) system.

## Table of Contents

1. [Overview](#overview)
2. [Available Hooks](#available-hooks)
3. [Available Components](#available-components)
4. [Migration Patterns](#migration-patterns)
5. [Common Examples](#common-examples)
6. [Backward Compatibility](#backward-compatibility)

## Overview

The RBAC system provides a centralized, type-safe way to manage permissions and access control in the SQDIS frontend. It offers:

- **Centralized Permission Logic**: All permission rules in one place
- **Type Safety**: Full TypeScript support with compile-time checking
- **Reusable Components**: Pre-built components for common patterns
- **Performance**: Optimized hooks with memoization
- **Backward Compatibility**: Works alongside existing role checks

## Available Hooks

### `usePermission(permission: PermissionString)`

Check if the user has a specific permission.

```typescript
import { usePermission } from '@/rbac'

function MyComponent() {
  const { hasPermission, reason } = usePermission('team:create')
  
  if (!hasPermission) {
    return <div>Access denied: {reason}</div>
  }
  
  return <button>Create Team</button>
}
```

**Permission String Format**: `"category:action"` or `"category:action:scope"`

Examples:
- `"team:create"` - Create teams
- `"member:delete"` - Delete members
- `"team:edit:own"` - Edit own teams
- `"settings:manage"` - Manage settings

### `useRole(requiredRole: UserRole)`

Check if the user has a specific role level or higher.

```typescript
import { useRole } from '@/rbac'

function AdminPanel() {
  const isAdmin = useRole('ADMIN')
  
  if (!isAdmin) {
    return <div>Admin access required</div>
  }
  
  return <div>Admin Panel Content</div>
}
```

### `useAnyRole(requiredRoles: UserRole[])`

Check if the user has any of the specified roles.

```typescript
import { useAnyRole } from '@/rbac'

function TeamManagement() {
  const canManageTeams = useAnyRole(['ADMIN', 'OWNER', 'TEAM_LEAD'])
  
  return (
    <div>
      {canManageTeams && <button>Create Team</button>}
    </div>
  )
}
```

### `useCurrentRole()`

Get the current user's role.

```typescript
import { useCurrentRole } from '@/rbac'

function RoleBadge() {
  const role = useCurrentRole()
  
  return <Badge>{role || 'Not logged in'}</Badge>
}
```

### `usePermissions(permissions: PermissionString[])`

Check multiple permissions at once (batch checking).

```typescript
import { usePermissions } from '@/rbac'

function TeamActions() {
  const perms = usePermissions(['team:create', 'team:edit', 'team:delete'])
  
  return (
    <div>
      {perms['team:create'] && <button>Create</button>}
      {perms['team:edit'] && <button>Edit</button>}
      {perms['team:delete'] && <button>Delete</button>}
    </div>
  )
}
```

### `useFilteredNavigation()`

Get navigation items filtered by user permissions.

```typescript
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

## Available Components

### `<Protected>`

Conditionally render children based on permissions or roles.

```typescript
import { Protected } from '@/rbac'

function MyComponent() {
  return (
    <Protected 
      permission="team:create"
      fallback={<div>You cannot create teams</div>}
    >
      <button>Create Team</button>
    </Protected>
  )
}
```

**Props**:
- `permission?: PermissionString` - Required permission
- `requiredRole?: UserRole` - Required role level
- `requiredRoles?: UserRole[]` - Any of these roles
- `fallback?: React.ReactNode` - Shown when unauthorized
- `children: React.ReactNode` - Content to protect

### `<ProtectedButton>`

Button that disables or hides based on permissions.

```typescript
import { ProtectedButton } from '@/rbac'

function TeamActions() {
  return (
    <ProtectedButton 
      permission="team:delete"
      hideIfUnauthorized={false}
      onClick={handleDelete}
    >
      Delete Team
    </ProtectedButton>
  )
}
```

**Props**:
- `permission?: PermissionString` - Required permission
- `requiredRole?: UserRole` - Required role level
- `hideIfUnauthorized?: boolean` - Hide instead of disable (default: false)
- All standard button props

### `<ProtectedLink>`

Link that only renders if user has permission.

```typescript
import { ProtectedLink } from '@/rbac'

function Navigation() {
  return (
    <ProtectedLink 
      to="/settings/organization"
      requiredRole="ADMIN"
    >
      Organization Settings
    </ProtectedLink>
  )
}
```

**Props**:
- `to: string` - Link destination
- `permission?: PermissionString` - Required permission
- `requiredRole?: UserRole` - Required role level
- `children: React.ReactNode` - Link content
- `className?: string` - CSS classes

### `<ProtectedRoute>`

Route guard component for protecting routes.

```typescript
import { ProtectedRoute } from '@/routes/ProtectedRoute'

// In route configuration
{
  element: <ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />,
  children: [
    {
      path: '/admin',
      element: <AdminPage />
    }
  ]
}
```

**Props**:
- `requiredRole?: UserRole` - Required role level
- `requiredRoles?: UserRole[]` - Any of these roles
- `permission?: PermissionString` - Required permission

## Migration Patterns

### Pattern 1: Direct Role Check → useRole Hook

**Before:**
```typescript
import { useAuthStore } from '@/stores/authStore'

function MyComponent() {
  const user = useAuthStore(state => state.user)
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'OWNER'
  
  return (
    <div>
      {isAdmin && <button>Admin Action</button>}
    </div>
  )
}
```

**After:**
```typescript
import { useAnyRole } from '@/rbac'

function MyComponent() {
  const isAdmin = useAnyRole(['ADMIN', 'OWNER'])
  
  return (
    <div>
      {isAdmin && <button>Admin Action</button>}
    </div>
  )
}
```

### Pattern 2: Conditional Rendering → Protected Component

**Before:**
```typescript
import { useAuthStore } from '@/stores/authStore'

function TeamActions() {
  const user = useAuthStore(state => state.user)
  const canCreate = user?.role === 'ADMIN' || user?.role === 'OWNER' || user?.role === 'TEAM_LEAD'
  
  return (
    <div>
      {canCreate ? (
        <button onClick={handleCreate}>Create Team</button>
      ) : (
        <div>You cannot create teams</div>
      )}
    </div>
  )
}
```

**After:**
```typescript
import { Protected } from '@/rbac'

function TeamActions() {
  return (
    <Protected 
      permission="team:create"
      fallback={<div>You cannot create teams</div>}
    >
      <button onClick={handleCreate}>Create Team</button>
    </Protected>
  )
}
```

### Pattern 3: Button Disable Logic → ProtectedButton

**Before:**
```typescript
import { useAuthStore } from '@/stores/authStore'

function DeleteButton() {
  const user = useAuthStore(state => state.user)
  const canDelete = user?.role === 'ADMIN' || user?.role === 'OWNER'
  
  return (
    <button 
      disabled={!canDelete}
      onClick={handleDelete}
      title={!canDelete ? 'You do not have permission' : undefined}
    >
      Delete
    </button>
  )
}
```

**After:**
```typescript
import { ProtectedButton } from '@/rbac'

function DeleteButton() {
  return (
    <ProtectedButton 
      requiredRoles={['ADMIN', 'OWNER']}
      onClick={handleDelete}
    >
      Delete
    </ProtectedButton>
  )
}
```

### Pattern 4: Navigation Filtering → useFilteredNavigation

**Before:**
```typescript
import { useAuthStore } from '@/stores/authStore'

function Sidebar() {
  const user = useAuthStore(state => state.user)
  
  const navItems = [
    { label: 'Dashboard', path: '/dashboard', roles: ['*'] },
    { label: 'Teams', path: '/teams', roles: ['TEAM_LEAD', 'ADMIN', 'OWNER'] },
    { label: 'Settings', path: '/settings', roles: ['ADMIN', 'OWNER'] },
  ]
  
  const filteredItems = navItems.filter(item => 
    item.roles.includes('*') || item.roles.includes(user?.role || '')
  )
  
  return (
    <nav>
      {filteredItems.map(item => (
        <NavLink key={item.path} to={item.path}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
```

**After:**
```typescript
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

### Pattern 5: Multiple Permission Checks → usePermissions

**Before:**
```typescript
import { useAuthStore } from '@/stores/authStore'

function TeamManagement() {
  const user = useAuthStore(state => state.user)
  const canCreate = ['ADMIN', 'OWNER', 'TEAM_LEAD'].includes(user?.role || '')
  const canEdit = ['ADMIN', 'OWNER', 'TEAM_LEAD'].includes(user?.role || '')
  const canDelete = ['ADMIN', 'OWNER'].includes(user?.role || '')
  
  return (
    <div>
      {canCreate && <button>Create</button>}
      {canEdit && <button>Edit</button>}
      {canDelete && <button>Delete</button>}
    </div>
  )
}
```

**After:**
```typescript
import { usePermissions } from '@/rbac'

function TeamManagement() {
  const perms = usePermissions(['team:create', 'team:edit', 'team:delete'])
  
  return (
    <div>
      {perms['team:create'] && <button>Create</button>}
      {perms['team:edit'] && <button>Edit</button>}
      {perms['team:delete'] && <button>Delete</button>}
    </div>
  )
}
```

## Common Examples

### Example 1: Settings Page with Mixed Permissions

```typescript
import { usePermission, ProtectedButton } from '@/rbac'

function SettingsPage() {
  const { hasPermission: canEditOrg } = usePermission('organization:edit')
  const { hasPermission: canManageMembers } = usePermission('member:manage')
  
  return (
    <div>
      <h1>Settings</h1>
      
      {canEditOrg && (
        <section>
          <h2>Organization Settings</h2>
          <ProtectedButton 
            permission="organization:edit"
            onClick={handleSave}
          >
            Save Changes
          </ProtectedButton>
        </section>
      )}
      
      {canManageMembers && (
        <section>
          <h2>Members</h2>
          <ProtectedButton 
            permission="member:invite"
            onClick={handleInvite}
          >
            Invite Member
          </ProtectedButton>
        </section>
      )}
    </div>
  )
}
```

### Example 2: Team Page with Contextual Permissions

```typescript
import { usePermission, Protected } from '@/rbac'

function TeamDetailPage({ teamId }: { teamId: string }) {
  const { hasPermission: canEdit } = usePermission('team:edit:own')
  const { hasPermission: canDelete } = usePermission('team:delete')
  
  return (
    <div>
      <h1>Team Details</h1>
      
      <Protected permission="team:edit:own">
        <button onClick={handleEdit}>Edit Team</button>
      </Protected>
      
      <Protected 
        permission="team:delete"
        fallback={<span className="text-gray-500">Delete (Admin only)</span>}
      >
        <button onClick={handleDelete}>Delete Team</button>
      </Protected>
    </div>
  )
}
```

### Example 3: Data Table with Row-Level Actions

```typescript
import { ProtectedButton } from '@/rbac'

function MembersTable({ members }: { members: Member[] }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Role</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {members.map(member => (
          <tr key={member.id}>
            <td>{member.name}</td>
            <td>{member.role}</td>
            <td>
              <ProtectedButton 
                permission="member:edit"
                onClick={() => handleEdit(member.id)}
                size="sm"
              >
                Edit
              </ProtectedButton>
              
              <ProtectedButton 
                permission="member:delete"
                onClick={() => handleDelete(member.id)}
                size="sm"
                variant="destructive"
              >
                Delete
              </ProtectedButton>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
```

### Example 4: Form with Permission-Based Fields

```typescript
import { usePermission, Protected } from '@/rbac'

function OrganizationForm() {
  const { hasPermission: canEditName } = usePermission('organization:edit')
  const { hasPermission: canManageSettings } = usePermission('organization:manage')
  
  return (
    <form>
      <div>
        <label>Organization Name</label>
        <input 
          type="text" 
          disabled={!canEditName}
        />
      </div>
      
      <Protected permission="organization:manage">
        <div>
          <label>Advanced Settings</label>
          <input type="text" />
        </div>
      </Protected>
      
      <button type="submit" disabled={!canEditName}>
        Save Changes
      </button>
    </form>
  )
}
```

## Backward Compatibility

The RBAC system is designed to work alongside existing role checks without breaking changes.

### Existing Code Continues to Work

```typescript
// This still works - no migration required
import { useAuthStore } from '@/stores/authStore'

function MyComponent() {
  const user = useAuthStore(state => state.user)
  
  if (user?.role === 'ADMIN') {
    return <div>Admin content</div>
  }
  
  return <div>Regular content</div>
}
```

### Gradual Migration

You can migrate components gradually:

1. **Start with new features**: Use RBAC for all new components
2. **Migrate high-traffic pages**: Update frequently used pages first
3. **Migrate as you touch code**: Update to RBAC when making other changes
4. **Leave stable code**: No need to migrate code that works and rarely changes

### Mixed Approach

You can mix old and new patterns in the same component:

```typescript
import { useAuthStore } from '@/stores/authStore'
import { usePermission } from '@/rbac'

function MyComponent() {
  // Old pattern - still works
  const user = useAuthStore(state => state.user)
  const isOwner = user?.role === 'OWNER'
  
  // New pattern - preferred
  const { hasPermission } = usePermission('team:create')
  
  return (
    <div>
      {isOwner && <div>Owner-only content</div>}
      {hasPermission && <button>Create Team</button>}
    </div>
  )
}
```

### Route Protection

Existing routes without RBAC protection continue to work:

```typescript
// Old route - still works
{
  element: <ProtectedRoute />,
  children: [
    {
      path: '/dashboard',
      element: <DashboardPage />
    }
  ]
}

// New route - with RBAC
{
  element: <ProtectedRoute requiredRoles={['ADMIN', 'OWNER']} />,
  children: [
    {
      path: '/admin',
      element: <AdminPage />
    }
  ]
}
```

## Best Practices

1. **Use Permission Strings**: Prefer `usePermission('team:create')` over `useRole('TEAM_LEAD')` for better granularity
2. **Batch Permission Checks**: Use `usePermissions()` when checking multiple permissions
3. **Provide Fallbacks**: Use fallback props in `<Protected>` for better UX
4. **Disable vs Hide**: Consider UX - sometimes disabling is better than hiding
5. **Centralize Navigation**: Use `useFilteredNavigation()` instead of manual filtering
6. **Type Safety**: Import types from `@/rbac` for type-safe permission strings
7. **Error Handling**: Use `useAuthzErrorHandler` for consistent error messages

## Need Help?

- Check the [Design Document](./.kiro/specs/rbac-frontend/design.md) for detailed architecture
- Review the [Requirements Document](./.kiro/specs/rbac-frontend/requirements.md) for use cases
- Look at existing implementations in the codebase for examples
- Refer to the [Permission Matrix](./config.ts) for available permissions
