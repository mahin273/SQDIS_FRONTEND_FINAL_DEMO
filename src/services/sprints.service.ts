import api from './api'

export interface VelocityTrend {
  sprints: Array<{
    sprintId: string
    sprintName: string
    totalCommits: number
    featureCommits: number
    avgDQS: number
    startDate: string
    endDate: string
  }>
  avgVelocity: number
  velocityTrend: 'increasing' | 'decreasing' | 'stable'
  predictedNextVelocity: number
}

export interface BurndownData {
  sprintId: string
  totalWork: number
  completedWork: number
  remainingWork: number
  burndownData: Array<{
    date: string
    idealRemaining: number
    actualRemaining: number
    completed: number
  }>
  projectedCompletion: string | null
  isOnTrack: boolean
}

export interface SprintHealth {
  sprintId: string
  overallHealth: 'healthy' | 'at_risk' | 'critical'
  healthScore: number
  indicators: {
    bugIntroductionRate: { value: number; status: 'good' | 'warning' | 'critical' }
    dqsTrend: { value: number; status: 'good' | 'warning' | 'critical' }
    reviewTurnaround: { value: number; status: 'good' | 'warning' | 'critical' }
    codeChurn: { value: number; status: 'good' | 'warning' | 'critical' }
    commitFrequency: { value: number; status: 'good' | 'warning' | 'critical' }
  }
  recommendations: string[]
}

export interface DeveloperContribution {
  developerId: string
  developerName: string
  avatarUrl: string | null
  totalCommits: number
  featureCommits: number
  bugfixCommits: number
  reviewsGiven: number
  reviewsReceived: number
  avgDQS: number
  linesAdded: number
  linesDeleted: number
}

export interface SprintContributions {
  sprintId: string
  contributions: DeveloperContribution[]
  totalCommits: number
  totalReviews: number
}

export interface SprintGoal {
  id: string
  sprintId: string
  title: string
  description?: string
  metricType: string
  targetValue: number
  currentValue: number
  progress: number
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'ACHIEVED' | 'FAILED'
}

export interface SprintRetrospective {
  id: string
  sprintId: string
  wentWell: string[]
  needsImprovement: string[]
  actionItems: string[]
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface SprintCarryOver {
  id: string
  fromSprintId: string
  fromSprintName: string
  toSprintId: string
  toSprintName: string
  description: string
  reason?: string
  createdAt: string
}

export interface SprintTimeline {
  sprints: Array<{
    id: string
    name: string
    teamId: string
    teamName: string
    startDate: string
    endDate: string
    status: 'planned' | 'active' | 'completed'
    progress: number
    avgDQS: number
  }>
  teams: Array<{ id: string; name: string; color: string }>
  dateRange: { start: string; end: string }
}

export const sprintsService = {
  async getAll(params?: { teamId?: string; isActive?: boolean }) {
    const response = await api.get('/sprints', {
      params,
    })
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/sprints/${id}`)
    return response.data
  },

  async create(data: {
    organizationId: string
    teamId: string
    name: string
    startDate: string
    endDate: string
  }) {
    const response = await api.post('/sprints', data)
    return response.data
  },

  async update(id: string, data: { name?: string; endDate?: string; isActive?: boolean }) {
    const response = await api.patch(`/sprints/${id}`, data)
    return response.data
  },

  async delete(id: string) {
    const response = await api.delete(`/sprints/${id}`)
    return response.data
  },

  async getReport(id: string) {
    const response = await api.get(`/sprints/${id}/report`)
    return response.data
  },

  async exportPdf(id: string) {
    const response = await api.get(`/sprints/${id}/export/pdf`, {
      responseType: 'blob',
    })
    return response.data
  },

  async exportCsv(id: string) {
    const response = await api.get(`/sprints/${id}/export/csv`, {
      responseType: 'blob',
    })
    return response.data
  },

  async triggerAutoGeneration() {
    const response = await api.post('/sprints/auto-generate')
    return response.data
  },

  async compare(sprintIds: string[]) {
    const response = await api.get('/sprints/compare', {
      params: { sprintIds: sprintIds.join(',') },
    })
    return response.data
  },

  // ==================== NEW ANALYTICS ENDPOINTS ====================

  async getVelocityTrend(teamId?: string, limit = 10): Promise<VelocityTrend> {
    const response = await api.get('/sprints/analytics/velocity', {
      params: { teamId, limit },
    })
    return response.data
  },

  async getTimeline(months = 3): Promise<SprintTimeline> {
    const response = await api.get('/sprints/analytics/timeline', {
      params: { months },
    })
    return response.data
  },

  async getBurndown(id: string): Promise<BurndownData> {
    const response = await api.get(`/sprints/${id}/burndown`)
    return response.data
  },

  async getHealth(id: string): Promise<SprintHealth> {
    const response = await api.get(`/sprints/${id}/health`)
    return response.data
  },

  async getContributions(id: string): Promise<SprintContributions> {
    const response = await api.get(`/sprints/${id}/contributions`)
    return response.data
  },

  // ==================== GOALS ====================

  async createGoal(sprintId: string, data: { title: string; description?: string; metricType: string; targetValue: number }) {
    const response = await api.post(`/sprints/${sprintId}/goals`, data)
    return response.data
  },

  async getGoals(sprintId: string): Promise<SprintGoal[]> {
    const response = await api.get(`/sprints/${sprintId}/goals`)
    return response.data
  },

  async deleteGoal(goalId: string) {
    const response = await api.delete(`/sprints/goals/${goalId}`)
    return response.data
  },

  // ==================== RETROSPECTIVES ====================

  async upsertRetrospective(sprintId: string, data: { wentWell?: string[]; needsImprovement?: string[]; actionItems?: string[]; notes?: string }): Promise<SprintRetrospective> {
    const response = await api.put(`/sprints/${sprintId}/retrospective`, data)
    return response.data
  },

  async getRetrospective(sprintId: string): Promise<SprintRetrospective | null> {
    const response = await api.get(`/sprints/${sprintId}/retrospective`)
    return response.data
  },

  // ==================== CARRY-OVERS ====================

  async createCarryOver(fromSprintId: string, data: { toSprintId: string; description: string; reason?: string }) {
    const response = await api.post(`/sprints/${fromSprintId}/carry-overs`, data)
    return response.data
  },

  async getCarryOvers(sprintId: string): Promise<{ carriedOut: SprintCarryOver[]; carriedIn: SprintCarryOver[] }> {
    const response = await api.get(`/sprints/${sprintId}/carry-overs`)
    return response.data
  },

  async deleteCarryOver(carryOverId: string) {
    const response = await api.delete(`/sprints/carry-overs/${carryOverId}`)
    return response.data
  },
}
