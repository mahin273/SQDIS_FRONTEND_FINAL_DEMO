import { motion, AnimatePresence } from 'framer-motion'
import { WifiOff, Wifi } from 'lucide-react'
import { useNetworkStatus } from '@/hooks/useNetworkStatus'

/**
 * Banner component that displays network connectivity warnings
 * Implements Requirement 7.4: Display connectivity warning banner when offline
 */
export function ConnectivityBanner() {
  const { isOnline } = useNetworkStatus()

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
        >
          <div className="bg-amber-500 dark:bg-amber-600">
            <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex items-center justify-center gap-3 text-white">
                <WifiOff className="h-5 w-5" aria-hidden="true" />
                <p className="text-sm font-medium">
                  You are currently offline. Some features may be unavailable.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
