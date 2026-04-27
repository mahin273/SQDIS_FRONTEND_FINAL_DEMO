import { api } from './api'

export interface GitHubConnectionStatus {
  isConnected: boolean
  scopes: string[]
  connectedAt: string | null
  enabledRepositoriesCount: number
}

export interface GitHubConnection {
  id: string
  organizationId: string
  scopes: string[]
  connectedAt: string
}

export interface Repository {
  id: string
  githubId: number
  name: string
  fullName: string
  isEnabled: boolean
  lastSyncAt: string | null
}

export interface ValidatePATResult {
  valid: boolean
  scopes: string[]
}

interface GitHubStatusOptions {
  forceRefresh?: boolean
}

let cachedStatus: GitHubConnectionStatus | null = null
let cachedStatusAt = 0
let inFlightStatusRequest: Promise<GitHubConnectionStatus> | null = null

const STATUS_CACHE_TTL_MS = 5000

export const githubService = {
  async getStatus(options?: GitHubStatusOptions): Promise<GitHubConnectionStatus> {
    const forceRefresh = options?.forceRefresh ?? false
    const now = Date.now()

    if (!forceRefresh && cachedStatus && now - cachedStatusAt < STATUS_CACHE_TTL_MS) {
      return cachedStatus
    }

    if (!forceRefresh && inFlightStatusRequest) {
      return inFlightStatusRequest
    }

    inFlightStatusRequest = api
      .get('/github/status')
      .then((response) => {
        cachedStatus = response.data
        cachedStatusAt = Date.now()
        return response.data
      })
      .finally(() => {
        inFlightStatusRequest = null
      })

    return inFlightStatusRequest
  },

  async validatePAT(pat: string): Promise<ValidatePATResult> {
    const response = await api.post('/github/validate', { pat })
    return response.data
  },

  async connect(pat: string): Promise<GitHubConnection> {
    const response = await api.post('/github/connect', { pat })
    cachedStatus = null
    cachedStatusAt = 0
    return response.data
  },

  async disconnect(): Promise<void> {
    await api.delete('/github/disconnect')
    cachedStatus = null
    cachedStatusAt = 0
  },

  async getRepositories(): Promise<Repository[]> {
    const response = await api.get('/github/repositories')
    return response.data
  },

  async enableRepository(repoId: string, data: { githubId: number; name: string; fullName: string }): Promise<Repository> {
    const response = await api.post(`/github/repositories/${repoId}/enable`, data)
    return response.data
  },

  async disableRepository(repoId: string): Promise<void> {
    await api.delete(`/github/repositories/${repoId}/disable`)
  },

  async triggerBackfill(repoId: string, days?: number): Promise<{ commitsQueued: number; startDate: string; endDate: string }> {
    const response = await api.post(`/github/repositories/${repoId}/backfill`, null, {
      params: days ? { days } : undefined
    })
    return response.data
  },

  async getBackfillStatus(repoId: string): Promise<{ status: string; progress?: number }> {
    const response = await api.get(`/github/repositories/${repoId}/backfill/status`)
    return response.data
  },
}
