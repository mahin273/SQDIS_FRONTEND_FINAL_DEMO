import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { ConnectivityBanner } from '@/components/common/ConnectivityBanner'
import { useUIStore } from '@/stores'
import { cn } from '@/lib/utils'

export function MainLayout() {
  const { sidebarOpen, sidebarCollapsed } = useUIStore()

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background text-foreground selection:bg-primary/30">

      {/* Background Effects */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-grid-pattern opacity-100" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/20 blur-[120px] rounded-full mix-blend-screen opacity-50 animate-pulse" />
      </div>

      <div className="relative z-10 flex h-screen">
        {/* Sidebar (Floating) */}
        <Sidebar />

        {/* Main Content Wrapper */}
        <div
          className={cn(
            'flex flex-1 flex-col transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
            sidebarOpen && !sidebarCollapsed && 'lg:ml-64',
            sidebarOpen && sidebarCollapsed && 'lg:ml-20'
          )}
        >
          <Header />
          
          {/* Connectivity Banner */}
          <ConnectivityBanner />

          {/* Page Content Scrollable Area */}
          <main className="flex-1 overflow-auto p-4 md:p-8 scrollbar-hide">
            <div className="mx-auto max-w-7xl animate-in fade-in zoom-in-95 duration-500">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
