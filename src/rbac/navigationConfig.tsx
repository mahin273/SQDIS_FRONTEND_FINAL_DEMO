import type { ReactNode } from 'react'
import type { UserRole } from '@/types'
import type { PermissionString } from './types'
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  Trophy,
  GitPullRequest,
  Calendar,
  Target,
  AlertTriangle,
  Bug,
  UserPlus,
  FileText,
  ScrollText,
  BarChart3,
  Activity,
} from 'lucide-react'

/**
 * Navigation item configuration
 * 
 * Defines the structure and access requirements for a single navigation item.
 * Each item can specify permission requirements using one of three methods:
 * 1. permission: Check specific permission string
 * 2. requiredRole: Check if user has role level or higher
 * 3. requiredRoles: Check if user has any of the specified roles
 * 
 * If no requirements are specified, the item is visible to all authenticated users.
 */
export interface NavItemConfig {
  /** Display label for the navigation item */
  label: string
  /** Route path the item links to */
  path: string
  /** Icon component to display */
  icon: ReactNode
  /** Single required role level (user must have this role or higher) */
  requiredRole?: UserRole
  /** Array of acceptable roles (user must have any one of them) */
  requiredRoles?: UserRole[]
  /** Permission string required to view this item */
  permission?: PermissionString
}

/**
 * Navigation configuration array
 * 
 * Contains all navigation items with their access requirements.
 * This configuration is used by the useFilteredNavigation hook to
 * determine which navigation items should be visible to the current user.
 * 
 * Items are organized into two sections:
 * - Main navigation: Core features (Dashboard, Teams, Projects, etc.)
 * - Secondary navigation: Analytics and admin features (Alerts, Reports, etc.)
 * 
 * @example
 * ```tsx
 * import { NAV_CONFIG } from '@/rbac'
 * 
 * // Find a specific nav item
 * const teamsNav = NAV_CONFIG.find(item => item.path === '/teams')
 * 
 * // Check what permission is required
 * console.log(teamsNav?.permission) // 'team:view'
 * ```
 */
export const NAV_CONFIG: NavItemConfig[] = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    // No restrictions - all authenticated users
  },
  {
    label: 'Teams',
    path: '/teams',
    icon: <Users className="h-5 w-5" />,
    permission: 'team:view',
  },
  {
    label: 'Projects',
    path: '/projects',
    icon: <FolderKanban className="h-5 w-5" />,
    permission: 'project:view',
  },
  {
    label: 'Leaderboard',
    path: '/leaderboard',
    icon: <Trophy className="h-5 w-5" />,
    // All roles can view leaderboard (filtered by role)
  },
  {
    label: 'Reviews',
    path: '/reviews',
    icon: <GitPullRequest className="h-5 w-5" />,
    permission: 'reports:view',
  },
  {
    label: 'Sprints',
    path: '/sprints',
    icon: <Calendar className="h-5 w-5" />,
    permission: 'sprint:view',
  },
  {
    label: 'Goals',
    path: '/goals',
    icon: <Target className="h-5 w-5" />,
    permission: 'reports:view',
  },
  {
    label: 'Alerts',
    path: '/alerts',
    icon: <AlertTriangle className="h-5 w-5" />,
    requiredRoles: ['ADMIN', 'OWNER', 'TEAM_LEAD'],
  },
  {
    label: 'Tech Debt',
    path: '/debt',
    icon: <Bug className="h-5 w-5" />,
    requiredRoles: ['ADMIN', 'OWNER', 'TEAM_LEAD'],
  },
  {
    label: 'Onboarding',
    path: '/onboarding',
    icon: <UserPlus className="h-5 w-5" />,
    requiredRoles: ['ADMIN', 'OWNER'],
  },
  {
    label: 'Reports',
    path: '/reports',
    icon: <FileText className="h-5 w-5" />,
    permission: 'reports:view',
  },
  {
    label: 'Audit Logs',
    path: '/audit-logs',
    icon: <ScrollText className="h-5 w-5" />,
    requiredRoles: ['ADMIN', 'OWNER'],
  },
  {
    label: 'Audit Analytics',
    path: '/audit-logs/analytics',
    icon: <BarChart3 className="h-5 w-5" />,
    requiredRoles: ['ADMIN', 'OWNER'],
  },
  {
    label: 'Real-Time Monitor',
    path: '/audit-logs/monitor',
    icon: <Activity className="h-5 w-5" />,
    requiredRoles: ['ADMIN', 'OWNER'],
  },
]
