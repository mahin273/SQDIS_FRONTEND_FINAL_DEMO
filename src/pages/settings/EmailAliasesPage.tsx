import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Mail, Plus, Trash2, CheckCircle, Clock, AlertCircle, RefreshCw, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Badge, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'
import { emailAliasesService, type EmailAlias } from '@/services/email-aliases.service'

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

function StatusBadge({ isVerified }: { isVerified: boolean }) {
  if (isVerified) {
    return (
      <Badge variant="success" className="flex items-center gap-1">
        <CheckCircle className="h-3 w-3" />
        Verified
      </Badge>
    )
  }
  return (
    <Badge variant="warning" className="flex items-center gap-1">
      <Clock className="h-3 w-3" />
      Pending
    </Badge>
  )
}

function SourceBadge({ source }: { source: string }) {
  const variants: Record<string, 'default' | 'secondary'> = {
    MANUAL: 'secondary',
    GITHUB: 'default',
    GOOGLE: 'default',
  }
  return <Badge variant={variants[source] || 'secondary'}>{source}</Badge>
}

export function EmailAliasesPage() {
  const [aliases, setAliases] = useState<EmailAlias[]>([])
  const [loading, setLoading] = useState(true)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAliases()
  }, [])

  const fetchAliases = async () => {
    try {
      setLoading(true)
      const data = await emailAliasesService.getAll()
      setAliases(Array.isArray(data) ? data : data.data || [])
    } catch (err) {
      console.error('Failed to fetch email aliases:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const newAlias = await emailAliasesService.add(newEmail)
      setAliases([...aliases, newAlias])
      setNewEmail('')
      setIsAddModalOpen(false)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add email alias')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemoveEmail = async (id: string) => {
    const alias = aliases.find((a) => a.id === id)
    if (alias?.isPrimary) {
      return // Can't remove primary email
    }

    try {
      await emailAliasesService.remove(id)
      setAliases(aliases.filter((a) => a.id !== id))
    } catch (err) {
      console.error('Failed to remove email alias:', err)
    }
  }

  const handleResendVerification = async (id: string) => {
    try {
      await emailAliasesService.resendVerification(id)
      // Show success message
    } catch (err) {
      console.error('Failed to resend verification:', err)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Email Aliases</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Manage email addresses linked to your account for commit attribution
          </p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Email
        </Button>
      </motion.div>

      {/* Info Card */}
      <motion.div variants={itemVariants}>
        <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20">
          <CardContent className="flex items-start gap-3 p-4">
            <AlertCircle className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
            <div className="text-sm text-blue-800 dark:text-blue-200">
              <p className="font-medium">Why add email aliases?</p>
              <p className="mt-1 text-blue-700 dark:text-blue-300">
                Email aliases help us attribute your commits correctly. Add all email addresses you use for Git commits
                to ensure your contributions are properly tracked in your DQS score.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Email List */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle>Linked Emails</CardTitle>
          </CardHeader>
          <CardContent>
            {aliases.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Mail className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                  No email aliases
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Add email addresses to link your commits
                </p>
                <Button className="mt-4" onClick={() => setIsAddModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Email
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {aliases.map((alias) => (
                  <motion.div
                    key={alias.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className={cn(
                      'flex items-center justify-between rounded-lg border p-4',
                      alias.isPrimary
                        ? 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20'
                        : 'border-slate-200 dark:border-slate-700'
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                        <Mail className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {alias.email}
                          </span>
                          {alias.isPrimary && (
                            <Badge variant="default">Primary</Badge>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                          <SourceBadge source={alias.source} />
                          <span>Added {new Date(alias.addedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <StatusBadge isVerified={alias.isVerified} />
                      
                      {!alias.isVerified && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleResendVerification(alias.id)}
                        >
                          <RefreshCw className="mr-1 h-4 w-4" />
                          Resend
                        </Button>
                      )}
                      
                      {!alias.isPrimary && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveEmail(alias.id)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Add Email Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Email Alias"
      >
        <form onSubmit={handleAddEmail} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <Input
              type="email"
              placeholder="your.email@example.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              icon={<Mail className="h-4 w-4" />}
              required
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              A verification email will be sent to this address
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Add Email
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  )
}
