import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, Loader2, ArrowRight, Building2 } from 'lucide-react'
import { Button } from '@/components/ui'
import { useAuth } from '@/hooks'
import { organizationService } from '@/services'
import { Invitation } from '@/types'

export function AcceptInvitationPage() {
    const { token } = useParams<{ token: string }>()
    const navigate = useNavigate()
    const { isAuthenticated, user } = useAuth()

    const [invitation, setInvitation] = useState<Invitation | null>(null)
    const [loading, setLoading] = useState(true)
    const [accepting, setAccepting] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchInvitation = async () => {
            if (!token) return
            try {
                const data = await organizationService.getInvitation(token)
                setInvitation(data)
            } catch (err: unknown) {
                const error = err as any;
                setError(error.response?.data?.message || 'Invalid or expired invitation')
            } finally {
                setLoading(false)
            }
        }

        fetchInvitation()
    }, [token])

    const handleAccept = async () => {
        if (!token) return
        setAccepting(true)
        try {
            await organizationService.acceptInvitation(token)
            navigate('/dashboard')
        } catch (err: unknown) {
            const error = err as any;
            setError(error.response?.data?.message || 'Failed to accept invitation')
            setAccepting(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-violet-500 animate-spin" />
            </div>
        )
    }

    if (error || !invitation) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center"
                >
                    <div className="h-12 w-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
                        <AlertCircle className="h-6 w-6 text-red-500" />
                    </div>
                    <h2 className="text-xl font-semibold text-white mb-2">Invitation Error</h2>
                    <p className="text-slate-400 mb-6">{error || 'Invitation not found'}</p>
                    <Button onClick={() => navigate('/')} variant="outline" className="w-full">
                        Go Home
                    </Button>
                </motion.div>
            </div>
        )
    }

    return (
        <div className="min-h-screen relative overflow-hidden bg-slate-950 flex items-center justify-center p-4">
            {/* Background Ambience */}
            <div className="absolute inset-0 bg-gradient-to-br from-violet-950 via-slate-950 to-indigo-950" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative max-w-md w-full"
            >
                <div className="absolute -inset-1 bg-gradient-to-r from-violet-500/20 via-indigo-500/20 to-purple-500/20 rounded-3xl blur-xl" />
                <div className="relative bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">

                    <div className="text-center mb-8">
                        <div className="h-16 w-16 mx-auto bg-gradient-to-br from-violet-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-violet-500/20 mb-6">
                            <Building2 className="h-8 w-8 text-white" />
                        </div>

                        <h1 className="text-2xl font-bold text-white mb-2">Join {invitation.organization?.name || 'Organization'}</h1>
                        <p className="text-slate-400">
                            You've been invited to join the team on SQDIS
                        </p>
                    </div>

                    <div className="space-y-6">
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-center gap-4">
                            <div className="h-10 w-10 rounded-full bg-violet-500/20 flex items-center justify-center text-violet-400 font-medium">
                                {invitation.email[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-300">Invited as</p>
                                <p className="text-sm text-white font-medium truncate">{invitation.email}</p>
                            </div>
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        </div>

                        {isAuthenticated ? (
                            <div className="space-y-4">
                                <Button
                                    onClick={handleAccept}
                                    isLoading={accepting}
                                    className="w-full h-12 text-base font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-500/25 rounded-xl"
                                >
                                    Accept Invitation <ArrowRight className="ml-2 h-5 w-5" />
                                </Button>
                                <p className="text-xs text-center text-slate-500">
                                    Signed in as <span className="text-slate-300">{user?.email}</span>
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <Button
                                    onClick={() => navigate(`/login?redirect=/invitations/${token}`)}
                                    className="w-full h-12 text-base font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-500/25 rounded-xl"
                                >
                                    Log in to Accept
                                </Button>
                                <Button
                                    onClick={() => navigate(`/register?redirect=/invitations/${token}`)}
                                    variant="outline"
                                    className="w-full h-12 border-white/10 hover:bg-white/5 text-white"
                                >
                                    Create Account
                                </Button>
                                <p className="text-xs text-center text-slate-500 mt-4">
                                    You must be logged in to accept this invitation
                                </p>
                            </div>
                        )}
                    </div>

                </div>
            </motion.div>
        </div>
    )
}
