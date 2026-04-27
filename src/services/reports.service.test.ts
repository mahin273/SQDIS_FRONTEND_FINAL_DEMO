import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reportsService } from './reports.service'
import api from './api'

// Mock the api module
vi.mock('./api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        delete: vi.fn(),
    }
}))

describe('reportsService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('create', () => {
        it('should create a report', async () => {
            const mockDto = { title: 'Test Report', type: 'DQS' }
            const mockResponse = { id: '1', ...mockDto }
            vi.mocked(api.post).mockResolvedValue({ data: mockResponse })

            const result = await reportsService.create(mockDto)

            expect(api.post).toHaveBeenCalledWith('/reports', mockDto)
            expect(result).toEqual(mockResponse)
        })
    })

    describe('createPdf', () => {
        it('should create a PDF report', async () => {
            const mockDto = { title: 'Test Report' }
            const mockResponse = { success: true }
            vi.mocked(api.post).mockResolvedValue({ data: mockResponse })

            const result = await reportsService.createPdf(mockDto)

            expect(api.post).toHaveBeenCalledWith('/reports/pdf', mockDto)
            expect(result).toEqual(mockResponse)
        })
    })

    describe('createCsv', () => {
        it('should create a CSV report', async () => {
            const mockDto = { title: 'Test Report' }
            const mockResponse = { success: true }
            vi.mocked(api.post).mockResolvedValue({ data: mockResponse })

            const result = await reportsService.createCsv(mockDto)

            expect(api.post).toHaveBeenCalledWith('/reports/csv', mockDto)
            expect(result).toEqual(mockResponse)
        })
    })

    describe('getAll', () => {
        it('should fetch all reports', async () => {
            const mockData = [{ id: '1' }]
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const result = await reportsService.getAll()

            expect(api.get).toHaveBeenCalledWith('/reports?')
            expect(result).toEqual(mockData)
        })
    })

    describe('getById', () => {
        it('should fetch report by id', async () => {
            const mockData = { id: '1' }
            vi.mocked(api.get).mockResolvedValue({ data: mockData })

            const result = await reportsService.getById('1')

            expect(api.get).toHaveBeenCalledWith('/reports/1')
            expect(result).toEqual(mockData)
        })
    })

    describe('download', () => {
        it('should download report as blob', async () => {
            const mockBlob = new Blob(['test'], { type: 'application/pdf' })
            vi.mocked(api.get).mockResolvedValue({ data: mockBlob })

            const result = await reportsService.download('1')

            expect(api.get).toHaveBeenCalledWith('/reports/1/download', {
                responseType: 'blob',
            })
            expect(result).toEqual(mockBlob)
        })
    })

    describe('retry', () => {
        it('should retry report generation', async () => {
            const mockData = { success: true }
            vi.mocked(api.post).mockResolvedValue({ data: mockData })

            const result = await reportsService.retry('1')

            expect(api.post).toHaveBeenCalledWith('/reports/1/retry')
            expect(result).toEqual(mockData)
        })
    })

    describe('delete', () => {
        it('should delete report', async () => {
            const mockData = { success: true }
            vi.mocked(api.delete).mockResolvedValue({ data: mockData })

            const result = await reportsService.delete('1')

            expect(api.delete).toHaveBeenCalledWith('/reports/1')
            expect(result).toEqual(mockData)
        })
    })
})
