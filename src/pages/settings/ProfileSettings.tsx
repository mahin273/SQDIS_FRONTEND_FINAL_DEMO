import { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Mail, Camera, Save, Link2, Github, Chrome } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Avatar, Badge } from '@/components/ui'
import { useAuthStore } from '@/stores/authStore'
import { useOrganizationStore } from '@/stores/organizationStore'

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

export function ProfileSettings() {
  const { user } = useAuthStore()
  const { currentOrganization } = useOrganizationStore()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  })
  const [successMessage, setSuccessMessage] = useState('')

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setSuccessMessage('')

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      setSuccessMessage('Profile updated successfully!')
    } catch (error) {
      console.error('Failed to update profile:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Connected accounts based on user's OAuth providers
  const connectedAccounts = [
    { 
      provider: 'github', 
      connected: !!user?.githubId, 
      email: user?.email || null 
    },
    { 
      provider: 'google', 
      connected: !!user?.googleId, 
      email: user?.email || null 
    },
  ]

  return (
    <motion.div
      variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Profile Information */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Avatar Section */}
              <div className="flex items-center gap-6">
                <div className="relative">
                  <Avatar
                    src={user?.avatarUrl}
                    alt={user?.name || 'User'}
                    size="xl"
                  />
                  <button
                    type="button"
                    className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 transition-colors"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
                <div>
                  <h3 className="font-medium text-slate-900 dark:text-slate-100">
                    Profile Photo
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    JPG, PNG or GIF. Max size 2MB.
                  </p>
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <Input
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter your name"
                    icon={<User className="h-4 w-4" />}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>
                  <Input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter your email"
                    icon={<Mail className="h-4 w-4" />}
                    disabled
                  />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Email cannot be changed. Contact support if needed.
                  </p>
                </div>
              </div>

              {/* Success Message */}
              {successMessage && (
                <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-400">
                  {successMessage}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end">
                <Button type="submit" isLoading={isLoading}>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      {/* Connected Accounts */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5" />
              Connected Accounts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {connectedAccounts.map((account) => (
                <div
                  key={account.provider}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                      {account.provider === 'github' ? (
                        <Github className="h-5 w-5 text-slate-700 dark:text-slate-300" />
                      ) : (
                        <Chrome className="h-5 w-5 text-slate-700 dark:text-slate-300" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium capitalize text-slate-900 dark:text-slate-100">
                          {account.provider}
                        </span>
                        {account.connected && (
                          <Badge variant="success">Connected</Badge>
                        )}
                      </div>
                      {account.email && (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {account.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant={account.connected ? 'outline' : 'default'}
                    size="sm"
                  >
                    {account.connected ? 'Disconnect' : 'Connect'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Account Role */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Role</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Your current role in the organization
                </p>
              </div>
              <Badge variant="default">{currentOrganization?.role || 'DEVELOPER'}</Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
