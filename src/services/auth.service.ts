import api, { setTokens, clearTokens } from './api'
import type { AuthResponse, LoginCredentials, RegisterCredentials, User } from '@/types'

// The backend wraps auth responses as { success, data: { user, tokens } }
// The axios response interceptor in api.ts already unwraps to the inner `data`,
// so here we treat response.data as AuthResponse directly.

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/login', credentials)
    const payload: any = response.data || {}
    const tokens = payload.tokens || {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
    }
    if (!tokens?.accessToken || !tokens?.refreshToken) {
      throw new Error('Invalid auth response')
    }
    setTokens(tokens.accessToken, tokens.refreshToken)
    return payload
  },

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/register', credentials)
    const payload: any = response.data || {}
    const tokens = payload.tokens || {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
    }
    if (!tokens?.accessToken || !tokens?.refreshToken) {
      throw new Error('Invalid auth response')
    }
    setTokens(tokens.accessToken, tokens.refreshToken)
    return payload
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout')
    } finally {
      clearTokens()
    }
  },

  async getCurrentUser(): Promise<User> {
    const response = await api.get<User>('/auth/me')
    return response.data
  },

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/refresh', { refreshToken })
    const payload: any = response.data || {}
    const tokens = payload.tokens || {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
    }
    if (!tokens?.accessToken || !tokens?.refreshToken) {
      throw new Error('Invalid auth response')
    }
    setTokens(tokens.accessToken, tokens.refreshToken)
    return payload
  },

  async getOrganizations(userId: string): Promise<any[]> {
    const response = await api.get('/auth/organizations')
    return response.data
  },

  async switchOrganization(organizationId: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/switch-organization', { organizationId })
    const payload: any = response.data || {}
    const tokens = payload.tokens || {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
    }
    if (!tokens?.accessToken || !tokens?.refreshToken) {
      throw new Error('Invalid auth response')
    }
    setTokens(tokens.accessToken, tokens.refreshToken)
    return payload
  },

  async forgotPassword(email: string): Promise<void> {
    await api.post('/auth/forgot-password', { email })
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await api.post('/auth/reset-password', { token, newPassword })
  },

  getGoogleAuthUrl(): string {
    return `${api.defaults.baseURL}/auth/google`
  },

  getGitHubAuthUrl(): string {
    return `${api.defaults.baseURL}/auth/github`
  },
}
