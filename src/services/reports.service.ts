import api from './api'

export interface ReportFilters {
    type?: string
    status?: string
    startDate?: string
    endDate?: string
    repositoryId?: string
    page?: number
    limit?: number
}

export interface CreateReportDto {
    title: string
    type: string
    repositoryIds?: string[]
    teamIds?: string[]
    startDate?: string
    endDate?: string
}

export const reportsService = {
    async create(dto: CreateReportDto) {
        const response = await api.post('/reports', dto)
        return response.data
    },

    async createPdf(dto: Omit<CreateReportDto, 'type'>) {
        const response = await api.post('/reports/pdf', dto)
        return response.data
    },

    async createCsv(dto: Omit<CreateReportDto, 'type'>) {
        const response = await api.post('/reports/csv', dto)
        return response.data
    },

    async getAll(filters?: ReportFilters) {
        const params = new URLSearchParams()
        if (filters?.type) params.append('type', filters.type)
        if (filters?.status) params.append('status', filters.status)
        if (filters?.startDate) params.append('startDate', filters.startDate)
        if (filters?.endDate) params.append('endDate', filters.endDate)
        if (filters?.repositoryId)
            params.append('repositoryId', filters.repositoryId)
        if (filters?.page) params.append('page', filters.page.toString())
        if (filters?.limit) params.append('limit', filters.limit.toString())

        const response = await api.get(`/reports?${params.toString()}`)
        return response.data
    },

    async getById(id: string) {
        const response = await api.get(`/reports/${id}`)
        return response.data
    },

    async download(id: string) {
        const response = await api.get(`/reports/${id}/download`, {
            responseType: 'blob',
        })
        return response.data
    },

    async retry(id: string) {
        const response = await api.post(`/reports/${id}/retry`)
        return response.data
    },

    async delete(id: string) {
        const response = await api.delete(`/reports/${id}`)
        return response.data
    },
}
