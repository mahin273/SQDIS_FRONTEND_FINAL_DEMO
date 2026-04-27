import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { authService } from '@/services'

export function ResetPasswordPage() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const token = searchParams.get('token')

    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isSuccess, setIsSuccess] = useState(false)
    const [error, setError] = useState('')

    // If no token in URL, show error state
    if (!token) {
        return (
            <div className="space-y-6">
                <div className="flex flex-col items-center gap-4 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                        <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        Invalid reset link
                    </h1>
                    <p className="text-slate-600 dark:text-slate-400">
                        This password reset link is invalid or has expired.
                        Please request a new one.
                    </p>
                </div>

                <div className="flex flex-col gap-3">
                    <Link to="/forgot-password">
                        <Button className="w-full">Request new reset link</Button>
                    </Link>
                    <Link
                        to="/login"
                        className="flex items-center justify-center gap-2 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to login
                    </Link>
                </div>
            </div>
        )
    }

    // Success state
    if (isSuccess) {
        return (
            <div className="space-y-6">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center gap-4 text-center"
                >
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                        <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        Password reset successful
                    </h1>
                    <p className="text-slate-600 dark:text-slate-400">
                        Your password has been reset successfully.
                        You can now login with your new password.
                    </p>
                </motion.div>

                <Button
                    className="w-full"
                    onClick={() => navigate('/login')}
                >
                    Go to login
                </Button>
            </div>
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        // Validate passwords match
        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        // Validate password strength
        if (password.length < 8) {
            setError('Password must be at least 8 characters long')
            return
        }

        setIsLoading(true)

        try {
            await authService.resetPassword(token, password)
            setIsSuccess(true)
        } catch (err: any) {
            const message =
                err?.response?.data?.message ||
                (err instanceof Error ? err.message : 'Failed to reset password')
            setError(message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="text-center lg:text-left">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    Set new password
                </h1>
                <p className="mt-2 text-slate-600 dark:text-slate-400">
                    Your new password must be at least 8 characters long
                </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400"
                    >
                        {error}
                    </motion.div>
                )}

                <Input
                    type="password"
                    placeholder="New password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    icon={<Lock className="h-4 w-4" />}
                    required
                    minLength={8}
                />

                <Input
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    icon={<Lock className="h-4 w-4" />}
                    required
                    minLength={8}
                />

                <Button type="submit" className="w-full" isLoading={isLoading}>
                    Reset password
                </Button>
            </form>

            {/* Back to login */}
            <Link
                to="/login"
                className="flex items-center justify-center gap-2 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
                <ArrowLeft className="h-4 w-4" />
                Back to login
            </Link>
        </div>
    )
}
