import { create } from 'zustand'
import type { Notification } from '@/types'
import { notificationsService } from '@/services'

interface NotificationState {
    notifications: Notification[]
    unreadCount: number
    isLoading: boolean
    error: string | null

    // Actions
    fetchNotifications: () => Promise<void>
    fetchUnreadCount: () => Promise<void>
    markAsRead: (id: string) => Promise<void>
    markAllAsRead: () => Promise<void>
    removeNotification: (id: string) => Promise<void>
    clearError: () => void
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    error: null,

    fetchNotifications: async () => {
        set({ isLoading: true, error: null })
        try {
            const data = await notificationsService.getAll()
            const items = Array.isArray(data) ? data : data.items ?? []
            set({ notifications: items, isLoading: false })
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Failed to fetch notifications'
            set({ error: message, isLoading: false })
        }
    },

    fetchUnreadCount: async () => {
        try {
            const data = await notificationsService.getUnreadCount()
            set({ unreadCount: typeof data === 'number' ? data : data.count ?? 0 })
        } catch {
            // Silently fail — unread badge is non‑critical
        }
    },

    markAsRead: async (id: string) => {
        try {
            await notificationsService.markAsRead(id)
            set({
                notifications: get().notifications.map((n) =>
                    n.id === id ? { ...n, isRead: true } : n,
                ),
                unreadCount: Math.max(0, get().unreadCount - 1),
            })
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Failed to mark notification as read'
            set({ error: message })
        }
    },

    markAllAsRead: async () => {
        try {
            await notificationsService.markAllAsRead()
            set({
                notifications: get().notifications.map((n) => ({ ...n, isRead: true })),
                unreadCount: 0,
            })
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Failed to mark all as read'
            set({ error: message })
        }
    },

    removeNotification: async (id: string) => {
        try {
            await notificationsService.delete(id)
            const removed = get().notifications.find((n) => n.id === id)
            set({
                notifications: get().notifications.filter((n) => n.id !== id),
                unreadCount: removed && !removed.isRead
                    ? Math.max(0, get().unreadCount - 1)
                    : get().unreadCount,
            })
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Failed to delete notification'
            set({ error: message })
        }
    },

    clearError: () => {
        set({ error: null })
    },
}))
