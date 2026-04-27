import api from './api'

export const commitsService = {
  async getAll(params: {
    organizationId?: string
    repositoryId?: string
    developerId?: string
    classification?: string
    startDate?: string
    endDate?: string
    anomalyOnly?: boolean
    page?: number
    limit?: number
  }) {
    const response = await api.get('/commits', { params })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/commits/${id}`)
    return response.data
  },

  async getStats(params: {
    organizationId?: string
    repositoryId?: string
    teamId?: string
    startDate?: string
    endDate?: string
    groupBy?: 'day' | 'week' | 'month'
  }) {
    const response = await api.get('/commits/stats', { params })
    return response.data
  },

  async getHeatmap(params: {
    repositoryId: string
    startDate?: string
    endDate?: string
  }) {
    const response = await api.get('/commits/heatmap', { params })
    return response.data
  },
}
