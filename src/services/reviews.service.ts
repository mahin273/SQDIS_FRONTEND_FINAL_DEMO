import api from './api'

export interface ReviewFilters {
  state?: string
  turnaroundClass?: string
  repositoryId?: string
  viewType?: 'all' | 'my_reviews' | 'reviews_on_my_prs' | 'team'
  teamId?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export const reviewsService = {
  async getAll(params?: ReviewFilters) {
    const searchParams = new URLSearchParams()
    if (params?.state) searchParams.append('state', params.state)
    if (params?.turnaroundClass) searchParams.append('turnaroundClass', params.turnaroundClass)
    if (params?.repositoryId) searchParams.append('repositoryId', params.repositoryId)
    if (params?.viewType) searchParams.append('viewType', params.viewType)
    if (params?.teamId) searchParams.append('teamId', params.teamId)
    if (params?.startDate) searchParams.append('startDate', params.startDate)
    if (params?.endDate) searchParams.append('endDate', params.endDate)
    if (params?.page) searchParams.append('page', params.page.toString())
    if (params?.limit) searchParams.append('limit', params.limit.toString())

    const response = await api.get(`/reviews?${searchParams.toString()}`)
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/reviews/${id}`)
    return response.data
  },

  async getPending() {
    const response = await api.get('/reviews/pending')
    return response.data
  },

  async getLeaderboard(limit = 10) {
    const response = await api.get(`/reviews/leaderboard?limit=${limit}`)
    return response.data
  },

  async getAnalytics(startDate?: string, endDate?: string) {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const response = await api.get(`/reviews/analytics?${params.toString()}`)
    return response.data
  },

  async getQualityMetrics(startDate?: string, endDate?: string) {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const response = await api.get(`/reviews/quality-metrics?${params.toString()}`)
    return response.data
  },

  async getActivityTrend(days = 30) {
    const response = await api.get(`/reviews/activity-trend?days=${days}`)
    return response.data
  },

  async getPeakTimes() {
    const response = await api.get('/reviews/peak-times')
    return response.data
  },

  async getRepositoriesWithReviews() {
    const response = await api.get('/reviews/repositories')
    return response.data
  },

  async exportReviews(params?: ReviewFilters) {
    const searchParams = new URLSearchParams()
    if (params?.state) searchParams.append('state', params.state)
    if (params?.turnaroundClass) searchParams.append('turnaroundClass', params.turnaroundClass)
    if (params?.repositoryId) searchParams.append('repositoryId', params.repositoryId)
    if (params?.viewType) searchParams.append('viewType', params.viewType)
    if (params?.startDate) searchParams.append('startDate', params.startDate)
    if (params?.endDate) searchParams.append('endDate', params.endDate)

    const response = await api.get(`/reviews/export?${searchParams.toString()}`, {
      responseType: 'blob',
    })
    return response.data
  },

  async getTeamDebt(teamId: string) {
    const response = await api.get(`/reviews/debt?teamId=${teamId}`)
    return response.data
  },

  async getDeveloperStats(developerId: string) {
    const response = await api.get(`/reviews/stats/${developerId}`)
    return response.data
  },
}