import { describe, it, expect, vi, beforeEach } from 'vitest'
import { commitsService } from './commits.service'
import api from './api'

// Mock the api module
vi.mock('./api', () => ({
    default: {
        get: vi.fn(),
    }
}))

describe('commitsService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('getAll', () => {
        it('should fetch all commits with params', async () => {
            const mockData = [{ id: '1', message: 'test' }]
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const params = {
                page: 1,
                limit: 10,
                classification: 'bug_fix'
            }

            const result = await commitsService.getAll(params)

            expect(api.get).toHaveBeenCalledWith('/commits', { params })
            expect(result).toEqual(mockData)
        })
    })

    describe('getById', () => {
        it('should fetch commit by id', async () => {
            const mockData = { id: '1', message: 'test' }
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const result = await commitsService.getById('1')

            expect(api.get).toHaveBeenCalledWith('/commits/1')
            expect(result).toEqual(mockData)
        })
    })

    describe('getStats', () => {
        it('should fetch commit stats', async () => {
            const mockData = { total: 100 }
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const params = { groupBy: 'day' } as const

            const result = await commitsService.getStats(params)

            expect(api.get).toHaveBeenCalledWith('/commits/stats', { params })
            expect(result).toEqual(mockData)
        })
    })

    describe('getHeatmap', () => {
        it('should fetch commit heatmap', async () => {
            const mockData = [{ date: '2023-01-01', count: 5 }]
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const params = { repositoryId: 'repo-1' }

            const result = await commitsService.getHeatmap(params)

            expect(api.get).toHaveBeenCalledWith('/commits/heatmap', { params })
            expect(result).toEqual(mockData)
        })
    })
})
