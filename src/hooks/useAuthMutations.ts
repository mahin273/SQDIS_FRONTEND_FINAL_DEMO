import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authService, organizationService } from '@/services'
import { useAuthStore, useOrganizationStore } from '@/stores'
import type { LoginCredentials, RegisterCredentials } from '@/types'

export function useLoginMutation() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)
  const setOrganizations = useOrganizationStore((state) => state.setOrganizations)

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: async (data) => {
      setUser(data.user)
      
      // Fetch organizations
      try {
        const orgs = await organizationService.getMyOrganizations()
        setOrganizations(orgs)
        
        if (orgs.length === 0) {
          navigate('/setup/organization')
        } else {
          navigate('/')
        }
      } catch {
        navigate('/')
      }
      
      queryClient.invalidateQueries({ queryKey: ['user'] })
    },
  })
}

export function useRegisterMutation() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)

  return useMutation({
    mutationFn: (credentials: RegisterCredentials) => authService.register(credentials),
    onSuccess: (data) => {
      setUser(data.user)
      queryClient.invalidateQueries({ queryKey: ['user'] })
      navigate('/setup/organization')
    },
  })
}

export function useLogoutMutation() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)
  const clearOrganization = useOrganizationStore((state) => state.clearOrganization)

  return useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => {
      setUser(null)
      clearOrganization()
      queryClient.clear()
      navigate('/login')
    },
    onError: () => {
      // Even on error, clear local state
      setUser(null)
      clearOrganization()
      queryClient.clear()
      navigate('/login')
    },
  })
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: (email: string) => authService.forgotPassword(email),
  })
}

export function useResetPasswordMutation() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      authService.resetPassword(token, password),
    onSuccess: () => {
      navigate('/login')
    },
  })
}
