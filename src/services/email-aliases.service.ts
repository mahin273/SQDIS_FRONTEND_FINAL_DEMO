import { api } from './api'

export interface EmailAlias {
  id: string
  email: string
  source: 'MANUAL' | 'GITHUB' | 'GOOGLE'
  isVerified: boolean
  isPrimary: boolean
  addedAt: string
}

export const emailAliasesService = {
  async getAll() {
    const response = await api.get('/email-aliases')
    return response.data
  },

  async add(email: string) {
    const response = await api.post('/email-aliases', { email })
    return response.data
  },

  async resendVerification(id: string) {
    const response = await api.post(`/email-aliases/${id}/resend`)
    return response.data
  },

  async remove(id: string) {
    await api.delete(`/email-aliases/${id}`)
  },
}
