import api from './api'

export const coverageService = {
    async upload(file: File, repositoryId: string, commitSha?: string, branch?: string) {
        const formData = new FormData()
        formData.append('file', file)

        // Add query params manually as FormData is for body
        const params = new URLSearchParams()
        params.append('repositoryId', repositoryId)
        if (commitSha) params.append('commitSha', commitSha)
        if (branch) params.append('branch', branch)

        const response = await api.post(`/coverage/upload?${params.toString()}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        })
        return response.data
    },

    async getAll(params?: {
        repositoryId?: string
        startDate?: string
        endDate?: string
        branch?: string
        limit?: number
        offset?: number
    }) {
        const response = await api.get('/coverage', { params })
        return response.data
    },

    async getById(id: string) {
        const response = await api.get(`/coverage/${id}`)
        return response.data
    },

    async getLatest(repositoryId: string) {
        const response = await api.get(`/coverage/latest/${repositoryId}`)
        return response.data
    },
}
