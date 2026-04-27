import api from './api'

export interface DashboardStats {
  totalRepositories: number
  totalTeams: number
  totalDevelopers: number
  totalProjects: number
  totalCommits: number
  bugFixCommits: number
  avgCoverage: number
  avgSQS: number
  riskyModulesCount: number
}

export interface TrendData {
  date: string
  value: number
}

export interface TopRepository {
  id: string
  name: string
  fullName: string
  sqs: number
  coverage: number
  commits: number
}

export interface TopDeveloper {
  id: string
  name: string
  email: string
  avatarUrl?: string
  dqs: number
  commits: number
}

export interface TopTeam {
  id: string
  name: string
  avgDqs: number
  memberCount: number
}

export interface RecentActivity {
  id: string
  type: string
  message: string
  author: string
  authorAvatar?: string
  repository: string
  classification?: string
  timestamp: string
}

export interface Alert {
  id: string
  type: 'risky_module' | 'low_score'
  severity: 'high' | 'warning'
  title: string
  description: string
  timestamp: string
}

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const response = await api.get('/dashboard/stats')
    return response.data
  },

  async getSQSTrend(days: number = 30): Promise<TrendData[]> {
    const response = await api.get('/dashboard/sqs-trend', { params: { days } })
    return response.data
  },

  async getCommitTrend(days: number = 30): Promise<TrendData[]> {
    const response = await api.get('/dashboard/commit-trend', { params: { days } })
    return response.data
  },

  async getTopRepositories(limit: number = 5): Promise<TopRepository[]> {
    const response = await api.get('/dashboard/top-repositories', { params: { limit } })
    return response.data
  },

  async getBottomRepositories(limit: number = 5): Promise<TopRepository[]> {
    const response = await api.get('/dashboard/bottom-repositories', { params: { limit } })
    return response.data
  },

  async getTopDevelopers(limit: number = 5): Promise<TopDeveloper[]> {
    const response = await api.get('/dashboard/top-developers', { params: { limit } })
    return response.data
  },

  async getTopTeams(limit: number = 5): Promise<TopTeam[]> {
    const response = await api.get('/dashboard/top-teams', { params: { limit } })
    return response.data
  },

  async getRecentActivity(limit: number = 10): Promise<RecentActivity[]> {
    const response = await api.get('/dashboard/recent-activity', { params: { limit } })
    return response.data
  },

  async getAlerts(): Promise<Alert[]> {
    const response = await api.get('/dashboard/alerts')
    return response.data
  },
}
