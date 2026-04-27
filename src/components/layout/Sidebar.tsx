import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Settings,
  X,
  Zap,
  Hexagon
} from 'lucide-react'
import { useUIStore } from '@/stores'
import { cn } from '@/lib/utils'
import { Tooltip } from '@/components/ui'
import { useFilteredNavigation } from '@/rbac/hooks'
import type { NavItemConfig } from '@/rbac/navigationConfig'

// Main navigation labels for filtering
const MAIN_NAV_LABELS = ['Dashboard', 'Teams', 'Projects', 'Leaderboard', 'Reviews', 'Sprints', 'Goals']

// Secondary navigation labels for filtering
const SECONDARY_NAV_LABELS = ['Alerts', 'Tech Debt', 'Onboarding', 'Reports', 'Audit Logs', 'Audit Analytics', 'Real-Time Monitor']

function NavItemComponent({ item, collapsed }: { item: NavItemConfig; collapsed: boolean }) {
  const location = useLocation()
  const isActive = location.pathname === item.path

  const linkContent = (
    <NavLink
      to={item.path}
      className={cn(
        'group relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-300 outline-none overflow-hidden',
        isActive
          ? 'text-white'
          : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/5',
        collapsed && 'justify-center px-2'
      )}
    >
      {isActive && (
        <motion.div
          layoutId="nav-bg"
          className="absolute inset-0 bg-gradient-to-r from-primary/20 to-primary/0 border-l-2 border-primary"
          transition={{ duration: 0.2 }}
        />
      )}

      <span className={cn("relative z-10", isActive ? "text-primary drop-shadow-[0_0_8px_rgba(139,92,246,0.6)]" : "")}>
        {item.icon}
      </span>

      {!collapsed && (
        <span className="relative z-10 transition-transform duration-300 group-hover:translate-x-1">
          {item.label}
        </span>
      )}
    </NavLink>
  )

  if (collapsed) {
    return (
      <Tooltip content={item.label} side="right">
        {linkContent}
      </Tooltip>
    )
  }

  return linkContent
}

export function Sidebar() {
  const { sidebarOpen, sidebarCollapsed, setSidebarOpen, setSidebarCollapsed } = useUIStore()
  
  // Get filtered navigation items based on user permissions
  const filteredNavItems = useFilteredNavigation()
  
  // Split filtered items into main and secondary sections
  const mainNavItems = filteredNavItems.filter(item => 
    MAIN_NAV_LABELS.includes(item.label)
  )
  
  const secondaryNavItems = filteredNavItems.filter(item =>
    SECONDARY_NAV_LABELS.includes(item.label)
  )

  return (
    <>
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 lg:hidden backdrop-blur-md"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{
          width: sidebarCollapsed ? 80 : 280,
          x: sidebarOpen ? 0 : -280,
        }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'fixed left-4 top-4 bottom-4 z-50 flex flex-col rounded-3xl glass-panel',
          'lg:relative lg:left-0 lg:top-0 lg:bottom-0 lg:h-full lg:rounded-none lg:border-r-0 lg:bg-transparent lg:shadow-none lg:glass-panel-none lg:border-r lg:border-white/5',
          !sidebarOpen && 'lg:translate-x-0'
        )}
      >
        {/* Logo Area */}
        <div className="flex h-20 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-[0_0_15px_rgba(99,102,241,0.5)]">
              <Hexagon className="h-6 w-6 text-white" />
              <div className="absolute -inset-1 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 blur opacity-40"></div>
            </div>
            {!sidebarCollapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col"
              >
                <span className="text-xl font-bold tracking-tight text-white font-mono">SQDIS</span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-[0.2em]">Intelligence</span>
              </motion.div>
            )}
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 scrollbar-none">
          <div className="space-y-8">
            <div className="space-y-1">
              {mainNavItems.map((item) => (
                <NavItemComponent key={item.path} item={item} collapsed={sidebarCollapsed} />
              ))}
            </div>

            {secondaryNavItems.length > 0 && (
              <div className="space-y-1">
                {!sidebarCollapsed && <div className="px-4 mb-3 text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Analytics</div>}
                {secondaryNavItems.map((item) => (
                  <NavItemComponent key={item.path} item={item} collapsed={sidebarCollapsed} />
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Bottom Actions */}
        <div className="p-4">
          {!sidebarCollapsed && (
            <div className="relative group mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900/50 to-purple-900/50 border border-white/5 p-4">
              <div className="absolute -right-4 -top-4 h-16 w-16 bg-primary/20 blur-2xl rounded-full"></div>
              <div className="flex items-center gap-3 relative z-10">
                <Zap className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                <div>
                  <div className="text-xs font-bold text-white">Pro Plan</div>
                  <div className="text-[10px] text-zinc-400">access all features</div>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="flex w-full items-center justify-center rounded-xl bg-white/5 p-3 text-zinc-400 transition-all hover:bg-white/10 hover:text-white"
          >
            <Settings className={cn("h-5 w-5 transition-transform duration-500", sidebarCollapsed && "rotate-180")} />
          </button>
        </div>
      </motion.aside>
    </>
  )
}
