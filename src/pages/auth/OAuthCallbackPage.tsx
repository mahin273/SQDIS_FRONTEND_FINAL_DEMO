import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle } from 'lucide-react'
import { Spinner } from '@/components/ui'
import { useAuthStore, useOrganizationStore } from '@/stores'
import { setTokens } from '@/services/api'
import { organizationService } from '@/services'

export function OAuthCallbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setUser = useAuthStore((state) => state.setUser)
  const setOrganizations = useOrganizationStore((state) => state.setOrganizations)
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const handleCallback = async () => {
      const accessToken = searchParams.get('accessToken')
      const refreshToken = searchParams.get('refreshToken')
      const error = searchParams.get('error')
      const userParam = searchParams.get('user')

      if (error) {
        setStatus('error')
        setErrorMessage(error)
        return
      }

      if (!accessToken || !refreshToken) {
        setStatus('error')
        setErrorMessage('Missing authentication tokens')
        return
      }

      try {
        // Store tokens
        setTokens(accessToken, refreshToken)

        // Parse user data if provided
        if (userParam) {
          const user = JSON.parse(decodeURIComponent(userParam))
          setUser(user)
        }

        // Fetch user's organizations
        const orgs = await organizationService.getMyOrganizations()
        setOrganizations(orgs)

        setStatus('success')

        // Redirect based on organization status
        setTimeout(() => {
          if (orgs.length === 0) {
            navigate('/setup/organization')
          } else {
            navigate('/dashboard')
          }
        }, 1500)
      } catch (err) {
        setStatus('error')
        setErrorMessage(err instanceof Error ? err.message : 'Authentication failed')
      }
    }

    handleCallback()
  }, [searchParams, navigate, setUser, setOrganizations])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl dark:bg-slate-800"
      >
        {status === 'loading' && (
          <div className="flex flex-col items-center gap-4">
            <Spinner size="lg" />
            <p className="text-slate-600 dark:text-slate-400">
              Completing authentication...
            </p>
          </div>
        )}

        {status === 'success' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Authentication Successful
            </h2>
            <p className="text-slate-600 dark:text-slate-400">
              Redirecting you to the dashboard...
            </p>
          </motion.div>
        )}

        {status === 'error' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <XCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Authentication Failed
            </h2>
            <p className="text-center text-slate-600 dark:text-slate-400">
              {errorMessage}
            </p>
            <button
              onClick={() => navigate('/login')}
              className="mt-4 text-blue-600 hover:underline dark:text-blue-400"
            >
              Return to login
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
