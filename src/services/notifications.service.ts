import api from './api'

export interface NotificationFilters {
    type?: string
    isRead?: boolean
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
}

export const notificationsService = {
    async getAll(filters?: NotificationFilters) {
        const params = new URLSearchParams()
        if (filters?.type) params.append('type', filters.type)
        if (filters?.isRead !== undefined)
            params.append('isRead', String(filters.isRead))
        if (filters?.startDate) params.append('startDate', filters.startDate)
        if (filters?.endDate) params.append('endDate', filters.endDate)
        if (filters?.page) params.append('page', filters.page.toString())
        if (filters?.limit) params.append('limit', filters.limit.toString())

        const response = await api.get(`/notifications?${params.toString()}`)
        return response.data
    },

    async getById(id: string) {
        const response = await api.get(`/notifications/${id}`)
        return response.data
    },

    async getUnreadCount() {
        const response = await api.get('/notifications/unread-count')
        return response.data
    },

    async markAsRead(id: string) {
        const response = await api.patch(`/notifications/${id}/read`)
        return response.data
    },

    async markAllAsRead() {
        const response = await api.post('/notifications/read-all')
        return response.data
    },

    async delete(id: string) {
        const response = await api.delete(`/notifications/${id}`)
        return response.data
    },
}
