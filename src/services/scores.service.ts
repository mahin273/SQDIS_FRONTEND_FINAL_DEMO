import api from './api'

export const scoresService = {
  async getDQS(developerId: string) {
    const response = await api.get(`/scores/dqs/${developerId}`)
    return response.data
  },

  async getDQSHistory(developerId: string, params?: { startDate?: string; endDate?: string; granularity?: string }) {
    const response = await api.get(`/scores/dqs/${developerId}/history`, { params })
    return response.data
  },

  async getDQSExplanation(developerId: string) {
    const response = await api.get(`/scores/dqs/${developerId}/explain`)
    return response.data
  },

  async getSQS(projectId: string) {
    const response = await api.get(`/scores/sqs/${projectId}`)
    return response.data
  },

  async getSQSHistory(projectId: string, params?: { startDate?: string; endDate?: string; granularity?: string }) {
    const response = await api.get(`/scores/sqs/${projectId}/history`, { params })
    return response.data
  },

  async getRiskyModules(projectId: string) {
    const response = await api.get(`/scores/sqs/${projectId}/risks`)
    return response.data
  },

  async triggerRecalculation(type: 'dqs' | 'sqs', entityId: string) {
    const response = await api.post('/scores/recalculate', { type, entityId })
    return response.data
  },

  // Convenience helpers used by dashboard/pages
  async getMyScore() {
    const response = await api.get('/scores/me')
    return response.data
  },

  async getLeaderboard(params: { organizationId: string; metric?: string; limit?: number }) {
    const response = await api.get('/teams/leaderboard', { params })
    return response.data
  },
}
