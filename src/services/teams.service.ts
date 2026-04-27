import api from './api'

export const teamsService = {
  async getAll(params?: { organizationId?: string; includeInactive?: boolean }) {
    const response = await api.get('/teams', { params })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/teams/${id}`)
    return response.data
  },

  async create(data: { name: string; description?: string }) {
    const response = await api.post('/teams', data)
    return response.data
  },

  async update(id: string, data: { name?: string; description?: string; leadId?: string }) {
    const response = await api.patch(`/teams/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    await api.delete(`/teams/${id}`)
  },

  async getMembers(teamId: string) {
    const response = await api.get(`/teams/${teamId}/members`)
    return response.data
  },

  async addMember(teamId: string, userId: string) {
    const response = await api.post(`/teams/${teamId}/members`, { userId })
    return response.data
  },

  async removeMember(teamId: string, memberId: string) {
    await api.delete(`/teams/${teamId}/members/${memberId}`)
  },

  async getMetrics(teamId: string) {
    const response = await api.get(`/teams/${teamId}/metrics`)
    return response.data
  },

  async getLeaderboard(params: { projectId?: string }) {
    const response = await api.get('/teams/leaderboard', { params })
    return response.data
  },

  async assignLead(teamId: string, userId: string) {
    const response = await api.patch(`/teams/${teamId}/lead`, { userId })
    return response.data
  },
}
