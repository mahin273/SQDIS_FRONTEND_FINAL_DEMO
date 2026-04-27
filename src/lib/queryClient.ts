import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Cache-first display strategy (Requirement 8.7)
      // Display cached data immediately while fetching fresh data in background
      staleTime: 1000 * 60 * 5, // 5 minutes - data is considered fresh for this duration
      gcTime: 1000 * 60 * 30, // 30 minutes - cached data is kept in memory for this duration (formerly cacheTime)
      
      // Refetch behavior for cache-first display
      refetchOnMount: true, // Refetch stale data on component mount (shows cache first, then updates)
      refetchOnWindowFocus: false, // Don't refetch on window focus to reduce unnecessary requests
      refetchOnReconnect: true, // Refetch when network reconnects
      
      // Retry configuration
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error && typeof error === 'object' && 'statusCode' in error) {
          const statusCode = (error as { statusCode: number }).statusCode
          if (statusCode >= 400 && statusCode < 500) {
            return false
          }
        }
        return failureCount < 3
      },
      
      // Network mode for better offline support
      // 'offlineFirst' mode: Queries will run even when offline, serving from cache
      // When connection is restored, queries will automatically refetch
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: false,
      // Mutations will be paused when offline and automatically resume when online
      networkMode: 'offlineFirst',
    },
  },
})

// Query keys factory for consistent key management
export const queryKeys = {
  // Auth
  auth: {
    all: ['auth'] as const,
    user: () => [...queryKeys.auth.all, 'user'] as const,
  },

  // Organizations
  organizations: {
    all: ['organizations'] as const,
    list: () => [...queryKeys.organizations.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.organizations.all, 'detail', id] as const,
    members: (id: string) => [...queryKeys.organizations.all, 'members', id] as const,
  },

  // Teams
  teams: {
    all: ['teams'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.teams.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.teams.all, 'detail', id] as const,
    members: (id: string) => [...queryKeys.teams.all, 'members', id] as const,
    metrics: (id: string) => [...queryKeys.teams.all, 'metrics', id] as const,
    leaderboard: () => [...queryKeys.teams.all, 'leaderboard'] as const,
  },

  // Projects
  projects: {
    all: ['projects'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.projects.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.projects.all, 'detail', id] as const,
  },

  // Developers
  developers: {
    all: ['developers'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.developers.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.developers.all, 'detail', id] as const,
    leaderboard: (filters?: Record<string, unknown>) => [...queryKeys.developers.all, 'leaderboard', filters] as const,
  },

  // Scores
  scores: {
    all: ['scores'] as const,
    dqs: (developerId: string) => [...queryKeys.scores.all, 'dqs', developerId] as const,
    dqsHistory: (developerId: string) => [...queryKeys.scores.all, 'dqs', developerId, 'history'] as const,
    sqs: (projectId: string) => [...queryKeys.scores.all, 'sqs', projectId] as const,
    sqsHistory: (projectId: string) => [...queryKeys.scores.all, 'sqs', projectId, 'history'] as const,
  },

  // Commits
  commits: {
    all: ['commits'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.commits.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.commits.all, 'detail', id] as const,
    stats: (filters?: Record<string, unknown>) => [...queryKeys.commits.all, 'stats', filters] as const,
    heatmap: (filters?: Record<string, unknown>) => [...queryKeys.commits.all, 'heatmap', filters] as const,
  },

  // Reviews
  reviews: {
    all: ['reviews'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.reviews.all, 'list', filters] as const,
    pending: () => [...queryKeys.reviews.all, 'pending'] as const,
    stats: (developerId: string) => [...queryKeys.reviews.all, 'stats', developerId] as const,
    leaderboard: () => [...queryKeys.reviews.all, 'leaderboard'] as const,
  },

  // Sprints
  sprints: {
    all: ['sprints'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.sprints.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.sprints.all, 'detail', id] as const,
    report: (id: string) => [...queryKeys.sprints.all, 'report', id] as const,
  },

  // Goals
  goals: {
    all: ['goals'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.goals.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.goals.all, 'detail', id] as const,
    progress: (id: string) => [...queryKeys.goals.all, 'progress', id] as const,
  },

  // Alerts
  alerts: {
    all: ['alerts'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.alerts.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.alerts.all, 'detail', id] as const,
    preferences: () => [...queryKeys.alerts.all, 'preferences'] as const,
  },

  // Notifications
  notifications: {
    all: ['notifications'] as const,
    list: () => [...queryKeys.notifications.all, 'list'] as const,
    unreadCount: () => [...queryKeys.notifications.all, 'unreadCount'] as const,
  },

  // Debt
  debt: {
    all: ['debt'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.debt.all, 'list', filters] as const,
    hotspots: () => [...queryKeys.debt.all, 'hotspots'] as const,
    trends: () => [...queryKeys.debt.all, 'trends'] as const,
  },

  // Onboarding
  onboarding: {
    all: ['onboarding'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.onboarding.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.onboarding.all, 'detail', id] as const,
    checklist: (id: string) => [...queryKeys.onboarding.all, 'checklist', id] as const,
  },
}
