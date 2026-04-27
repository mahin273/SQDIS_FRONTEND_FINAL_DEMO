import { api } from './api'

export interface Developer {
  id: string
  name: string
  email: string
  avatarUrl?: string
  role: string
  joinedAt: string
  dqs: number
  dqsTrend: number
  totalCommits: number
  bugsFixes: number
  reviewsCompleted: number
  teams: { id: string; name: string; role: string; joinedAt?: string }[]
}

export interface LeaderboardEntry {
  id: string
  rank: number
  name: string
  avatarUrl?: string
  dqs: number
  commits: number
  bugFixes: number
  coverage: number
  churn: number
  trend: number
}

export interface DeveloperStats {
  totalReviews: number
  avgTurnaround: string
  approvalRate: number
  commentsPerReview: number
}

export interface ReviewStats {
  totalReviews: number
  approvalRate: number
  avgTurnaroundMinutes: number
  turnaroundDistribution: {
    FAST: number
    NORMAL: number
    SLOW: number
  }
}

export interface ReviewActivityData {
  date: string
  reviewCount: number
  avgTurnaroundMinutes: number
}

export interface ScoreBreakdown {
  feature: string
  value: number
  contribution: number
}

export const developersService = {
  async getDqs(id: string) {
    const response = await api.get(`/scores/dqs/${id}`)
    return response.data
  },

  async getDqsHistory(id: string, params?: { startDate?: string; endDate?: string; granularity?: string }) {
    const response = await api.get(`/scores/dqs/${id}/history`, { params })
    return response.data
  },

  async getDqsExplanation(id: string) {
    const response = await api.get(`/scores/dqs/${id}/explain`)
    return response.data
  },

  // Backwards-compatible helpers used by pages
  async getById(id: string) {
    return this.getDqs(id)
  },

  async getScoreHistory(id: string, days = 30) {
    return this.getDqsHistory(id, { /* backend will default range if not provided */ })
  },

  async getCommitHistory(id: string, days = 7) {
    const response = await api.get('/commits', { params: { developerId: id, limit: 100 } })
    return response.data
  },

  async getRecentCommits(id: string, limit = 10) {
    const response = await api.get('/commits', { params: { developerId: id, limit } })
    return response.data
  },

  async getLeaderboard(params?: { period?: string; sortBy?: string; sortOrder?: string; teamId?: string }) {
    const response = await api.get('/leaderboard', { params })
    return response.data
  },

  async getTeamLeaderboard(params?: { period?: string }) {
    const response = await api.get('/leaderboard/teams', { params })
    return response.data
  },

  async getReviewStats(developerId: string) {
    const response = await api.get(`/reviews/stats/${developerId}`)
    return response.data
  },

  async getReviewActivityTrend(developerId: string, days = 30) {
    const response = await api.get('/reviews/activity-trend', { params: { days } })
    return response.data
  },
}
