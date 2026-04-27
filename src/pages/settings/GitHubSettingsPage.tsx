import { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Github,
  GitBranch,
  Key,
  Shield,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Button,
  Badge,
  Modal,
} from '@/components/ui'
import { useAuthStore } from '@/stores/authStore'
import { useOrganizationStore } from '@/stores/organizationStore'
import { githubService } from '@/services'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

interface GitHubConnectionStatus {
  isConnected: boolean
  scopes: string[]
  connectedAt: string | null
  enabledRepositoriesCount: number
}

const requiredScopes = [
  { scope: 'repo', description: 'Full control of private repositories' },
  { scope: 'read:org', description: 'Read organization membership' },
  { scope: 'admin:repo_hook', description: 'Manage repository webhooks' },
]

function ScopeStatus({ scope, hasScope }: { scope: string; hasScope: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {hasScope ? (
        <CheckCircle className="h-4 w-4 text-green-500" />
      ) : (
        <XCircle className="h-4 w-4 text-red-500" />
      )}
      <code className="rounded bg-slate-100 px-2 py-0.5 text-sm dark:bg-slate-800">
        {scope}
      </code>
    </div>
  )
}


function ConnectGitHubModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (pat: string) => Promise<void>
}) {
  const [pat, setPat] = useState('')
  const [showPat, setShowPat] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isValidating, setIsValidating] = useState(false)
  const [validationResult, setValidationResult] = useState<{ valid: boolean; scopes: string[] } | null>(null)

  const handleValidate = async () => {
    if (!pat.trim()) {
      setError('Personal Access Token is required')
      return
    }

    if (pat.length < 40) {
      setError('Invalid token format. GitHub PATs are at least 40 characters.')
      return
    }

    setIsValidating(true)
    setError('')
    setValidationResult(null)

    try {
      const result = await githubService.validatePAT(pat)
      setValidationResult(result)
      if (!result.valid) {
        setError('Token is invalid or missing required scopes: repo, read:org, admin:repo_hook')
      }
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } } })?.response?.data?.message 
        || 'Failed to validate token. Please check your token format.'
      setError(errorMessage)
    } finally {
      setIsValidating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validationResult?.valid) {
      setError('Please validate your token first')
      return
    }

    setIsLoading(true)
    setError('')
    
    try {
      await onSubmit(pat)
      setPat('')
      setValidationResult(null)
      onClose()
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { message?: string } } })?.response?.data?.message 
        || 'Failed to connect GitHub. Please check your token has the required scopes: repo, read:org, admin:repo_hook'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setPat('')
    setError('')
    setValidationResult(null)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Connect GitHub"
      description="Connect your GitHub account using a Personal Access Token"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Instructions */}
        <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
          <h4 className="font-medium text-blue-900 dark:text-blue-100">
            How to create a Personal Access Token
          </h4>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-blue-800 dark:text-blue-200">
            <li>Go to GitHub Settings → Developer settings → Personal access tokens</li>
            <li>Click "Generate new token (classic)"</li>
            <li>Select the required scopes listed below</li>
            <li>Copy the generated token and paste it here</li>
          </ol>
          <a
            href="https://github.com/settings/tokens/new"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Create token on GitHub
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Required Scopes */}
        <div>
          <h4 className="mb-2 font-medium text-slate-900 dark:text-slate-100">
            Required Scopes
          </h4>
          <div className="space-y-2">
            {requiredScopes.map(({ scope, description }) => (
              <div
                key={scope}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700"
              >
                <div>
                  <code className="rounded bg-slate-100 px-2 py-0.5 text-sm dark:bg-slate-800">
                    {scope}
                  </code>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {description}
                  </p>
                </div>
                {validationResult && (
                  validationResult.scopes.includes(scope) ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )
                )}
              </div>
            ))}
          </div>
        </div>

        {/* PAT Input */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Personal Access Token *
          </label>
          <div className="relative">
            <Input
              type={showPat ? 'text' : 'password'}
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={pat}
              onChange={(e) => {
                setPat(e.target.value)
                setError('')
                setValidationResult(null)
              }}
              icon={<Key className="h-4 w-4" />}
            />
            <button
              type="button"
              onClick={() => setShowPat(!showPat)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              {showPat ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Validation Result */}
        {validationResult && (
          <div className={`rounded-lg p-4 ${validationResult.valid ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
            <div className="flex items-center gap-2">
              {validationResult.valid ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <span className="text-sm font-medium text-green-900 dark:text-green-100">
                    Token validated successfully! All required scopes are present.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                  <span className="text-sm font-medium text-red-900 dark:text-red-100">
                    Token is missing required scopes
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && !validationResult && (
          <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/20">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              <span className="text-sm font-medium text-red-900 dark:text-red-100">
                {error}
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          {!validationResult?.valid && (
            <Button
              type="button"
              variant="outline"
              onClick={handleValidate}
              isLoading={isValidating}
              disabled={!pat.trim()}
            >
              <Shield className="mr-2 h-4 w-4" />
              Validate Token
            </Button>
          )}
          <Button type="submit" isLoading={isLoading} disabled={!validationResult?.valid}>
            <Github className="mr-2 h-4 w-4" />
            Connect GitHub
          </Button>
        </div>
      </form>
    </Modal>
  )
}


export function GitHubSettingsPage() {
  const [connectionStatus, setConnectionStatus] = useState<GitHubConnectionStatus | null>(null)
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [statusError, setStatusError] = useState('')
  const { user } = useAuthStore()
  const { currentOrganization } = useOrganizationStore()
  const lastFetchedOrganizationIdRef = useRef<string | null>(null)
  const connectionStatusRef = useRef<GitHubConnectionStatus | null>(null)

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'OWNER'

  useEffect(() => {
    connectionStatusRef.current = connectionStatus
  }, [connectionStatus])

   const fetchConnectionStatus = useCallback(async (forceRefresh = false) => {
    const organizationId = currentOrganization?.id ?? null

    if (!organizationId) {
      setConnectionStatus({ isConnected: false, scopes: [], connectedAt: null, enabledRepositoriesCount: 0 })
      setStatusError('')
      setLoading(false)
      return
    }

    if (!forceRefresh && lastFetchedOrganizationIdRef.current === organizationId && connectionStatusRef.current) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setStatusError('')
      const data = await githubService.getStatus({ forceRefresh })
      setConnectionStatus(data)
      lastFetchedOrganizationIdRef.current = organizationId
    } catch (err) {
      console.error('Failed to fetch GitHub connection status:', err)
      const apiError = err as { statusCode?: number; message?: string }
      setStatusError(
        apiError.statusCode === 429
          ? 'GitHub status is being checked too frequently. Please wait a moment and try again.'
          : apiError.message || 'Failed to load GitHub connection status.'
      )
      if (!connectionStatusRef.current) {
        setConnectionStatus({ isConnected: false, scopes: [], connectedAt: null, enabledRepositoriesCount: 0 })
      }
    } finally {
      setLoading(false)
    }
   }, [currentOrganization?.id])

  useEffect(() => {
    lastFetchedOrganizationIdRef.current = null
    fetchConnectionStatus()
  }, [currentOrganization?.id, fetchConnectionStatus])

  const handleConnect = async (pat: string) => {
    await githubService.connect(pat)
    await fetchConnectionStatus(true)
  }

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect GitHub? This will remove all webhooks.')) {
      return
    }

    setIsDisconnecting(true)
    try {
      await githubService.disconnect()
      setConnectionStatus({ isConnected: false, scopes: [], connectedAt: null, enabledRepositoriesCount: 0 })
      setStatusError('')
      lastFetchedOrganizationIdRef.current = currentOrganization?.id ?? null
    } catch (err) {
      console.error('Failed to disconnect:', err)
    } finally {
      setIsDisconnecting(false)
    }
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 shadow-lg">
          <Github className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">GitHub Integration</h1>
          <p className="text-slate-500 dark:text-slate-400">
            Connect GitHub to enable repository tracking and webhooks
            {currentOrganization && (
              <span className="ml-1">
                for <span className="font-medium text-slate-700 dark:text-slate-300">{currentOrganization.name}</span>
              </span>
            )}
          </p>
        </div>
      </motion.div>

      {/* Connection Status */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Connection Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
              </div>
            ) : statusError ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    <p className="text-sm text-amber-900 dark:text-amber-100">{statusError}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => fetchConnectionStatus(true)}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Retry
                  </Button>
                </div>
              </div>
            ) : connectionStatus?.isConnected ? (
              <div className="space-y-6">
                {/* Connected Account */}
                <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-900/20">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800">
                      <Github className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          GitHub Connected
                        </span>
                        <Badge variant="success">Connected</Badge>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {connectionStatus.connectedAt 
                          ? `Connected on ${new Date(connectionStatus.connectedAt).toLocaleDateString()}`
                          : 'Connection active'}
                        {connectionStatus.enabledRepositoriesCount > 0 && 
                          ` • ${connectionStatus.enabledRepositoriesCount} repositories enabled`}
                      </p>
                    </div>
                  </div>
                  {isAdmin && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDisconnect}
                      isLoading={isDisconnecting}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Disconnect
                    </Button>
                  )}
                </div>

                {/* Scopes */}
                <div>
                  <h4 className="mb-3 font-medium text-slate-900 dark:text-slate-100">
                    Authorized Scopes
                  </h4>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {requiredScopes.map(({ scope, description }) => (
                      <div
                        key={scope}
                        className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                      >
                        <ScopeStatus scope={scope} hasScope={connectionStatus.scopes.includes(scope)} />
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Manage Repositories */}
                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      Manage Repositories
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Enable or disable repository tracking
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => window.location.href = '/settings/repositories'}>
                    <GitBranch className="mr-2 h-4 w-4" />
                    View Repositories
                  </Button>
                </div>

                {/* Refresh Token */}
                {isAdmin && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        Update Token
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Replace the current token with a new one
                      </p>
                    </div>
                    <Button variant="outline" onClick={() => setIsConnectModalOpen(true)}>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Update Token
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                  <Github className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                  GitHub Not Connected
                </h3>
                <p className="mt-1 text-center text-sm text-slate-500 dark:text-slate-400">
                  Connect your GitHub account to enable repository tracking,
                  <br />
                  webhook integration, and commit ingestion.
                </p>
                {isAdmin && (
                  <Button className="mt-4" onClick={() => setIsConnectModalOpen(true)}>
                    <Github className="mr-2 h-4 w-4" />
                    Connect GitHub
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Security Notice */}
      <motion.div variants={itemVariants}>
        <Card className="border-amber-200 dark:border-amber-800">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <Shield className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h4 className="font-medium text-amber-900 dark:text-amber-100">
                Security Information
              </h4>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
                Your Personal Access Token is encrypted using AES-256-GCM before storage.
                We never store tokens in plain text. The token is only used to access
                repositories you explicitly enable for tracking.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Connect Modal */}
      <ConnectGitHubModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
        onSubmit={handleConnect}
      />
    </motion.div>
  )
}
