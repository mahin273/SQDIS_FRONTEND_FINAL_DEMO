import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  UserCheck,
} from 'lucide-react'
import { Modal, Button, Avatar } from '@/components/ui'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'

/**
 * Mentor capacity information
 */
interface MentorCapacity {
  /**
   * Unique identifier for the mentor
   */
  mentorId: string
  /**
   * Name of the mentor
   */
  mentorName: string
  /**
   * Current number of mentees
   */
  currentMenteeCount: number
  /**
   * Maximum capacity of mentees
   */
  maxCapacity: number
  /**
   * Available capacity (maxCapacity - currentMenteeCount)
   */
  availableCapacity: number
  /**
   * Whether the mentor is available to take new mentees
   */
  isAvailable: boolean
  /**
   * List of active mentees
   */
  activeMentees: {
    userId: string
    userName: string
    onboardingStartDate: Date
  }[]
}

/**
 * Props for the AssignMentorModal component
 */
interface AssignMentorModalProps {
  /**
   * Whether the modal is open
   */
  isOpen: boolean
  /**
   * Callback to close the modal
   */
  onClose: () => void
  /**
   * ID of the developer to assign a mentor to
   */
  developerId: string
  /**
   * Name of the developer
   */
  developerName: string
  /**
   * Callback when a mentor is assigned
   */
  onAssign: (mentorId: string) => Promise<void>
}

/**
 * AssignMentorModal component for assigning mentors to onboarding developers
 * 
 * Features:
 * - Display list of available mentors
 * - Show mentor workload and availability
 * - Display current mentees for each mentor
 * - Color-coded workload indicators
 * - Handle mentor assignment with loading states
 * - Success/error feedback
 * - Automatic modal close after successful assignment
 * 
 * @example
 * ```tsx
 * <AssignMentorModal 
 *   isOpen={isModalOpen}
 *   onClose={() => setIsModalOpen(false)}
 *   developerId="dev-123"
 *   developerName="John Doe"
 *   onAssign={handleMentorAssignment}
 * />
 * ```
 */
export function AssignMentorModal({
  isOpen,
  onClose,
  developerName,
  onAssign,
}: Omit<AssignMentorModalProps, 'developerId'>) {
  const [mentors, setMentors] = useState<MentorCapacity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedMentorId, setSelectedMentorId] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)
  const [assignmentSuccess, setAssignmentSuccess] = useState(false)
  const [assignmentError, setAssignmentError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      fetchAvailableMentors()
      // Reset states when modal opens
      setSelectedMentorId(null)
      setAssignmentSuccess(false)
      setAssignmentError(null)
    }
  }, [isOpen])

  const fetchAvailableMentors = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await api.get('/onboarding/mentors/available')
      setMentors(response.data || [])
    } catch (err) {
      console.error('Failed to fetch available mentors:', err)
      setError('Failed to load available mentors. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleAssign = async () => {
    if (!selectedMentorId) return

    try {
      setAssigning(true)
      setAssignmentError(null)
      await onAssign(selectedMentorId)
      setAssignmentSuccess(true)
      
      // Close modal after a short delay to show success message
      setTimeout(() => {
        onClose()
      }, 1500)
    } catch (err) {
      console.error('Failed to assign mentor:', err)
      setAssignmentError('Failed to assign mentor. Please try again.')
    } finally {
      setAssigning(false)
    }
  }

  const getWorkloadColor = (mentor: MentorCapacity) => {
    const percentage = (mentor.currentMenteeCount / mentor.maxCapacity) * 100
    if (percentage >= 100) return 'text-red-600 dark:text-red-400'
    if (percentage >= 66) return 'text-amber-600 dark:text-amber-400'
    return 'text-green-600 dark:text-green-400'
  }

  const getWorkloadBgColor = (mentor: MentorCapacity) => {
    const percentage = (mentor.currentMenteeCount / mentor.maxCapacity) * 100
    if (percentage >= 100) return 'bg-red-100 dark:bg-red-900/30'
    if (percentage >= 66) return 'bg-amber-100 dark:bg-amber-900/30'
    return 'bg-green-100 dark:bg-green-900/30'
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Mentor"
      description={`Select a mentor for ${developerName}`}
      size="lg"
    >
      <div className="space-y-4">
        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/20">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800 dark:text-red-300">
                  {error}
                </p>
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchAvailableMentors}
              >
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Success State */}
        <AnimatePresence>
          {assignmentSuccess && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-lg bg-green-50 p-4 dark:bg-green-900/20"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                <p className="text-sm font-medium text-green-800 dark:text-green-300">
                  Mentor assigned successfully!
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Assignment Error */}
        {assignmentError && (
          <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/20">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
              <p className="text-sm font-medium text-red-800 dark:text-red-300">
                {assignmentError}
              </p>
            </div>
          </div>
        )}

        {/* Mentors List */}
        {!loading && !error && mentors.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-slate-300 dark:text-slate-600" />
            <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
              No mentors available
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              All mentors are currently at full capacity
            </p>
          </div>
        )}

        {!loading && !error && mentors.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Select a mentor from the list below. Mentors are sorted by availability.
            </p>
            
            <div className="max-h-96 space-y-2 overflow-y-auto">
              {mentors.map((mentor) => (
                <motion.button
                  key={mentor.mentorId}
                  onClick={() => setSelectedMentorId(mentor.mentorId)}
                  disabled={!mentor.isAvailable || assigning}
                  className={cn(
                    'w-full rounded-lg border-2 p-4 text-left transition-all',
                    selectedMentorId === mentor.mentorId
                      ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600',
                    !mentor.isAvailable && 'cursor-not-allowed opacity-60'
                  )}
                  whileHover={mentor.isAvailable ? { scale: 1.01 } : {}}
                  whileTap={mentor.isAvailable ? { scale: 0.99 } : {}}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <Avatar
                        fallback={mentor.mentorName.charAt(0)}
                        size="md"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                            {mentor.mentorName}
                          </h4>
                          {selectedMentorId === mentor.mentorId && (
                            <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                          )}
                        </div>
                        
                        {/* Workload Indicator */}
                        <div className="mt-2 flex items-center gap-2">
                          <div className={cn(
                            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                            getWorkloadBgColor(mentor)
                          )}>
                            <Users className="h-3 w-3" />
                            <span className={getWorkloadColor(mentor)}>
                              {mentor.currentMenteeCount}/{mentor.maxCapacity} mentees
                            </span>
                          </div>
                          
                          {mentor.isAvailable ? (
                            <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                              <UserCheck className="h-3 w-3" />
                              <span>Available</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                              <X className="h-3 w-3" />
                              <span>At capacity</span>
                            </div>
                          )}
                        </div>

                        {/* Active Mentees */}
                        {mentor.activeMentees.length > 0 && (
                          <div className="mt-3 space-y-1">
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                              Current mentees:
                            </p>
                            <div className="space-y-1">
                              {mentor.activeMentees.map((mentee) => (
                                <div
                                  key={mentee.userId}
                                  className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
                                >
                                  <User className="h-3 w-3" />
                                  <span>{mentee.userName}</span>
                                  <span className="text-slate-400 dark:text-slate-500">
                                    • Started {new Date(mentee.onboardingStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={assigning}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAssign}
            disabled={!selectedMentorId || assigning || assignmentSuccess}
          >
            {assigning ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Assigning...
              </>
            ) : (
              'Assign Mentor'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
