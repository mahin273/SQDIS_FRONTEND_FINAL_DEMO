import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Mail,
  Search,
  UserPlus,
  GitCommit,
  Calendar,
  AlertTriangle,
  CheckCircle,
  X,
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
import { cn } from '@/lib/utils'
import { membersService } from '@/services'
import type { User } from '@/types'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

interface UnmappedEmail {
  id: string
  email: string
  commitCount: number
  lastCommitAt: string
  suggestedUser?: User
}

function AssignEmailModal({
  isOpen,
  onClose,
  unmappedEmail,
  users,
  onSubmit,
}: {
  isOpen: boolean
  onClose: () => void
  unmappedEmail: UnmappedEmail | null
  users: User[]
  onSubmit: (emailId: string, userId: string) => void
}) {
  const [selectedUserId, setSelectedUserId] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const filteredUsers = useMemo(() => {
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [users, searchQuery])

  useEffect(() => {
    if (unmappedEmail?.suggestedUser) {
      setSelectedUserId(unmappedEmail.suggestedUser.id)
    } else {
      setSelectedUserId('')
    }
  }, [unmappedEmail])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!selectedUserId) {
      setError('Please select a user')
      return
    }

    if (!unmappedEmail) return

    setIsLoading(true)
    try {
      await onSubmit(unmappedEmail.id, selectedUserId)
      setSelectedUserId('')
      setSearchQuery('')
      onClose()
    } catch {
      setError('Failed to assign email')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setSelectedUserId('')
    setSearchQuery('')
    setError('')
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Assign Email to User"
      description={`Assign ${unmappedEmail?.email} to a developer`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
              <Mail className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">{unmappedEmail?.email}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{unmappedEmail?.commitCount} commits</p>
            </div>
          </div>
        </div>

        {unmappedEmail?.suggestedUser && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
            <div className="flex items-center gap-2 text-sm font-medium text-blue-900 dark:text-blue-100">
              <CheckCircle className="h-4 w-4" />
              Suggested Match
            </div>
            <p className="mt-1 text-sm text-blue-800 dark:text-blue-200">
              Based on name similarity, this email might belong to <strong>{unmappedEmail.suggestedUser.name}</strong>
            </p>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Search Users</label>
          <Input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="max-h-60 space-y-2 overflow-y-auto">
          {filteredUsers.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={() => setSelectedUserId(user.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors',
                selectedUserId === user.id
                  ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/20'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
              )}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-xs font-medium text-white">
                {user.name.split(' ').map((n) => n[0]).join('')}
              </div>
              <div className="flex-1">
                <p className="font-medium text-slate-900 dark:text-slate-100">{user.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
              </div>
              {selectedUserId === user.id && <CheckCircle className="h-5 w-5 text-blue-500" />}
              {unmappedEmail?.suggestedUser?.id === user.id && <Badge variant="secondary" className="text-xs">Suggested</Badge>}
            </button>
          ))}
          {filteredUsers.length === 0 && (
            <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">No users found</p>
          )}
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
          <Button type="submit" isLoading={isLoading} disabled={!selectedUserId}>
            <UserPlus className="mr-2 h-4 w-4" />
            Assign Email
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function UnmappedEmailsPage() {
  const [unmappedEmails, setUnmappedEmails] = useState<UnmappedEmail[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const [selectedEmail, setSelectedEmail] = useState<UnmappedEmail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuthStore()

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'OWNER'

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        // Fetch unmapped emails
        const emailsData = await membersService.getUnmappedEmails()
        if (Array.isArray(emailsData)) {
          setUnmappedEmails(emailsData.map((e: any) => ({
            id: e.id,
            email: e.email,
            commitCount: e.commitCount || 0,
            lastCommitAt: e.lastCommitAt || e.updatedAt || new Date().toISOString(),
            suggestedUser: e.suggestedUser,
          })))
        }

        // Fetch users for assignment
        const membersData = await membersService.getAll()
        if (Array.isArray(membersData)) {
          setUsers(membersData.map((m: any) => m.user || m))
        }
      } catch (error) {
        console.error('Failed to fetch unmapped emails:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  const filteredEmails = useMemo(() => {
    return unmappedEmails
      .filter((email) => email.email.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => b.commitCount - a.commitCount)
  }, [unmappedEmails, searchQuery])

  const totalCommits = unmappedEmails.reduce((sum, e) => sum + e.commitCount, 0)
  const withSuggestions = unmappedEmails.filter((e) => e.suggestedUser).length

  const handleAssignEmail = async (emailId: string, userId: string) => {
    try {
      await membersService.assignEmail(emailId, userId)
      setUnmappedEmails((prev) => prev.filter((e) => e.id !== emailId))
    } catch (error) {
      console.error('Failed to assign email:', error)
      throw error
    }
  }

  const handleDismissSuggestion = (emailId: string) => {
    setUnmappedEmails((prev) =>
      prev.map((e) => (e.id === emailId ? { ...e, suggestedUser: undefined } : e))
    )
  }

  const openAssignModal = (email: UnmappedEmail) => {
    setSelectedEmail(email)
    setIsAssignModalOpen(true)
  }

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <motion.div variants={itemVariants} className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 shadow-lg">
          <Mail className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Unmapped Emails</h1>
          <p className="text-slate-500 dark:text-slate-400">Assign git commit emails to organization members</p>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <Mail className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{unmappedEmails.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Unmapped Emails</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <GitCommit className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{totalCommits.toLocaleString()}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Unattributed Commits</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{withSuggestions}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">With Suggestions</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={itemVariants}>
        <Input
          type="text"
          placeholder="Search by email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={<Search className="h-4 w-4" />}
          className="max-w-md"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Unmapped Emails ({filteredEmails.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredEmails.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <CheckCircle className="h-12 w-12 text-green-500" />
                <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                  {searchQuery ? 'No unmapped emails match your search' : 'All emails are mapped!'}
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {searchQuery ? 'Try a different search term' : 'All commit emails have been assigned to users'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEmails.map((email) => (
                  <div
                    key={email.id}
                    className={cn(
                      'rounded-lg border p-4 transition-colors',
                      email.suggestedUser
                        ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-900/10'
                        : 'border-slate-200 dark:border-slate-700'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                          <Mail className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900 dark:text-slate-100">{email.email}</span>
                            {email.suggestedUser && (
                              <Badge variant="secondary" className="text-xs">Suggested: {email.suggestedUser.name}</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <GitCommit className="h-3 w-3" />
                              {email.commitCount} commits
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Last commit {new Date(email.lastCommitAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-2">
                          {email.suggestedUser && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDismissSuggestion(email.id)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                          <Button variant="outline" size="sm" onClick={() => openAssignModal(email)}>
                            <UserPlus className="mr-2 h-4 w-4" />
                            Assign
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={itemVariants}>
        <Card className="border-amber-200 dark:border-amber-800">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h4 className="font-medium text-amber-900 dark:text-amber-100">Why Map Emails?</h4>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
                Unmapped emails mean commits cannot be attributed to developers for DQS calculation.
                Assigning emails ensures accurate metrics and leaderboard rankings.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <AssignEmailModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        unmappedEmail={selectedEmail}
        users={users}
        onSubmit={handleAssignEmail}
      />
    </motion.div>
  )
}
