import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Check, Trash2, Calendar, MessageSquare, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import { format } from 'date-fns'
import { useNotificationStore } from '@/stores'
import { Button } from '@/components/ui'

const getIconForType = (type: string) => {
    switch (type) {
        case 'ALERT':
        case 'ANOMALY':
            return <AlertTriangle className="h-5 w-5 text-amber-500" />
        case 'SUCCESS':
        case 'ACHIEVEMENT':
            return <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        case 'SYSTEM':
            return <Info className="h-5 w-5 text-blue-500" />
        default:
            return <MessageSquare className="h-5 w-5 text-slate-500" />
    }
}

export const NotificationsPage = () => {
    const {
        notifications,
        unreadCount,
        isLoading,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        removeNotification
    } = useNotificationStore()

    const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL')

    useEffect(() => {
        fetchNotifications()
    }, [fetchNotifications])

    const filteredNotifications = filter === 'ALL'
        ? notifications
        : notifications.filter(n => !n.isRead)

    if (isLoading && notifications.length === 0) {
        return (
            <div className="p-8 flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        Notifications
                    </h1>
                    <p className="text-slate-400 mt-1">
                        Stay updated with your latest alerts and activities
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex bg-slate-800/50 p-1 rounded-lg border border-white/5">
                        <button
                            onClick={() => setFilter('ALL')}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${filter === 'ALL'
                                ? 'bg-primary-500/10 text-primary-400 shadow-sm'
                                : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setFilter('UNREAD')}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${filter === 'UNREAD'
                                ? 'bg-primary-500/10 text-primary-400 shadow-sm'
                                : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            Unread
                            {unreadCount > 0 && (
                                <span className="bg-primary-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                    </div>
                    {unreadCount > 0 && (
                        <Button
                            variant="outline"
                            onClick={() => markAllAsRead()}
                            className="border-white/10 hover:bg-white/5"
                        >
                            <Check className="h-4 w-4 mr-2" />
                            Mark all read
                        </Button>
                    )}
                </div>
            </div>

            <div className="bg-slate-900/50 border border-white/5 rounded-xl overflow-hidden backdrop-blur-sm">
                {filteredNotifications.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="bg-slate-800/50 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Bell className="h-8 w-8 text-slate-500" />
                        </div>
                        <h3 className="text-lg font-medium text-white mb-1">No notifications</h3>
                        <p className="text-slate-400">
                            {filter === 'UNREAD'
                                ? "You're all caught up! No unread notifications."
                                : "You don't have any notifications yet."}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        <AnimatePresence initial={false}>
                            {filteredNotifications.map((notification) => (
                                <motion.div
                                    key={notification.id}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className={`p-4 hover:bg-white/[0.02] transition-colors group ${!notification.isRead ? 'bg-primary-500/[0.03]' : ''
                                        }`}
                                >
                                    <div className="flex gap-4">
                                        <div className={`mt-1 h-10 w-10 rounded-lg flex items-center justify-center border border-white/5 bg-slate-800/50 shrink-0`}>
                                            {getIconForType(notification.type)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <h4 className={`text-sm font-medium truncate pr-4 ${!notification.isRead ? 'text-white' : 'text-slate-300'}`}>
                                                        {notification.title}
                                                    </h4>
                                                    <p className="text-sm text-slate-400 mt-0.5 line-clamp-2">
                                                        {notification.message}
                                                    </p>
                                                </div>
                                                <span className="text-xs text-slate-500 whitespace-nowrap flex items-center gap-1.5 pt-0.5">
                                                    <Calendar className="h-3 w-3" />
                                                    {format(new Date(notification.createdAt), 'MMM d, h:mm a')}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {!notification.isRead && (
                                                    <button
                                                        onClick={() => markAsRead(notification.id)}
                                                        className="text-xs font-medium text-primary-400 hover:text-primary-300 flex items-center gap-1.5 px-2 py-1 rounded bg-primary-500/10 hover:bg-primary-500/20 transition-colors"
                                                    >
                                                        <Check className="h-3 w-3" />
                                                        Mark as read
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => removeNotification(notification.id)}
                                                    className="text-xs font-medium text-rose-400 hover:text-rose-300 flex items-center gap-1.5 px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                        {!notification.isRead && (
                                            <div className="mt-2 h-2 w-2 rounded-full bg-primary-500 shrink-0" />
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    )
}
