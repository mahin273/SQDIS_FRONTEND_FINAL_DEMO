import api from './api'

export const projectsService = {
  async getAll(params: { organizationId: string }) {
    const response = await api.get('/projects', { params })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/projects/${id}`)
    return response.data
  },

  async getMetrics(id: string) {
    const response = await api.get(`/projects/${id}/metrics`)
    return response.data
  },

  async getTechnicalDebt(id: string) {
    const response = await api.get(`/projects/${id}/debt`)
    return response.data
  },

  async create(data: { name: string; description?: string }) {
    const response = await api.post('/projects', data)
    return response.data
  },

  async update(id: string, data: { name?: string; description?: string }) {
    const response = await api.patch(`/projects/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete(`/projects/${id}`)
    return response.data
  },

  async assignRepository(projectId: string, repositoryId: string) {
    const response = await api.post(`/projects/${projectId}/repositories`, { repositoryId })
    return response.data
  },

  async removeRepository(projectId: string, repositoryId: string) {
    const response = await api.delete(`/projects/${projectId}/repositories/${repositoryId}`)
    return response.data
  },

  async assignTeam(projectId: string, teamId: string) {
    const response = await api.post(`/projects/${projectId}/teams`, { teamId })
    return response.data
  },

  async removeTeam(projectId: string, teamId: string) {
    const response = await api.delete(`/projects/${projectId}/teams/${teamId}`)
    return response.data
  },
}
