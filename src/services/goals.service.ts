import api from './api'

export interface GoalFilters {
  status?: string
  teamId?: string
  ownerId?: string
  metricType?: string
  projectId?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export interface CreateGoalDto {
  name: string
  description?: string
  metricType: string
  targetValue: number
  operator: string
  startDate: string
  endDate: string
  teamId?: string
  projectId?: string
  templateId?: string
  keyResults?: CreateKeyResultDto[]
}

export interface CreateKeyResultDto {
  description: string
  targetValue: number
  weight?: number
}

export interface UpdateKeyResultDto {
  description?: string
  targetValue?: number
  currentValue?: number
  weight?: number
}

export interface CreateGoalTemplateDto {
  name: string
  metricType: string
  targetValue: number
  operator: string
  durationDays: number
}

export interface GoalHistoryFilters {
  teamId?: string
  ownerId?: string
  metricType?: string
  wasAchieved?: boolean
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export const goalsService = {
  // ==================== GOAL CRUD ====================
  
  async getAll(filters?: GoalFilters) {
    const params = new URLSearchParams()
    if (filters?.status) params.append('status', filters.status)
    if (filters?.teamId) params.append('teamId', filters.teamId)
    if (filters?.ownerId) params.append('ownerId', filters.ownerId)
    if (filters?.metricType) params.append('metricType', filters.metricType)
    if (filters?.projectId) params.append('projectId', filters.projectId)
    if (filters?.page) params.append('page', filters.page.toString())
    if (filters?.limit) params.append('limit', filters.limit.toString())
    
    const response = await api.get(`/goals?${params.toString()}`)
    return response.data
  },

  async getDashboard(filters?: GoalFilters) {
    const params = new URLSearchParams()
    if (filters?.status) params.append('status', filters.status)
    if (filters?.teamId) params.append('teamId', filters.teamId)
    if (filters?.metricType) params.append('metricType', filters.metricType)
    if (filters?.ownerId) params.append('ownerId', filters.ownerId)
    
    const response = await api.get(`/goals/dashboard?${params.toString()}`)
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/goals/${id}`)
    return response.data
  },

  async create(data: CreateGoalDto) {
    const response = await api.post('/goals', data)
    return response.data
  },

  async update(id: string, data: Partial<CreateGoalDto>) {
    const response = await api.patch(`/goals/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete(`/goals/${id}`)
    return response.data
  },

  async getProgress(id: string) {
    const response = await api.get(`/goals/${id}/progress`)
    return response.data
  },

  // ==================== KEY RESULTS ====================

  async addKeyResult(goalId: string, data: CreateKeyResultDto) {
    const response = await api.post(`/goals/${goalId}/key-results`, data)
    return response.data
  },

  async updateKeyResult(goalId: string, keyResultId: string, data: UpdateKeyResultDto) {
    const response = await api.patch(`/goals/${goalId}/key-results/${keyResultId}`, data)
    return response.data
  },

  async deleteKeyResult(goalId: string, keyResultId: string) {
    const response = await api.delete(`/goals/${goalId}/key-results/${keyResultId}`)
    return response.data
  },

  async getOKRSummary(goalId: string) {
    const response = await api.get(`/goals/${goalId}/okr-summary`)
    return response.data
  },

  // ==================== TEMPLATES ====================

  async getTemplates() {
    const response = await api.get('/goals/templates')
    return response.data
  },

  async getTemplate(id: string) {
    const response = await api.get(`/goals/templates/${id}`)
    return response.data
  },

  async createTemplate(data: CreateGoalTemplateDto) {
    const response = await api.post('/goals/templates', data)
    return response.data
  },

  async updateTemplate(id: string, data: Partial<CreateGoalTemplateDto>) {
    const response = await api.patch(`/goals/templates/${id}`, data)
    return response.data
  },

  async deleteTemplate(id: string) {
    const response = await api.delete(`/goals/templates/${id}`)
    return response.data
  },

  // ==================== HISTORY & ANALYTICS ====================

  async getHistory(filters?: GoalFilters) {
    const params = new URLSearchParams()
    if (filters?.teamId) params.append('teamId', filters.teamId)
    if (filters?.page) params.append('page', filters.page.toString())
    if (filters?.limit) params.append('limit', filters.limit.toString())
    
    const response = await api.get(`/goals/history?${params.toString()}`)
    return response.data
  },

  async getSnapshots(filters?: GoalHistoryFilters) {
    const params = new URLSearchParams()
    if (filters?.teamId) params.append('teamId', filters.teamId)
    if (filters?.ownerId) params.append('ownerId', filters.ownerId)
    if (filters?.metricType) params.append('metricType', filters.metricType)
    if (filters?.wasAchieved !== undefined) params.append('wasAchieved', filters.wasAchieved.toString())
    if (filters?.startDate) params.append('startDate', filters.startDate)
    if (filters?.endDate) params.append('endDate', filters.endDate)
    if (filters?.page) params.append('page', filters.page.toString())
    if (filters?.limit) params.append('limit', filters.limit.toString())
    
    const response = await api.get(`/goals/snapshots?${params.toString()}`)
    return response.data
  },

  async getAchievementRate(teamId?: string, periodMonths?: number) {
    const params = new URLSearchParams()
    if (teamId) params.append('teamId', teamId)
    if (periodMonths) params.append('periodMonths', periodMonths.toString())
    
    const response = await api.get(`/goals/achievement-rate?${params.toString()}`)
    return response.data
  },

  async getTeamComparison(startDate?: string, endDate?: string) {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    
    const response = await api.get(`/goals/team-comparison?${params.toString()}`)
    return response.data
  },

  async getHistoryForReports(options?: {
    teamId?: string
    startDate?: string
    endDate?: string
    includeTeamComparison?: boolean
  }) {
    const params = new URLSearchParams()
    if (options?.teamId) params.append('teamId', options.teamId)
    if (options?.startDate) params.append('startDate', options.startDate)
    if (options?.endDate) params.append('endDate', options.endDate)
    if (options?.includeTeamComparison !== undefined) {
      params.append('includeTeamComparison', options.includeTeamComparison.toString())
    }
    
    const response = await api.get(`/goals/reports/history?${params.toString()}`)
    return response.data
  },

  async snapshotGoal(goalId: string) {
    const response = await api.post(`/goals/${goalId}/snapshot`)
    return response.data
  },

  // ==================== ACHIEVEMENTS ====================

  async getAchievements(page = 1, limit = 20) {
    const response = await api.get(`/goals/achievements?page=${page}&limit=${limit}`)
    return response.data
  },
}
