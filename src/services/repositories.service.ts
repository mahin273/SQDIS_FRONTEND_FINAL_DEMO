import { api } from './api'
import type { Repository } from '@/types'

export const repositoriesService = {
  async getAll() {
    const response = await api.get('/github/repositories')
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/github/repositories/${id}`)
    return response.data
  },

  async enable(id: string) {
    const response = await api.post(`/github/repositories/${id}/enable`)
    return response.data
  },

  async disable(id: string) {
    const response = await api.post(`/github/repositories/${id}/disable`)
    return response.data
  },

  async sync(id: string) {
    const response = await api.post(`/github/repositories/${id}/sync`)
    return response.data
  },

  async syncAll() {
    const response = await api.post('/github/sync')
    return response.data
  },
}
