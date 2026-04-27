import { api } from './api'

export interface DebtItem {
  id: string
  marker: 'TODO' | 'FIXME' | 'HACK' | 'XXX'
  content: string
  filePath: string
  lineNumber: number
  status: 'OPEN' | 'RESOLVED'
  createdAt: string
  resolvedAt?: string
  creatorId?: string
  creatorName?: string
  resolverId?: string
  resolverName?: string
  repositoryId: string
  repositoryName: string
}

export interface HotSpot {
  filePath: string
  debtCount: number
  weightedScore: number
  markers: { marker: string; count: number }[]
}

export interface DebtTrend {
  date: string
  value: number
  introduced: number
  resolved: number
}

export interface DeveloperAttribution {
  developerId: string
  developerName: string
  avatarUrl?: string
  introduced: number
  resolved: number
  netDebt: number
}

export interface DebtRecommendation {
  id: string
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  title: string
  description: string
  filePath?: string
  estimatedEffort: string
}

export interface DebtFilters {
  marker?: string
  status?: string
  repositoryId?: string
  page?: number
  limit?: number
}

export const debtService = {
  async getAll(filters?: DebtFilters) {
    const params = new URLSearchParams()
    if (filters?.marker) params.append('marker', filters.marker)
    if (filters?.status) params.append('status', filters.status)
    if (filters?.repositoryId) params.append('repositoryId', filters.repositoryId)
    if (filters?.page) params.append('page', String(filters.page))
    if (filters?.limit) params.append('limit', String(filters.limit))
    const query = params.toString()
    const response = await api.get(`/debt${query ? `?${query}` : ''}`)
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/debt/${id}`)
    return response.data
  },

  async getHotSpots(repositoryId?: string) {
    const params = repositoryId ? `?repositoryId=${repositoryId}` : ''
    const response = await api.get(`/debt/hotspots${params}`)
    return response.data
  },

  async getTrends(days = 30, repositoryId?: string, teamId?: string) {
    const params = new URLSearchParams()
    params.append('days', String(days))
    if (repositoryId) params.append('repositoryId', repositoryId)
    if (teamId) params.append('teamId', teamId)
    const response = await api.get(`/debt/trends?${params.toString()}`)
    return response.data
  },

  async getRecommendations(repositoryId?: string, limit = 10) {
    const params = new URLSearchParams()
    if (repositoryId) params.append('repositoryId', repositoryId)
    params.append('limit', String(limit))
    const response = await api.get(`/debt/recommendations?${params.toString()}`)
    return response.data
  },

  async getAttribution() {
    const response = await api.get('/debt/attribution')
    return response.data
  },

  async getModuleScores(repositoryId?: string, threshold = 10) {
    const params = new URLSearchParams()
    if (repositoryId) params.append('repositoryId', repositoryId)
    params.append('threshold', String(threshold))
    const response = await api.get(`/debt/modules?${params.toString()}`)
    return response.data
  },
}
