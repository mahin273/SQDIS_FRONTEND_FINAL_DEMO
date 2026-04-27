import { useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, Mail, MessageSquare, AlertTriangle, Clock, Save } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from '@/components/ui'
import { cn } from '@/lib/utils'

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

interface NotificationPreference {
  id: string
  label: string
  description: string
  email: boolean
  inApp: boolean
  slack: boolean
}

interface QuietHours {
  enabled: boolean
  startTime: string
  endTime: string
}

export function NotificationSettings() {
  const [isLoading, setIsLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [digestMode, setDigestMode] = useState(false)
  const [quietHours, setQuietHours] = useState<QuietHours>({
    enabled: false,
    startTime: '22:00',
    endTime: '08:00',
  })

  const [preferences, setPreferences] = useState<NotificationPreference[]>([
    {
      id: 'alerts_critical',
      label: 'Critical Alerts',
      description: 'Receive notifications for critical anomaly alerts',
      email: true,
      inApp: true,
      slack: true,
    },
    {
      id: 'alerts_high',
      label: 'High Priority Alerts',
      description: 'Receive notifications for high priority alerts',
      email: true,
      inApp: true,
      slack: false,
    },
    {
      id: 'alerts_medium',
      label: 'Medium Priority Alerts',
      description: 'Receive notifications for medium priority alerts',
      email: false,
      inApp: true,
      slack: false,
    },
    {
      id: 'score_changes',
      label: 'Score Changes',
      description: 'Notify when your DQS score changes significantly',
      email: false,
      inApp: true,
      slack: false,
    },
    {
      id: 'review_requests',
      label: 'Review Requests',
      description: 'Notify when you are assigned to review code',
      email: true,
      inApp: true,
      slack: false,
    },
    {
      id: 'goal_updates',
      label: 'Goal Updates',
      description: 'Notify about goal progress and achievements',
      email: false,
      inApp: true,
      slack: false,
    },
    {
      id: 'sprint_reports',
      label: 'Sprint Reports',
      description: 'Receive sprint report summaries',
      email: true,
      inApp: true,
      slack: false,
    },
  ])

  const togglePreference = (id: string, channel: 'email' | 'inApp' | 'slack') => {
    setPreferences(prev =>
      prev.map(pref =>
        pref.id === id ? { ...pref, [channel]: !pref[channel] } : pref
      )
    )
  }

  const handleSave = async () => {
    setIsLoading(true)
    setSuccessMessage('')

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      setSuccessMessage('Notification preferences saved successfully!')
    } catch (error) {
      console.error('Failed to save preferences:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <motion.div
      variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Notification Channels */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {/* Header */}
              <div className="grid grid-cols-[1fr,80px,80px,80px] gap-4 border-b border-slate-200 pb-3 dark:border-slate-700">
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Notification Type
                </div>
                <div className="flex items-center justify-center gap-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                  <Mail className="h-4 w-4" />
                  Email
                </div>
                <div className="flex items-center justify-center gap-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                  <Bell className="h-4 w-4" />
                  In-App
                </div>
                <div className="flex items-center justify-center gap-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                  <MessageSquare className="h-4 w-4" />
                  Slack
                </div>
              </div>

              {/* Preferences */}
              {preferences.map((pref) => (
                <div
                  key={pref.id}
                  className="grid grid-cols-[1fr,80px,80px,80px] gap-4 py-4 border-b border-slate-100 last:border-0 dark:border-slate-800"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {pref.label}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {pref.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-center">
                    <ToggleSwitch
                      checked={pref.email}
                      onChange={() => togglePreference(pref.id, 'email')}
                    />
                  </div>
                  <div className="flex items-center justify-center">
                    <ToggleSwitch
                      checked={pref.inApp}
                      onChange={() => togglePreference(pref.id, 'inApp')}
                    />
                  </div>
                  <div className="flex items-center justify-center">
                    <ToggleSwitch
                      checked={pref.slack}
                      onChange={() => togglePreference(pref.id, 'slack')}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Digest Mode */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Digest
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  Enable Digest Mode
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Receive a daily summary instead of individual emails
                </p>
              </div>
              <ToggleSwitch
                checked={digestMode}
                onChange={() => setDigestMode(!digestMode)}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quiet Hours */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Quiet Hours
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  Enable Quiet Hours
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Pause non-critical notifications during specified hours
                </p>
              </div>
              <ToggleSwitch
                checked={quietHours.enabled}
                onChange={() => setQuietHours(prev => ({ ...prev, enabled: !prev.enabled }))}
              />
            </div>

            {quietHours.enabled && (
              <div className="grid gap-4 sm:grid-cols-2 pt-4 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Start Time
                  </label>
                  <Input
                    type="time"
                    value={quietHours.startTime}
                    onChange={(e) => setQuietHours(prev => ({ ...prev, startTime: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    End Time
                  </label>
                  <Input
                    type="time"
                    value={quietHours.endTime}
                    onChange={(e) => setQuietHours(prev => ({ ...prev, endTime: e.target.value }))}
                  />
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Critical alerts will still be delivered during quiet hours to ensure you don't miss important issues.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Success Message */}
      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-400"
        >
          {successMessage}
        </motion.div>
      )}

      {/* Save Button */}
      <motion.div variants={itemVariants} className="flex justify-end">
        <Button onClick={handleSave} isLoading={isLoading}>
          <Save className="mr-2 h-4 w-4" />
          Save Preferences
        </Button>
      </motion.div>
    </motion.div>
  )
}

// Toggle Switch Component
function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
        checked ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-700'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  )
}
