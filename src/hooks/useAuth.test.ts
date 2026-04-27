import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useAuth } from './useAuth'
import { useAuthStore } from '@/stores'
import { getAccessToken } from '@/services/api'

// Mock dependencies
vi.mock('@/stores', () => ({
    useAuthStore: vi.fn()
}))

vi.mock('@/services/api', () => ({
    getAccessToken: vi.fn()
}))

describe('useAuth', () => {
    const mockStore = {
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        fetchCurrentUser: vi.fn(),
        clearError: vi.fn()
    }

    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(useAuthStore).mockReturnValue(mockStore)
    })

    it('should return auth state and methods', () => {
        const { result } = renderHook(() => useAuth())

        expect(result.current).toEqual({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
            login: mockStore.login,
            register: mockStore.register,
            logout: mockStore.logout,
            clearError: mockStore.clearError
        })
    })

    it('should fetch current user if token exists and user is missing but authenticated', () => {
        vi.mocked(getAccessToken).mockReturnValue('token')
        vi.mocked(useAuthStore).mockReturnValue({
            ...mockStore,
            isAuthenticated: true,
            user: null
        })

        renderHook(() => useAuth())

        expect(mockStore.fetchCurrentUser).toHaveBeenCalled()
    })

    it('should NOT fetch current user if no token', () => {
        vi.mocked(getAccessToken).mockReturnValue(null)
        vi.mocked(useAuthStore).mockReturnValue({
            ...mockStore,
            isAuthenticated: true,
            user: null
        })

        renderHook(() => useAuth())

        expect(mockStore.fetchCurrentUser).not.toHaveBeenCalled()
    })

    it('should NOT fetch current user if already has user', () => {
        vi.mocked(getAccessToken).mockReturnValue('token')
        vi.mocked(useAuthStore).mockReturnValue({
            ...mockStore,
            isAuthenticated: true,
            user: { id: '1' }
        })

        renderHook(() => useAuth())

        expect(mockStore.fetchCurrentUser).not.toHaveBeenCalled()
    })
})
