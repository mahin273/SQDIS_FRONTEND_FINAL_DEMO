import api from './api'
import type { Organization, OrganizationMember, PaginatedResponse, Invitation } from '@/types'

export interface CreateOrganizationDto {
  name: string
}

export interface UpdateOrganizationDto {
  name?: string
}

export interface InviteMemberDto {
  email: string
  role?: 'OWNER' | 'ADMIN' | 'TEAM_LEAD' | 'DEVELOPER'
}

export const organizationService = {
  // Organizations list is derived from /auth/me memberships in the backend,
  // but we keep this helper for convenience if a dedicated endpoint exists.
  async getMyOrganizations(): Promise<Organization[]> {
    const response = await api.get<{ memberships: any[] }>('/auth/me')
    console.log('[organizationService] /auth/me response:', response.data)
    // Map memberships to minimal Organization objects where possible
    const memberships = response.data.memberships ?? []
    console.log('[organizationService] Memberships:', memberships)
    const orgs = memberships.map((m: any) => ({
      id: m.organizationId,
      name: m.organizationName,
      slug: m.organizationSlug ?? '',
      role: m.role, // Include user's role in this organization
    })) as Organization[]
    console.log('[organizationService] Mapped organizations:', orgs)
    return orgs
  },

  async getById(id: string): Promise<Organization> {
    const response = await api.get<Organization>(`/organizations/${id}`)
    return response.data
  },

  async create(data: CreateOrganizationDto & { slug?: string }): Promise<Organization> {
    const payload = {
      ...data,
      slug:
        data.slug ||
        data.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, ''),
    }
    const response = await api.post<Organization>('/organizations', payload)
    return response.data
  },

  async update(id: string, data: UpdateOrganizationDto): Promise<Organization> {
    const response = await api.patch<Organization>(`/organizations/${id}`, data)
    return response.data
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/organizations/${id}`)
  },

  // Members
  async getMembers(orgId: string, page = 1, limit = 20): Promise<PaginatedResponse<OrganizationMember>> {
    const response = await api.get<PaginatedResponse<OrganizationMember>>(
      `/organizations/${orgId}/members`,
      { params: { page, limit } }
    )
    return response.data
  },

  async inviteMember(orgId: string, data: InviteMemberDto) {
    const response = await api.post(
      `/organizations/${orgId}/invite`,
      data
    )
    return response.data
  },

  async getInvitation(token: string): Promise<Invitation> {
    const response = await api.get<Invitation>(`/organizations/invitations/${token}`)
    return response.data
  },

  async acceptInvitation(token: string): Promise<OrganizationMember> {
    const response = await api.post<OrganizationMember>(`/organizations/invitations/${token}/accept`)
    return response.data
  },

  async updateMemberRole(orgId: string, userId: string, role: string): Promise<OrganizationMember> {
    const response = await api.patch<OrganizationMember>(
      `/organizations/${orgId}/members/${userId}`,
      { role }
    )
    return response.data
  },

  async removeMember(orgId: string, userId: string): Promise<void> {
    await api.delete(`/organizations/${orgId}/members/${userId}`)
  },
}
