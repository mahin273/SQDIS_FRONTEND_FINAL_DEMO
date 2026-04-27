import { describe, it, expect, vi, beforeEach } from 'vitest'
import { notificationsService } from './notifications.service'
import api from './api'

// Mock the api module
vi.mock('./api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    }
}))

describe('notificationsService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('getAll', () => {
        it('should fetch all notifications with default params', async () => {
            const mockData = [{ id: '1', message: 'test' }]
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const result = await notificationsService.getAll()

            expect(api.get).toHaveBeenCalledWith('/notifications?')
            expect(result).toEqual(mockData)
        })

        it('should fetch notifications with filters', async () => {
            const mockData = [{ id: '1', message: 'test' }]
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const filters = {
                type: 'alert',
                isRead: false,
                page: 1,
                limit: 10
            }

            await notificationsService.getAll(filters)

            expect(api.get).toHaveBeenCalledWith(expect.stringContaining('type=alert'))
            expect(api.get).toHaveBeenCalledWith(expect.stringContaining('isRead=false'))
            expect(api.get).toHaveBeenCalledWith(expect.stringContaining('page=1'))
        })
    })

    describe('getById', () => {
        it('should fetch notification by id', async () => {
            const mockData = { id: '1', message: 'test' }
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const result = await notificationsService.getById('1')

            expect(api.get).toHaveBeenCalledWith('/notifications/1')
            expect(result).toEqual(mockData)
        })
    })

    describe('getUnreadCount', () => {
        it('should fetch unread count', async () => {
            const mockData = { count: 5 }
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const result = await notificationsService.getUnreadCount()

            expect(api.get).toHaveBeenCalledWith('/notifications/unread-count')
            expect(result).toEqual(mockData)
        })
    })

    describe('markAsRead', () => {
        it('should mark notification as read', async () => {
            const mockData = { success: true }
            vi.mocked(api.patch).mockResolvedValue({ data: mockData })

            const result = await notificationsService.markAsRead('1')

            expect(api.patch).toHaveBeenCalledWith('/notifications/1/read')
            expect(result).toEqual(mockData)
        })
    })

    describe('markAllAsRead', () => {
        it('should mark all notifications as read', async () => {
            const mockData = { success: true }
            vi.mocked(api.post).mockResolvedValue({ data: mockData })

            const result = await notificationsService.markAllAsRead()

            expect(api.post).toHaveBeenCalledWith('/notifications/read-all')
            expect(result).toEqual(mockData)
        })
    })

    describe('delete', () => {
        it('should delete notification', async () => {
            const mockData = { success: true }
            vi.mocked(api.delete).mockResolvedValue({ data: mockData })

            const result = await notificationsService.delete('1')

            expect(api.delete).toHaveBeenCalledWith('/notifications/1')
            expect(result).toEqual(mockData)
        })
    })
})
