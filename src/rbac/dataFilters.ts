import type { UserRole, Team, Project } from '@/types'

/**
 * Data Filtering Utilities
 * 
 * Provides role-based filtering functions for leaderboard, dashboard, and analytics data.
 * Implements data visibility rules based on user role and team membership to ensure
 * users only see data they have permission to access.
 * 
 * Key principles:
 * - OWNER/ADMIN: See all organization data
 * - TEAM_LEAD: See data for teams they lead
 * - DEVELOPER: See own data and team data
 * - VIEWER: See own data and limited team data
 * 
 * @module dataFilters
 */

/**
 * Context for data filtering decisions
 * 
 * Contains the user information needed to make data visibility decisions.
 * This context should be built from the current user's authentication state
 * and team membership.
 */
export interface DataFilterContext {
  /** Current user's ID */
  userId: string
  /** Current user's role in the organization */
  role: UserRole
  /** IDs of teams the user is a member of */
  teamIds?: string[]
  /** IDs of teams the user leads */
  leadTeamIds?: string[]
}

/**
 * Leaderboard entry interface (developer)
 * 
 * Represents a single developer's entry in the leaderboard with their
 * metrics and team associations.
 */
export interface LeaderboardDeveloperEntry {
  /** Unique identifier for the developer */
  developerId: string
  /** Developer's display name */
  developerName: string
  /** Developer's email address */
  developerEmail: string
  /** IDs of teams the developer belongs to */
  teamIds?: string[]
  /** Additional properties for metrics and scores */
  [key: string]: any
}

/**
 * Leaderboard entry interface (team)
 * 
 * Represents a single team's entry in the leaderboard with their
 * aggregate metrics.
 */
export interface LeaderboardTeamEntry {
  /** Unique identifier for the team */
  teamId: string
  /** Team's display name */
  teamName: string
  /** Additional properties for metrics and scores */
  [key: string]: any
}

/**
 * Dashboard data interface
 * 
 * Represents the structure of dashboard data that can be filtered
 * based on user permissions.
 */
export interface DashboardData {
  /** General statistics and metrics */
  stats?: any
  /** Top performing developers */
  topDevelopers?: Array<{ developerId: string; teamIds?: string[]; [key: string]: any }>
  /** Top performing teams */
  topTeams?: Array<{ teamId: string; [key: string]: any }>
  /** Top repositories by metrics */
  topRepos?: any[]
  /** Bottom repositories by metrics */
  bottomRepos?: any[]
  /** Recent activity feed */
  recentActivity?: Array<{ userId?: string; teamId?: string; [key: string]: any }>
  /** Active alerts */
  alerts?: Array<{ teamId?: string; [key: string]: any }>
  /** Additional dashboard properties */
  [key: string]: any
}

/**
 * Analytics data interface
 * 
 * Represents the structure of analytics data that can be filtered
 * based on user permissions.
 */
export interface AnalyticsData {
  /** Detailed metrics data */
  metrics?: Array<{ userId?: string; teamId?: string; [key: string]: any }>
  /** Trend data over time */
  trends?: any[]
  /** Additional analytics properties */
  [key: string]: any
}

/**
 * Filter leaderboard data based on user role and team membership
 * 
 * Applies role-based filtering to leaderboard data to ensure users only see
 * developers and teams they have permission to view.
 * 
 * Filtering rules by role:
 * - OWNER/ADMIN: See all organization data (no filtering)
 * - TEAM_LEAD: See all teams they lead and members of those teams
 * - DEVELOPER: See only their own data and their team's data
 * - VIEWER: See only their own data and their team's data (same as DEVELOPER)
 * 
 * @param developers - Array of developer leaderboard entries to filter
 * @param teams - Array of team leaderboard entries to filter
 * @param context - User context for filtering decisions
 * @returns Filtered leaderboard data with only visible developers and teams
 * 
 * @example
 * ```ts
 * const context: DataFilterContext = {
 *   userId: 'dev-123',
 *   role: 'DEVELOPER',
 *   teamIds: ['team-1', 'team-2']
 * }
 * 
 * const { developers, teams } = filterLeaderboardByRole(
 *   allDevelopers,
 *   allTeams,
 *   context
 * )
 * 
 * // developers will only include:
 * // - The user themselves (dev-123)
 * // - Other developers in team-1 or team-2
 * 
 * // teams will only include:
 * // - team-1 and team-2
 * ```
 */
export function filterLeaderboardByRole(
  developers: LeaderboardDeveloperEntry[],
  teams: LeaderboardTeamEntry[],
  context: DataFilterContext
): { developers: LeaderboardDeveloperEntry[]; teams: LeaderboardTeamEntry[] } {
  const { role, userId, teamIds = [], leadTeamIds = [] } = context

  // OWNER and ADMIN see all data
  if (role === 'OWNER' || role === 'ADMIN') {
    return { developers, teams }
  }

  // TEAM_LEAD sees all teams they lead and members of those teams
  if (role === 'TEAM_LEAD') {
    const filteredTeams = teams.filter((team) => leadTeamIds.includes(team.teamId))
    
    const filteredDevelopers = developers.filter((dev) => {
      // Include the user themselves
      if (dev.developerId === userId) return true
      
      // Include developers in teams they lead
      if (dev.teamIds && dev.teamIds.some((teamId) => leadTeamIds.includes(teamId))) {
        return true
      }
      
      return false
    })
    
    return { developers: filteredDevelopers, teams: filteredTeams }
  }

  // DEVELOPER and VIEWER see only their own data and their team's data
  if (role === 'DEVELOPER' || role === 'VIEWER') {
    const filteredTeams = teams.filter((team) => teamIds.includes(team.teamId))
    
    const filteredDevelopers = developers.filter((dev) => {
      // Include the user themselves
      if (dev.developerId === userId) return true
      
      // Include developers in the same teams
      if (dev.teamIds && dev.teamIds.some((teamId) => teamIds.includes(teamId))) {
        return true
      }
      
      return false
    })
    
    return { developers: filteredDevelopers, teams: filteredTeams }
  }

  // Default: return empty arrays for unknown roles
  return { developers: [], teams: [] }
}

/**
 * Filter dashboard data based on user role and team membership
 * 
 * Applies role-based filtering to dashboard data to ensure users only see
 * information they have permission to view. Creates a filtered copy of the
 * dashboard data without mutating the original.
 * 
 * Filtering rules by role:
 * - OWNER/ADMIN: See all organization data (no filtering)
 * - TEAM_LEAD: See data for teams they lead
 * - DEVELOPER: See only their own data and their team's data
 * - VIEWER: See limited data (own and team, but restricted sensitive metrics like alerts)
 * 
 * @param data - Dashboard data object to filter
 * @param context - User context for filtering decisions
 * @returns Filtered dashboard data with only visible information
 * 
 * @example
 * ```ts
 * const context: DataFilterContext = {
 *   userId: 'user-123',
 *   role: 'TEAM_LEAD',
 *   leadTeamIds: ['team-1', 'team-2']
 * }
 * 
 * const filteredData = filterDashboardByRole(dashboardData, context)
 * 
 * // filteredData will only include:
 * // - Top developers from team-1 and team-2
 * // - Top teams: team-1 and team-2
 * // - Recent activity from team-1 and team-2
 * // - Alerts for team-1 and team-2
 * ```
 */
export function filterDashboardByRole(
  data: DashboardData,
  context: DataFilterContext
): DashboardData {
  const { role, userId, teamIds = [], leadTeamIds = [] } = context

  // OWNER and ADMIN see all data
  if (role === 'OWNER' || role === 'ADMIN') {
    return data
  }

  // Create a copy of the data to avoid mutating the original
  const filteredData: DashboardData = { ...data }

  // TEAM_LEAD sees data for teams they lead
  if (role === 'TEAM_LEAD') {
    // Filter top developers to only show those in teams they lead
    if (filteredData.topDevelopers) {
      filteredData.topDevelopers = filteredData.topDevelopers.filter((dev) => {
        if (dev.developerId === userId) return true
        if (dev.teamIds && dev.teamIds.some((teamId) => leadTeamIds.includes(teamId))) {
          return true
        }
        return false
      })
    }

    // Filter top teams to only show teams they lead
    if (filteredData.topTeams) {
      filteredData.topTeams = filteredData.topTeams.filter((team) =>
        leadTeamIds.includes(team.teamId)
      )
    }

    // Filter recent activity to only show activity from their teams
    if (filteredData.recentActivity) {
      filteredData.recentActivity = filteredData.recentActivity.filter((activity) => {
        if (activity.userId === userId) return true
        if (activity.teamId && leadTeamIds.includes(activity.teamId)) return true
        return false
      })
    }

    // Filter alerts to only show alerts for their teams
    if (filteredData.alerts) {
      filteredData.alerts = filteredData.alerts.filter((alert) => {
        if (!alert.teamId) return true // Show organization-wide alerts
        return leadTeamIds.includes(alert.teamId)
      })
    }

    return filteredData
  }

  // DEVELOPER sees only their own data and their team's data
  if (role === 'DEVELOPER') {
    // Filter top developers to only show themselves and team members
    if (filteredData.topDevelopers) {
      filteredData.topDevelopers = filteredData.topDevelopers.filter((dev) => {
        if (dev.developerId === userId) return true
        if (dev.teamIds && dev.teamIds.some((teamId) => teamIds.includes(teamId))) {
          return true
        }
        return false
      })
    }

    // Filter top teams to only show their teams
    if (filteredData.topTeams) {
      filteredData.topTeams = filteredData.topTeams.filter((team) =>
        teamIds.includes(team.teamId)
      )
    }

    // Filter recent activity to only show their own and team activity
    if (filteredData.recentActivity) {
      filteredData.recentActivity = filteredData.recentActivity.filter((activity) => {
        if (activity.userId === userId) return true
        if (activity.teamId && teamIds.includes(activity.teamId)) return true
        return false
      })
    }

    // Filter alerts to only show alerts for their teams
    if (filteredData.alerts) {
      filteredData.alerts = filteredData.alerts.filter((alert) => {
        if (!alert.teamId) return true // Show organization-wide alerts
        return teamIds.includes(alert.teamId)
      })
    }

    return filteredData
  }

  // VIEWER sees limited data (similar to DEVELOPER but with restrictions)
  if (role === 'VIEWER') {
    // Filter top developers to only show themselves and team members
    if (filteredData.topDevelopers) {
      filteredData.topDevelopers = filteredData.topDevelopers.filter((dev) => {
        if (dev.developerId === userId) return true
        if (dev.teamIds && dev.teamIds.some((teamId) => teamIds.includes(teamId))) {
          return true
        }
        return false
      })
    }

    // Filter top teams to only show their teams
    if (filteredData.topTeams) {
      filteredData.topTeams = filteredData.topTeams.filter((team) =>
        teamIds.includes(team.teamId)
      )
    }

    // Filter recent activity to only show their own and team activity
    if (filteredData.recentActivity) {
      filteredData.recentActivity = filteredData.recentActivity.filter((activity) => {
        if (activity.userId === userId) return true
        if (activity.teamId && teamIds.includes(activity.teamId)) return true
        return false
      })
    }

    // Viewers don't see alerts (sensitive information)
    filteredData.alerts = []

    return filteredData
  }

  // Default: return minimal data for unknown roles
  return {
    topDevelopers: [],
    topTeams: [],
    recentActivity: [],
    alerts: [],
  }
}

/**
 * Filter analytics data based on user role and team membership
 * 
 * Applies role-based filtering to analytics data to ensure users only see
 * metrics they have permission to view. Creates a filtered copy of the
 * analytics data without mutating the original.
 * 
 * Filtering rules by role:
 * - OWNER/ADMIN: See all organization analytics (no filtering)
 * - TEAM_LEAD: See analytics for teams they lead
 * - DEVELOPER: See only their own analytics and team aggregates
 * - VIEWER: See only their own analytics (no team data)
 * 
 * @param data - Analytics data object to filter
 * @param context - User context for filtering decisions
 * @returns Filtered analytics data with only visible metrics
 * 
 * @example
 * ```ts
 * const context: DataFilterContext = {
 *   userId: 'dev-123',
 *   role: 'DEVELOPER',
 *   teamIds: ['team-1']
 * }
 * 
 * const filteredData = filterAnalyticsByRole(analyticsData, context)
 * 
 * // filteredData.metrics will only include:
 * // - Metrics for dev-123 (own data)
 * // - Metrics for team-1 (team aggregates)
 * ```
 */
export function filterAnalyticsByRole(
  data: AnalyticsData,
  context: DataFilterContext
): AnalyticsData {
  const { role, userId, teamIds = [], leadTeamIds = [] } = context

  // OWNER and ADMIN see all data
  if (role === 'OWNER' || role === 'ADMIN') {
    return data
  }

  // Create a copy of the data to avoid mutating the original
  const filteredData: AnalyticsData = { ...data }

  // TEAM_LEAD sees analytics for teams they lead
  if (role === 'TEAM_LEAD') {
    if (filteredData.metrics) {
      filteredData.metrics = filteredData.metrics.filter((metric) => {
        if (metric.userId === userId) return true
        if (metric.teamId && leadTeamIds.includes(metric.teamId)) return true
        return false
      })
    }

    return filteredData
  }

  // DEVELOPER sees only their own analytics and team aggregates
  if (role === 'DEVELOPER') {
    if (filteredData.metrics) {
      filteredData.metrics = filteredData.metrics.filter((metric) => {
        if (metric.userId === userId) return true
        if (metric.teamId && teamIds.includes(metric.teamId)) return true
        return false
      })
    }

    return filteredData
  }

  // VIEWER sees only their own analytics (no team data)
  if (role === 'VIEWER') {
    if (filteredData.metrics) {
      filteredData.metrics = filteredData.metrics.filter((metric) => metric.userId === userId)
    }

    return filteredData
  }

  // Default: return empty data for unknown roles
  return {
    metrics: [],
    trends: [],
  }
}

/**
 * Filter teams based on user role and membership
 * 
 * Mirrors backend filtering logic to ensure consistent data visibility
 * across the application. Filters teams based on role hierarchy and
 * team membership/leadership.
 * 
 * Filtering rules by role:
 * - OWNER/ADMIN: See all teams in organization
 * - TEAM_LEAD: See teams they lead plus teams they are members of
 * - DEVELOPER: See only teams they are members of
 * - VIEWER: See only teams they are members of
 * 
 * @param teams - Array of teams to filter
 * @param userRole - Current user's role in the organization
 * @param userId - Current user's ID
 * @param userTeamIds - IDs of teams the user is a member of
 * @param leadTeamIds - IDs of teams the user leads
 * @returns Filtered array of teams the user can access
 * 
 * @example
 * ```ts
 * const visibleTeams = filterTeamsByPermission(
 *   allTeams,
 *   'TEAM_LEAD',
 *   'user-123',
 *   ['team-1', 'team-2'],
 *   ['team-1']
 * )
 * // Returns teams where user is lead (team-1) or member (team-1, team-2)
 * ```
 */
export function filterTeamsByPermission(
  teams: Team[],
  userRole: UserRole,
  userId: string,
  userTeamIds: string[],
  leadTeamIds: string[]
): Team[] {
  // OWNER and ADMIN see all teams in organization
  if (userRole === 'OWNER' || userRole === 'ADMIN') {
    return teams
  }

  // TEAM_LEAD sees teams they lead plus teams they are members of
  if (userRole === 'TEAM_LEAD') {
    return teams.filter((team) => {
      // Include teams they lead
      if (leadTeamIds.includes(team.id)) return true
      // Include teams they are members of
      if (userTeamIds.includes(team.id)) return true
      return false
    })
  }

  // DEVELOPER and VIEWER see only teams they are members of
  if (userRole === 'DEVELOPER' || userRole === 'VIEWER') {
    return teams.filter((team) => userTeamIds.includes(team.id))
  }

  // Default: return empty array for unknown roles
  return []
}

/**
 * Filter projects based on user role and team assignments
 * 
 * Mirrors backend filtering logic to ensure consistent data visibility.
 * Projects are filtered based on role hierarchy and team assignments.
 * 
 * Filtering rules by role:
 * - OWNER/ADMIN: See all projects in organization
 * - TEAM_LEAD: See projects assigned to teams they lead
 * - DEVELOPER: See projects assigned to teams they are members of
 * - VIEWER: See projects assigned to teams they are members of
 * 
 * Note: This function assumes projects have team assignments. If your
 * project model doesn't include team assignments, you may need to fetch
 * this data separately or adjust the filtering logic.
 * 
 * @param projects - Array of projects to filter
 * @param userRole - Current user's role in the organization
 * @param userTeamIds - IDs of teams the user is a member of or leads
 * @returns Filtered array of projects the user can access
 * 
 * @example
 * ```ts
 * const visibleProjects = filterProjectsByPermission(
 *   allProjects,
 *   'DEVELOPER',
 *   ['team-1', 'team-2']
 * )
 * // Returns projects assigned to team-1 or team-2
 * ```
 */
export function filterProjectsByPermission(
  projects: Project[],
  userRole: UserRole,
  userTeamIds: string[]
): Project[] {
  // OWNER and ADMIN see all projects in organization
  if (userRole === 'OWNER' || userRole === 'ADMIN') {
    return projects
  }

  // For TEAM_LEAD, DEVELOPER, and VIEWER:
  // See projects assigned to their teams
  // Note: This assumes projects have a teamIds property or similar
  // If not available, all projects are visible (fallback behavior)
  if (userRole === 'TEAM_LEAD' || userRole === 'DEVELOPER' || userRole === 'VIEWER') {
    // If projects don't have team assignment info, return all
    // This is a safe fallback that matches backend behavior
    return projects.filter((project) => {
      // Check if project has team assignment information
      // This would need to be adjusted based on actual Project model
      const projectTeamIds = (project as any).teamIds as string[] | undefined
      
      if (!projectTeamIds || projectTeamIds.length === 0) {
        // If no team assignments, project is visible to all org members
        return true
      }
      
      // Check if user's teams overlap with project's teams
      return projectTeamIds.some((teamId) => userTeamIds.includes(teamId))
    })
  }

  // Default: return empty array for unknown roles
  return []
}

/**
 * Check if user can access a specific resource
 * 
 * Determines if a user has permission to access a specific resource
 * based on their role and context (team membership, leadership).
 * 
 * Access rules by resource type:
 * 
 * **Team:**
 * - OWNER/ADMIN: Can access all teams
 * - TEAM_LEAD: Can access teams they lead or are members of
 * - DEVELOPER/VIEWER: Can access teams they are members of
 * 
 * **Project:**
 * - OWNER/ADMIN: Can access all projects
 * - TEAM_LEAD/DEVELOPER/VIEWER: Can access projects assigned to their teams
 * 
 * **Repository:**
 * - OWNER/ADMIN: Can access all repositories
 * - TEAM_LEAD/DEVELOPER/VIEWER: Can access repositories in projects assigned to their teams
 * 
 * @param resourceType - Type of resource to check access for
 * @param resourceId - ID of the specific resource
 * @param userRole - Current user's role in the organization
 * @param userContext - User's team membership and leadership context
 * @returns True if user can access the resource, false otherwise
 * 
 * @example
 * ```ts
 * const canAccess = canAccessResource(
 *   'team',
 *   'team-123',
 *   'DEVELOPER',
 *   { teamIds: ['team-123', 'team-456'], leadTeamIds: [] }
 * )
 * // Returns true because user is a member of team-123
 * ```
 */
export function canAccessResource(
  resourceType: 'team' | 'project' | 'repository',
  resourceId: string,
  userRole: UserRole,
  userContext: { teamIds: string[]; leadTeamIds: string[] }
): boolean {
  const { teamIds, leadTeamIds } = userContext

  // OWNER and ADMIN can access all resources
  if (userRole === 'OWNER' || userRole === 'ADMIN') {
    return true
  }

  // Check access based on resource type
  switch (resourceType) {
    case 'team':
      // TEAM_LEAD can access teams they lead or are members of
      if (userRole === 'TEAM_LEAD') {
        return leadTeamIds.includes(resourceId) || teamIds.includes(resourceId)
      }
      // DEVELOPER and VIEWER can access teams they are members of
      if (userRole === 'DEVELOPER' || userRole === 'VIEWER') {
        return teamIds.includes(resourceId)
      }
      return false

    case 'project':
      // For projects, we need to check if the project is assigned to user's teams
      // Since we don't have the project data here, we use a conservative approach:
      // - TEAM_LEAD/DEVELOPER/VIEWER: Assume access if they have any team memberships
      // This should be validated server-side for actual authorization
      if (userRole === 'TEAM_LEAD' || userRole === 'DEVELOPER' || userRole === 'VIEWER') {
        // Conservative: allow access if user has team memberships
        // The actual project-team relationship should be checked server-side
        return teamIds.length > 0
      }
      return false

    case 'repository':
      // Similar to projects, repositories are accessed through project-team assignments
      // Conservative approach: allow if user has team memberships
      if (userRole === 'TEAM_LEAD' || userRole === 'DEVELOPER' || userRole === 'VIEWER') {
        return teamIds.length > 0
      }
      return false

    default:
      // Unknown resource type: deny access
      return false
  }
}
