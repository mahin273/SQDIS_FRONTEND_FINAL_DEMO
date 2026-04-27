import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Keyboard } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Button } from '@/components/ui'
import { cn } from '@/lib/utils'

interface Shortcut {
  keys: string[]
  description: string
  category?: string
}

interface KeyboardShortcutsHelpProps {
  shortcuts: Shortcut[]
  pageName?: string
}

function KeyBadge({ keyName }: { keyName: string }) {
  return (
    <kbd className="inline-flex items-center justify-center rounded border border-slate-300 bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
      {keyName}
    </kbd>
  )
}

export function KeyboardShortcutsHelp({ shortcuts, pageName }: KeyboardShortcutsHelpProps) {
  const [isOpen, setIsOpen] = useState(false)

  // Listen for ? key to toggle help
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === '?' && !event.ctrlKey && !event.altKey && !event.metaKey) {
        // Only trigger if not in an input field
        const target = event.target as HTMLElement
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          event.preventDefault()
          setIsOpen((prev) => !prev)
        }
      }
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // Group shortcuts by category
  const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
    const category = shortcut.category || 'General'
    if (!acc[category]) {
      acc[category] = []
    }
    acc[category].push(shortcut)
    return acc
  }, {} as Record<string, Shortcut[]>)

  return (
    <>
      {/* Help Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-40 h-12 w-12 rounded-full shadow-lg"
        aria-label="Show keyboard shortcuts"
        title="Keyboard shortcuts (?)"
      >
        <Keyboard className="h-5 w-5" />
      </Button>

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            />

            {/* Modal Content */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ duration: 0.2 }}
                className="w-full max-w-2xl max-h-[80vh] overflow-hidden"
              >
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between border-b border-slate-200 dark:border-slate-700">
                    <CardTitle className="flex items-center gap-2">
                      <Keyboard className="h-5 w-5" />
                      Keyboard Shortcuts
                      {pageName && (
                        <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                          - {pageName}
                        </span>
                      )}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsOpen(false)}
                      aria-label="Close"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </CardHeader>
                  <CardContent className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
                    <div className="space-y-6">
                      {Object.entries(groupedShortcuts).map(([category, categoryShortcuts]) => (
                        <div key={category}>
                          <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {category}
                          </h3>
                          <div className="space-y-2">
                            {categoryShortcuts.map((shortcut, index) => (
                              <div
                                key={index}
                                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50"
                              >
                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                  {shortcut.description}
                                </span>
                                <div className="flex items-center gap-1">
                                  {shortcut.keys.map((key, keyIndex) => (
                                    <span key={keyIndex} className="flex items-center gap-1">
                                      {keyIndex > 0 && (
                                        <span className="text-slate-400">+</span>
                                      )}
                                      <KeyBadge keyName={key} />
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                      {/* Global shortcuts */}
                      <div className="border-t border-slate-200 pt-4 dark:border-slate-700">
                        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                          Global
                        </h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                              Show/hide this help
                            </span>
                            <KeyBadge keyName="?" />
                          </div>
                          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                              Close modal/dialog
                            </span>
                            <KeyBadge keyName="Esc" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

// Predefined shortcuts for common pages
export const developerProfileShortcuts: Shortcut[] = [
  { keys: ['Alt', 'B'], description: 'Back to developers list', category: 'Navigation' },
  { keys: ['Alt', 'W'], description: 'Switch to week view', category: 'Time Period' },
  { keys: ['Alt', 'M'], description: 'Switch to month view', category: 'Time Period' },
  { keys: ['Alt', 'Q'], description: 'Switch to quarter view', category: 'Time Period' },
  { keys: ['Alt', 'Y'], description: 'Switch to year view', category: 'Time Period' },
]

export const releaseDetailShortcuts: Shortcut[] = [
  { keys: ['Alt', 'B'], description: 'Back to releases list', category: 'Navigation' },
  { keys: ['Alt', '1'], description: 'Overview tab', category: 'Tabs' },
  { keys: ['Alt', '2'], description: 'Sprints tab', category: 'Tabs' },
  { keys: ['Alt', '3'], description: 'Metrics tab', category: 'Tabs' },
  { keys: ['Alt', 'E'], description: 'Export as JSON', category: 'Actions' },
]

export const leaderboardShortcuts: Shortcut[] = [
  { keys: ['Alt', 'D'], description: 'Switch to developers tab', category: 'Tabs' },
  { keys: ['Alt', 'T'], description: 'Switch to teams tab', category: 'Tabs' },
  { keys: ['Alt', 'C'], description: 'Open comparison modal', category: 'Actions' },
  { keys: ['Alt', 'X'], description: 'Clear selection', category: 'Actions' },
  { keys: ['Alt', 'E'], description: 'Export data', category: 'Actions' },
  { keys: ['Enter', 'Space'], description: 'Sort by column', category: 'Table Navigation' },
]

export const onboardingShortcuts: Shortcut[] = [
  { keys: ['Alt', 'A'], description: 'Show all statuses', category: 'Filters' },
  { keys: ['Alt', 'P'], description: 'Show in progress', category: 'Filters' },
  { keys: ['Alt', 'R'], description: 'Show at risk', category: 'Filters' },
  { keys: ['Alt', 'C'], description: 'Show completed', category: 'Filters' },
  { keys: ['Alt', 'F'], description: 'Focus search', category: 'Navigation' },
  { keys: ['Alt', 'E'], description: 'Export data', category: 'Actions' },
]
