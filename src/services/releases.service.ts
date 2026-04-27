import api from './api'

export interface CreateReleaseDto {
  version: string
  name?: string
  description?: string
  targetDate: string
}

export const releasesService = {
  async getAll() {
    const response = await api.get('/releases')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/releases/${id}`)
    return response.data
  },

  async create(data: CreateReleaseDto) {
    const response = await api.post('/releases', data)
    return response.data
  },

  async update(id: string, data: Partial<CreateReleaseDto>) {
    const response = await api.patch(`/releases/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete(`/releases/${id}`)
    return response.data
  },

  async associateSprint(releaseId: string, sprintId: string) {
    const response = await api.post(`/releases/${releaseId}/sprints`, { sprintId })
    return response.data
  },

  async dissociateSprint(releaseId: string, sprintId: string) {
    const response = await api.delete(`/releases/${releaseId}/sprints/${sprintId}`)
    return response.data
  },

  async getReadiness(id: string) {
    const response = await api.get(`/releases/${id}/readiness`)
    return response.data
  },
}
