import api from './api'

export interface AlertFilters {
  type?: string
  severity?: string
  status?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export const alertsService = {
  async getAll(filters?: AlertFilters) {
    const params = new URLSearchParams()
    if (filters?.type) params.append('type', filters.type)
    if (filters?.severity) params.append('severity', filters.severity)
    if (filters?.status) params.append('status', filters.status)
    if (filters?.startDate) params.append('startDate', filters.startDate)
    if (filters?.endDate) params.append('endDate', filters.endDate)
    if (filters?.page) params.append('page', filters.page.toString())
    if (filters?.limit) params.append('limit', filters.limit.toString())

    const response = await api.get(`/alerts?${params.toString()}`)
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/alerts/${id}`)
    return response.data
  },

  async acknowledge(id: string) {
    const response = await api.post(`/alerts/${id}/acknowledge`, {})
    return response.data
  },

  async resolve(id: string, resolutionNotes?: string) {
    const response = await api.post(`/alerts/${id}/resolve`, { resolutionNotes })
    return response.data
  },

  async getPreferences() {
    const response = await api.get('/alerts/preferences')
    return response.data
  },

  async updatePreferences(preferences: any) {
    const response = await api.patch('/alerts/preferences', preferences)
    return response.data
  },

  // Threshold Configuration
  async getAllThresholdConfigs() {
    const response = await api.get('/alerts/thresholds')
    return response.data
  },

  async getThresholdConfig(alertType: string) {
    const response = await api.get(`/alerts/thresholds/${alertType}`)
    return response.data
  },

  async upsertThresholdConfig(config: any) {
    const response = await api.post('/alerts/thresholds', config)
    return response.data
  },

  async updateThresholdConfig(alertType: string, config: any) {
    const response = await api.patch(`/alerts/thresholds/${alertType}`, config)
    return response.data
  },

  async resetAllThresholdConfigs() {
    const response = await api.delete('/alerts/thresholds')
    return response.data
  },

  async resetThresholdConfig(alertType: string) {
    const response = await api.delete(`/alerts/thresholds/${alertType}`)
    return response.data
  },
}
