import axios from 'axios'

const axiosInstance = axios.create({
    baseURL: 'http://localhost:3000/api',
    headers: {
        'Content-Type': 'application/json',
    },
})

// Request interceptor
axiosInstance.interceptors.request.use(
    (config) => {
        // Add auth token if available
        const token = localStorage.getItem('auth_token')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error) => Promise.reject(error)
)

// Response interceptor
axiosInstance.interceptors.response.use(
    (response: any) => response.data,
    (error: any) => {
        console.error('API Error:', error.response?.data || error.message)
        return Promise.reject(error)
    }
)

const api = {
    client: axiosInstance,

    // Generic HTTP methods
    async get(url: string) {
        return await this.client.get(url);
    },

    async post(url: string, data?: any) {
        return await this.client.post(url, data);
    },

    async put(url: string, data?: any) {
        return await this.client.put(url, data);
    },

    async delete(url: string) {
        return await this.client.delete(url);
    },

    // Credentials
    async getCredentials() {
        const response = await this.client.get('/credentials');
        return response.data;
    },

    async getCredential(id: string) {
        const response = await this.client.get(`/credentials/${id}`);
        return response.data;
    },

    async createCredential(data: any) {
        const response = await this.client.post('/credentials', data);
        return response.data;
    },

    async updateCredential(id: string, data: any) {
        const response = await this.client.put(`/credentials/${id}`, data);
        return response.data;
    },

    async deleteCredential(id: string) {
        await this.client.delete(`/credentials/${id}`);
    },
};

export default api

// Types
export interface Workflow {
    id: string
    name: string
    nodes: any[]
    connections: any[]
    settings?: any
    active: boolean
    createdAt: string
    updatedAt: string
}

export interface Execution {
    id: string
    workflowId: string
    status: 'pending' | 'running' | 'completed' | 'failed'
    result?: any
    error?: string
    createdAt: string
}
