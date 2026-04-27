import { useNavigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/stores/authStore'

export function ForbiddenPage() {
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <Card className="max-w-md w-full mx-4">
        <CardContent className="p-8 text-center">
          <ShieldAlert className="mx-auto h-16 w-16 text-red-500 mb-4" />
          <h1 className="text-3xl font-bold text-white mb-2">403</h1>
          <h2 className="text-xl font-semibold text-white mb-4">Access Denied</h2>
          <p className="text-zinc-400 mb-4">
            You don't have permission to access this page.
          </p>
          {user?.role && (
            <div className="text-sm text-zinc-500 mb-6">
              Your current role: <Badge variant="secondary">{user.role}</Badge>
            </div>
          )}
          <Button 
            variant="primary"
            onClick={() => navigate('/dashboard')}
          >
            Go to Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
