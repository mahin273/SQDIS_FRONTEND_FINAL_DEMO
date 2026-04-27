import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, ArrowRight, Users, Sparkles, ArrowLeft } from 'lucide-react'
import { Button, Input, Card } from '@/components/ui'
import { useOrganizationStore } from '@/stores'
import { organizationService } from '@/services'

export function OrganizationSetupPage() {
  const navigate = useNavigate()
  const { organizations, setOrganizations, setCurrentOrganization } = useOrganizationStore()
  
  const [step, setStep] = useState<'choice' | 'create' | 'join'>('choice')
  const [orgName, setOrgName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const hasExistingOrgs = organizations.length > 0

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const org = await organizationService.create({ name: orgName })
      // Fetch all orgs to get updated list
      const allOrgs = await organizationService.getMyOrganizations()
      setOrganizations(allOrgs)
      setCurrentOrganization(org)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create organization')
    } finally {
      setIsLoading(false)
    }
  }

  const handleJoinOrganization = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const org = await organizationService.acceptInvitation(inviteCode)
      const orgs = await organizationService.getMyOrganizations()
      setOrganizations(orgs)
      setCurrentOrganization(org)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired invitation')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4 dark:from-slate-900 dark:to-slate-800">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg">
            <Sparkles className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {hasExistingOrgs ? 'Add Organization' : 'Welcome to SQDIS'}
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            {hasExistingOrgs ? 'Create a new organization or join an existing one' : "Let's get you set up with an organization"}
          </p>
        </div>

        {/* Back to Dashboard button (only if user has existing orgs) */}
        {hasExistingOrgs && step === 'choice' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4"
          >
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard')}
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </motion.div>
        )}

        {step === 'choice' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <Card
              className="cursor-pointer transition-all hover:border-blue-500 hover:shadow-md"
              onClick={() => setStep('create')}
            >
              <div className="flex items-center gap-4 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30">
                  <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    Create an organization
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Start fresh and invite your team
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400" />
              </div>
            </Card>

            <Card
              className="cursor-pointer transition-all hover:border-blue-500 hover:shadow-md"
              onClick={() => setStep('join')}
            >
              <div className="flex items-center gap-4 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-900/30">
                  <Users className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    Join an organization
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Use an invitation code from your team
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400" />
              </div>
            </Card>
          </motion.div>
        )}

        {step === 'create' && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Card className="p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                Create your organization
              </h2>

              <form onSubmit={handleCreateOrganization} className="space-y-4">
                {error && (
                  <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                    {error}
                  </div>
                )}

                <Input
                  type="text"
                  placeholder="Organization name"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  icon={<Building2 className="h-4 w-4" />}
                  required
                />

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This will be visible to all members of your organization
                </p>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep('choice')}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button type="submit" className="flex-1" isLoading={isLoading}>
                    Create
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )}

        {step === 'join' && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Card className="p-6">
              <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                Join an organization
              </h2>

              <form onSubmit={handleJoinOrganization} className="space-y-4">
                {error && (
                  <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                    {error}
                  </div>
                )}

                <Input
                  type="text"
                  placeholder="Invitation code"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  icon={<Users className="h-4 w-4" />}
                  required
                />

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ask your team admin for an invitation code
                </p>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep('choice')}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button type="submit" className="flex-1" isLoading={isLoading}>
                    Join
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
