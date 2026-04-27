import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Upload, Save, Users, Shield, Sliders, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Badge, Modal } from '@/components/ui'
import { useOrganizationStore } from '@/stores/organizationStore'
import { membersService, organizationService } from '@/services'
import { cn } from '@/lib/utils'
import { ProtectedButton } from '@/rbac'

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

interface Member {
  id: string
  name: string
  email: string
  role: string
  joinedAt: string
}

export function OrganizationSettings() {
  const navigate = useNavigate()
  const { currentOrganization, clearOrganization } = useOrganizationStore()
  const [members, setMembers] = useState<Member[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isMembersLoading, setIsMembersLoading] = useState(true)
  const [successMessage, setSuccessMessage] = useState('')
  const [formData, setFormData] = useState({
    name: currentOrganization?.name || 'My Organization',
    slug: currentOrganization?.slug || 'my-org',
  })

  const [dqsWeights, setDqsWeights] = useState({
    commits: 30,
    reviews: 20,
    coverage: 25,
    bugs: 25,
  })

  useEffect(() => {
    const fetchMembers = async () => {
      if (!currentOrganization?.id) {
        setMembers([])
        return
      }
      setIsMembersLoading(true)
      try {
        const data = await membersService.getAll(currentOrganization.id)
        const items = Array.isArray((data as any)?.items)
          ? (data as any).items
          : Array.isArray(data)
          ? data
          : []
        setMembers(items.map((m: any) => ({
          id: m.userId || m.user?.id || m.id,
          name: m.user?.name || m.name || 'Unknown',
          email: m.user?.email || m.email || '',
          role: m.role || m.user?.role || 'DEVELOPER',
          joinedAt: m.joinedAt || m.createdAt || new Date().toISOString(),
        })))
      } catch (error) {
        console.error('Failed to fetch members:', error)
        setMembers([])
      } finally {
        setIsMembersLoading(false)
      }
    }

    fetchMembers()
  }, [currentOrganization?.id])

  useEffect(() => {
    if (currentOrganization) {
      setFormData({
        name: currentOrganization.name,
        slug: currentOrganization.slug || '',
      })
    }
  }, [currentOrganization])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleWeightChange = (key: keyof typeof dqsWeights, value: number) => {
    setDqsWeights(prev => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setSuccessMessage('')

    try {
      if (!currentOrganization?.id) {
        throw new Error('No organization selected')
      }
      await organizationService.update(currentOrganization.id, formData)
      setSuccessMessage('Organization settings updated successfully!')
    } catch (error) {
      console.error('Failed to update organization:', error)
      setSuccessMessage('')
    } finally {
      setIsLoading(false)
    }
  }

  const totalWeight = Object.values(dqsWeights).reduce((a, b) => a + b, 0)

  const handleDeleteOrganization = async () => {
    if (!currentOrganization?.id) return
    
    setIsDeleting(true)
    try {
      await organizationService.delete(currentOrganization.id)
      clearOrganization()
      navigate('/setup/organization')
    } catch (error) {
      console.error('Failed to delete organization:', error)
      alert('Failed to delete organization. Please try again.')
    } finally {
      setIsDeleting(false)
      setShowDeleteModal(false)
    }
  }

  return (
    <motion.div
      variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Organization Details */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Organization Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-2xl font-bold text-white">
                  {formData.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <Button type="button" variant="outline" size="sm">
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Logo
                  </Button>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">PNG or JPG, max 2MB</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Organization Name
                  </label>
                  <Input
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter organization name"
                    icon={<Building2 className="h-4 w-4" />}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Organization Slug
                  </label>
                  <Input
                    name="slug"
                    value={formData.slug}
                    onChange={handleInputChange}
                    placeholder="organization-slug"
                  />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Used in URLs. Only lowercase letters, numbers, and hyphens.
                  </p>
                </div>
              </div>

              {successMessage && (
                <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-400">
                  {successMessage}
                </div>
              )}

              <div className="flex justify-end">
                <ProtectedButton 
                  type="submit" 
                  isLoading={isLoading}
                  permission="organization:edit"
                >
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </ProtectedButton>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      {/* DQS Weight Customization */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sliders className="h-5 w-5" />
              DQS Weight Customization
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Customize how different metrics contribute to the Developer Quality Score. Weights must total 100%.
            </p>

            <div className="space-y-4">
              {Object.entries(dqsWeights).map(([key, value]) => (
                <div key={key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium capitalize text-slate-700 dark:text-slate-300">
                      {key === 'bugs' ? 'Bug Fix Rate' : key}
                    </label>
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{value}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={value}
                    onChange={(e) => handleWeightChange(key as keyof typeof dqsWeights, parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
                  />
                </div>
              ))}
            </div>

            <div className={cn(
              'flex items-center justify-between rounded-lg p-3',
              totalWeight === 100 ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'
            )}>
              <span className={cn(
                'text-sm font-medium',
                totalWeight === 100 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'
              )}>
                Total Weight
              </span>
              <span className={cn(
                'text-sm font-bold',
                totalWeight === 100 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'
              )}>
                {totalWeight}%
              </span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Organization Members */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Organization Members
            </CardTitle>
            <ProtectedButton 
              size="sm"
              permission="member:invite"
            >
              <Users className="mr-2 h-4 w-4" />
              Invite Member
            </ProtectedButton>
          </CardHeader>
          <CardContent>
            {isMembersLoading ? (
              <div className="flex justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
              </div>
            ) : members.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Users className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No members found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-sm font-medium text-white">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">{member.name}</span>
                          <RoleBadge role={member.role} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <ProtectedButton 
                        variant="ghost" 
                        size="sm"
                        permission="member:edit"
                      >
                        <Shield className="h-4 w-4" />
                      </ProtectedButton>
                      {member.role !== 'OWNER' && (
                        <ProtectedButton
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                          permission="member:delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </ProtectedButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Danger Zone */}
      <motion.div variants={itemVariants}>
        <Card className="border-red-200 dark:border-red-800">
          <CardHeader>
            <CardTitle className="text-red-600 dark:text-red-400">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Delete Organization</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Permanently delete this organization and all its data. This action cannot be undone.
                </p>
              </div>
              <ProtectedButton 
                variant="destructive" 
                onClick={() => setShowDeleteModal(true)}
                permission="organization:delete"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </ProtectedButton>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Organization"
        description="Are you sure you want to delete this organization? This action cannot be undone."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This will permanently delete <span className="font-semibold">{currentOrganization?.name}</span> and all associated data including teams, projects, and metrics.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteOrganization} isLoading={isDeleting}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Organization
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}

function RoleBadge({ role }: { role: string }) {
  const variants: Record<string, 'default' | 'secondary' | 'success' | 'warning'> = {
    OWNER: 'default',
    ADMIN: 'success',
    TEAM_LEAD: 'warning',
    DEVELOPER: 'secondary',
  }

  return <Badge variant={variants[role] || 'secondary'}>{role.replace('_', ' ')}</Badge>
}
