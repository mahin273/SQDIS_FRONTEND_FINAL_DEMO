import { api } from './api'

export interface OnboardingDeveloper {
  id: string
  user: {
    id: string
    name: string
    email: string
    avatarUrl?: string
  }
  team: {
    id: string
    name: string
  }
  mentor?: {
    id: string
    name: string
    email: string
    avatarUrl?: string
  }
  startDate: string
  endDate: string
  status: 'IN_PROGRESS' | 'COMPLETED' | 'AT_RISK'
  daysRemaining: number
  progress: number
  milestones: {
    id: string
    type: string
    achievedAt: string | null
    description: string
  }[]
  checklist: {
    id: string
    title: string
    description: string
    isCompleted: boolean
    completedAt: string | null
  }[]
  commitCount: number
  avgDqs: number
}

export interface OnboardingStats {
  inProgress: number
  atRisk: number
  completed: number
  withoutMentor: number
}

export interface OnboardingFilters {
  status?: string
  mentorId?: string
}

export const onboardingService = {
  async getAll(filters?: OnboardingFilters) {
    const params = new URLSearchParams()
    if (filters?.status) params.append('status', filters.status)
    if (filters?.mentorId) params.append('mentorId', filters.mentorId)
    const query = params.toString()
    const response = await api.get(`/onboarding${query ? `?${query}` : ''}`)
    return response.data
  },

  async getById(id: string) {
    const response = await api.get(`/onboarding/${id}`)
    return response.data
  },

  async getStats() {
    const response = await api.get('/onboarding/stats')
    return response.data
  },

  async create(data: {
    userId: string
    teamId: string
    mentorId?: string
    startDate: string
    endDate: string
    templateId?: string
  }) {
    const response = await api.post('/onboarding', data)
    return response.data
  },

  async assignMentor(id: string, mentorId: string) {
    const response = await api.patch(`/onboarding/${id}/mentor`, { mentorId })
    return response.data
  },

  async extend(id: string, data: { newEndDate: string; reason?: string }) {
    const response = await api.patch(`/onboarding/${id}/extend`, data)
    return response.data
  },

  async complete(id: string) {
    const response = await api.patch(`/onboarding/${id}/complete`)
    return response.data
  },

  async getChecklist(id: string) {
    const response = await api.get(`/onboarding/${id}/checklist`)
    return response.data
  },

  async updateChecklistItem(
    onboardingId: string,
    itemId: string,
    data: { completed: boolean }
  ) {
    const response = await api.patch(
      `/onboarding/${onboardingId}/checklist/${itemId}`,
      data
    )
    return response.data
  },

  async getTemplates() {
    const response = await api.get('/onboarding/templates')
    return response.data
  },

  async getVelocityComparison(filters?: {
    teamId?: string
    startDate?: string
    endDate?: string
  }) {
    const params = new URLSearchParams()
    if (filters?.teamId) params.append('teamId', filters.teamId)
    if (filters?.startDate) params.append('startDate', filters.startDate)
    if (filters?.endDate) params.append('endDate', filters.endDate)
    const query = params.toString()
    const response = await api.get(`/onboarding/velocity${query ? `?${query}` : ''}`)
    return response.data
  },

  async getAvailableMentors() {
    const response = await api.get('/onboarding/mentors/available')
    return response.data
  },
}
