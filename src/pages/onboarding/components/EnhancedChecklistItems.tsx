import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, Circle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { onboardingService } from '@/services'

/**
 * Checklist item data structure
 */
interface ChecklistItem {
  /**
   * Unique identifier for the checklist item
   */
  id: string
  /**
   * Title of the checklist item
   */
  title: string
  /**
   * Description of the checklist item
   */
  description: string
  /**
   * Whether the item is completed
   */
  isCompleted: boolean
  /**
   * Date when the item was completed (null if not completed)
   */
  completedAt: string | null
}

/**
 * Props for the EnhancedChecklistItems component
 */
interface EnhancedChecklistItemsProps {
  /**
   * ID of the onboarding record
   */
  onboardingId: string
  /**
   * List of checklist items to display
   */
  items: ChecklistItem[]
  /**
   * Callback when an item is updated
   */
  onUpdate: (itemId: string, completed: boolean) => Promise<void>
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/**
 * EnhancedChecklistItems component displays and manages onboarding checklist items
 * 
 * Features:
 * - Display checklist with completion status
 * - Mark items as complete/incomplete
 * - Show completion dates
 * - Calculate and display progress percentage
 * - Animated progress bar
 * - Loading states for individual items
 * - Error handling with user feedback
 * 
 * @example
 * ```tsx
 * <EnhancedChecklistItems 
 *   onboardingId="onboarding-123"
 *   items={checklistItems}
 *   onUpdate={handleItemUpdate}
 * />
 * ```
 */
export function EnhancedChecklistItems({
  onboardingId,
  items,
  onUpdate,
}: EnhancedChecklistItemsProps) {
  const [loadingItems, setLoadingItems] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  // Calculate progress percentage
  const completedCount = items.filter((item) => item.isCompleted).length
  const progressPercentage = items.length > 0 ? (completedCount / items.length) * 100 : 0

  const handleToggleItem = async (itemId: string, currentStatus: boolean) => {
    // Add to loading set
    setLoadingItems((prev) => new Set(prev).add(itemId))
    setError(null)

    try {
      // Call the API to update the item
      await onboardingService.updateChecklistItem(onboardingId, itemId, {
        completed: !currentStatus,
      })

      // Call the parent's onUpdate callback
      await onUpdate(itemId, !currentStatus)
    } catch (err) {
      console.error('Failed to update checklist item:', err)
      setError('Failed to update checklist item. Please try again.')
    } finally {
      // Remove from loading set
      setLoadingItems((prev) => {
        const newSet = new Set(prev)
        newSet.delete(itemId)
        return newSet
      })
    }
  }

  if (items.length === 0) {
    return (
      <div className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
        No checklist items available
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Progress Summary */}
      <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800/50">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Checklist Progress
          </span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {completedCount} / {items.length} ({Math.round(progressPercentage)}%)
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
          />
        </div>
      </div>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checklist Items */}
      <div className="space-y-2">
        {items.map((item) => {
          const isLoading = loadingItems.has(item.id)

          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'group flex items-start gap-3 rounded-lg border p-3 transition-all hover:shadow-sm',
                item.isCompleted
                  ? 'border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-900/10'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/50'
              )}
            >
              {/* Checkbox Button */}
              <button
                onClick={() => handleToggleItem(item.id, item.isCompleted)}
                disabled={isLoading}
                className={cn(
                  'mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all',
                  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                  item.isCompleted
                    ? 'border-green-500 bg-green-500 text-white hover:bg-green-600'
                    : 'border-slate-300 bg-white hover:border-blue-500 dark:border-slate-600 dark:bg-slate-700',
                  isLoading && 'cursor-not-allowed opacity-50'
                )}
                aria-label={
                  item.isCompleted
                    ? `Mark "${item.title}" as incomplete`
                    : `Mark "${item.title}" as complete`
                }
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : item.isCompleted ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Circle className="h-4 w-4 opacity-0 group-hover:opacity-50" />
                )}
              </button>

              {/* Item Content */}
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    'text-sm font-medium transition-all',
                    item.isCompleted
                      ? 'text-slate-500 line-through dark:text-slate-400'
                      : 'text-slate-900 dark:text-slate-100'
                  )}
                >
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {item.description}
                </p>
                {item.completedAt && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    transition={{ duration: 0.2 }}
                    className="mt-1.5 flex items-center gap-1 text-xs text-green-600 dark:text-green-400"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Completed on {formatDate(item.completedAt)}
                  </motion.p>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
