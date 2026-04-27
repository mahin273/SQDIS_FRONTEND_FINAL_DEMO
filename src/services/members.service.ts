import { api } from './api'

export interface OrganizationMember {
  id: string
  userId: string
  organizationId: string
  role: string
  user: {
    id: string
    name: string
    email: string
    avatarUrl?: string
    role: string
    createdAt: string
    updatedAt: string
  }
  joinedAt: string
}

export interface Invitation {
  id: string
  email: string
  role: string
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED'
  createdAt: string
  expiresAt: string
}

export interface UnmappedEmail {
  id: string
  email: string
  commitCount: number
  lastCommitAt: string
  suggestedUser?: {
    id: string
    name: string
    email: string
  }
}

export const membersService = {
  async getAll(organizationId: string, params?: { page?: number; limit?: number; role?: string; search?: string }) {
    const response = await api.get(`/organizations/${organizationId}/members`, {
      params,
    })
    return response.data
  },

  async updateRole(memberId: string, role: string) {
    const response = await api.patch(`/organizations/members/${memberId}`, { role })
    return response.data
  },

  async remove(memberId: string) {
    await api.delete(`/organizations/members/${memberId}`)
  },

  async getInvitations() {
    const response = await api.get('/organizations/invitations')
    return response.data
  },

  async createInvitation(data: { email: string; role: string }) {
    const response = await api.post('/organizations/invitations', data)
    return response.data
  },

  async resendInvitation(invitationId: string) {
    const response = await api.post(`/organizations/invitations/${invitationId}/resend`)
    return response.data
  },

  async revokeInvitation(invitationId: string) {
    await api.delete(`/organizations/invitations/${invitationId}`)
  },

  async getUnmappedEmails() {
    const response = await api.get('/admin/unmapped-emails')
    return response.data
  },

  async mapEmail(emailId: string, userId: string) {
    const response = await api.post(`/admin/unmapped-emails/${emailId}/map`, { userId })
    return response.data
  },

  async ignoreEmail(emailId: string) {
    const response = await api.post(`/admin/unmapped-emails/${emailId}/ignore`)
    return response.data
  },

  async assignEmail(emailId: string, userId: string) {
    const response = await api.post(`/admin/unmapped-emails/${emailId}/map`, { userId })
    return response.data
  },
}
