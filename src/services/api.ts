import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import type { ApiError } from '@/types'

// Backend base URL - use relative path to go through Vite proxy in development
// This ensures requests work both in Docker and local development
const API_BASE_URL = '/api'

// Create axios instance
export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Token management
let accessToken: string | null = null
let refreshToken: string | null = null

// Organization context management
let currentOrganizationId: string | null = null

export function setCurrentOrganizationId(orgId: string | null) {
  currentOrganizationId = orgId
}

export function getCurrentOrganizationId(): string | null {
  // Try to get from memory first, then from localStorage
  if (!currentOrganizationId) {
    try {
      const stored = localStorage.getItem('organization-storage')
      if (stored) {
        const parsed = JSON.parse(stored)
        // Handle both possible structures
        currentOrganizationId =
          parsed?.state?.currentOrganization?.id ||
          parsed?.currentOrganization?.id ||
          null
        console.debug('Organization ID from storage:', currentOrganizationId)
      }
    } catch (e) {
      console.error('Failed to parse organization storage:', e)
    }
  }
  return currentOrganizationId
}

export function setTokens(access: string, refresh: string) {
  accessToken = access
  refreshToken = refresh
  localStorage.setItem('accessToken', access)
  localStorage.setItem('refreshToken', refresh)
}

export function getAccessToken(): string | null {
  if (!accessToken) {
    accessToken = localStorage.getItem('accessToken')
  }
  return accessToken
}

export function getRefreshToken(): string | null {
  if (!refreshToken) {
    refreshToken = localStorage.getItem('refreshToken')
  }
  return refreshToken
}

export function clearTokens() {
  accessToken = null
  refreshToken = null
  localStorage.removeItem('accessToken')
  localStorage.removeItem('refreshToken')
}

// Request interceptor - add auth token and organization context
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken()
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
      console.debug(`[API] Request to ${config.url} with auth token: ${token.substring(0, 20)}...`)
    } else {
      console.debug(`[API] Request to ${config.url} without auth token`)
    }

    // Add organization ID to requests - always try to get fresh from storage
    let orgId = currentOrganizationId
    if (!orgId) {
      try {
        const stored = localStorage.getItem('organization-storage')
        if (stored) {
          const parsed = JSON.parse(stored)
          orgId =
            parsed?.state?.currentOrganization?.id ||
            parsed?.currentOrganization?.id ||
            null
        }
      } catch {
        // Ignore parse errors
      }
    }

    if (orgId && config.headers) {
      config.headers['X-Organization-Id'] = orgId
      console.debug(`[API] Request to ${config.url} with X-Organization-Id: ${orgId}`)
    } else {
      console.debug(`[API] Request to ${config.url} without X-Organization-Id (orgId: ${orgId})`)
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - unwrap backend `{ success, data }` shape and handle token refresh
api.interceptors.response.use(
  (response) => {
    const raw = response.data as any
    // If backend uses the standard { success, data } format, unwrap it
    if (raw && typeof raw === 'object' && 'data' in raw && 'success' in raw) {
      return { ...response, data: raw.data }
    }
    return response
  },
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    // Handle 401 Unauthorized - try to refresh token
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      const refresh = getRefreshToken()
      if (refresh) {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken: refresh,
          })

          const payload = (response.data as any)?.data ?? response.data
          const { accessToken: newAccess, refreshToken: newRefresh } = payload
          setTokens(newAccess, newRefresh)

          // Retry original request with new token
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccess}`
          }
          return api(originalRequest)
        } catch (refreshError) {
          // Refresh failed - clear tokens and redirect to login
          clearTokens()
          window.location.href = '/login'
          return Promise.reject(refreshError)
        }
      } else {
        // No refresh token - redirect to login
        clearTokens()
        window.location.href = '/login'
      }
    }

    // Format error response (supports wrapped backend errors)
    const raw = error.response?.data as any
    const message =
      raw?.error?.message ||
      raw?.message ||
      error.message ||
      'An error occurred'

    const apiError: ApiError = {
      message,
      statusCode: error.response?.status || 500,
      error: raw?.error,
    }

    return Promise.reject(apiError)
  }
)

export default api
