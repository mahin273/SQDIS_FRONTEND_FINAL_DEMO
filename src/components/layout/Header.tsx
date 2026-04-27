import { Menu, Bell, Search, ChevronDown, Command, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore, useUIStore, useOrganizationStore } from '@/stores'
import { Avatar, Dropdown, DropdownItem, DropdownDivider } from '@/components/ui'

export function Header() {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { sidebarOpen, setSidebarOpen } = useUIStore()
  const { currentOrganization, organizations, switchOrganization } = useOrganizationStore()

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between px-4 md:px-8 py-4 pointer-events-none">
      <div className="flex-1 pointer-events-auto">
        {/* Mobile Toggle */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="mr-4 rounded-xl p-2 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden glass-panel"
        >
          <Menu className="h-6 w-6" />
        </button>

        {/* Global Search Pill */}
        <div className="hidden md:flex items-center max-w-xl">
          <div className="group relative w-full rounded-2xl bg-black/40 border border-white/5 backdrop-blur-xl shadow-lg transition-all focus-within:ring-2 focus-within:ring-primary/50 focus-within:border-primary/50">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500 group-hover:text-primary transition-colors" />
            <input
              type="text"
              placeholder="Search anything... (Ctrl+K)"
              className="h-12 w-full bg-transparent pl-11 pr-4 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
              <kbd className="hidden sm:inline-flex h-6 items-center gap-1 rounded bg-white/5 px-2 font-mono text-[10px] font-medium text-zinc-500 border border-white/5">
                ⌘K
              </kbd>
            </div>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3 pointer-events-auto">
        {/* Organization Switcher (Glass Pill) */}
        <Dropdown
          trigger={
            <button className="hidden md:flex items-center gap-2 rounded-xl bg-black/20 border border-white/5 px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:border-white/10 hover:text-white transition-all backdrop-blur-md">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
                <Command className="h-3 w-3 text-white" />
              </div>
              <span className="max-w-[100px] truncate">{currentOrganization?.name || 'Select Org'}</span>
              <ChevronDown className="h-3 w-3 text-zinc-500" />
            </button>
          }
        >
          {organizations.map((org) => (
            <DropdownItem key={org.id} onClick={() => switchOrganization(org.id)}>
              {org.name}
            </DropdownItem>
          ))}
          <DropdownDivider />
          <DropdownItem onClick={() => navigate('/setup/organization')}>
            <Plus className="h-4 w-4 mr-2" />
            Create Organization
          </DropdownItem>
        </Dropdown>

        <button className="relative rounded-xl bg-black/20 border border-white/5 p-3 text-zinc-400 hover:bg-white/10 hover:text-primary transition-all backdrop-blur-md">
          <Bell className="h-5 w-5" />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 animate-pulse box-content border-2 border-black"></span>
        </button>

        {/* User Profile */}
        <Dropdown
          align="right"
          trigger={
            <button className="pl-1 pr-1 py-1 flex items-center gap-3 rounded-full bg-black/20 border border-white/5 hover:bg-white/5 hover:border-white/10 transition-all backdrop-blur-md">
              <Avatar
                src={user?.avatarUrl}
                alt={user?.name}
                className="h-9 w-9 ring-2 ring-black"
              />
              <ChevronDown className="h-4 w-4 text-zinc-500 mr-2" />
            </button>
          }
        >
          <div className="p-2">
            <div className="flex items-center gap-3 p-2 mb-2 rounded-lg bg-white/5">
              <Avatar src={user?.avatarUrl} size="sm" />
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white">{user?.name}</span>
                <span className="text-xs text-zinc-500">{user?.email}</span>
              </div>
            </div>
            <DropdownItem onClick={() => navigate('/settings/profile')}>Profile</DropdownItem>
            <DropdownItem onClick={() => navigate('/settings')}>Settings</DropdownItem>
            <DropdownItem danger onClick={() => logout()}>Log out</DropdownItem>
          </div>
        </Dropdown>
      </div>
    </header>
  )
}
