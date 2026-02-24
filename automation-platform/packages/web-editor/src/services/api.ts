/**
 * API Client - Axios-based service for backend communication
 */

import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'Content-Type': 'application/json',
            },
            timeout: 30000,
        });

        // Request interceptor (for auth tokens)
        this.client.interceptors.request.use(
            (config) => {
                const token = localStorage.getItem('auth_token');
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            },
            (error) => Promise.reject(error)
        );

        // Response interceptor (for error handling)
        this.client.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => {
                if (error.response?.status === 401) {
                    // Token expired or invalid
                    localStorage.removeItem('auth_token');
                    window.location.href = '/login';
                }
                return Promise.reject(error);
            }
        );
    }

    // Workflows
    async getWorkflows() {
        const response = await this.client.get('/workflows');
        return response.data;
    }

    async getWorkflow(id: string) {
        const response = await this.client.get(`/workflows/${id}`);
        return response.data;
    }

    async createWorkflow(data: {
        name: string;
        nodes: any[];
        connections: any[];
        settings?: any;
    }) {
        const response = await this.client.post('/workflows', data);
        return response.data;
    }

    async updateWorkflow(id: string, data: {
        name?: string;
        nodes?: any[];
        connections?: any[];
        settings?: any;
        active?: boolean;
    }) {
        const response = await this.client.put(`/workflows/${id}`, data);
        return response.data;
    }

    async deleteWorkflow(id: string) {
        await this.client.delete(`/workflows/${id}`);
    }

    async executeWorkflow(id: string, mode: 'manual' | 'trigger' = 'manual') {
        const response = await this.client.post(`/workflows/${id}/execute`, { mode });
        return response.data;
    }

    // Executions
    async getExecutions(params?: {
        workflowId?: string;
        status?: string;
        limit?: number;
        offset?: number;
    }) {
        const response = await this.client.get('/executions', { params });
        return response.data;
    }

    async getExecution(id: string) {
        const response = await this.client.get(`/executions/${id}`);
        return response.data;
    }

    async deleteExecution(id: string) {
        await this.client.delete(`/executions/${id}`);
    }

    async getExecutionStats(workflowId?: string) {
        const response = await this.client.get('/executions/stats', {
            params: { workflowId },
        });
        return response.data;
    }

    // Queue
    async getQueueStats() {
        const response = await this.client.get('/queue/stats');
        return response.data;
    }

    // Credentials
    async getCredentials() {
        const response = await this.client.get('/credentials');
        return response.data;
    }

    async getCredential(id: string) {
        const response = await this.client.get(`/credentials/${id}`);
        return response.data;
    }

    async createCredential(data: {
        name: string;
        type: string;
        data: any;
    }) {
        const response = await this.client.post('/credentials', data);
        return response.data;
    }

    async updateCredential(id: string, data: {
        name?: string;
        data?: any;
    }) {
        const response = await this.client.put(`/credentials/${id}`, data);
        return response.data;
    }

    async deleteCredential(id: string) {
        await this.client.delete(`/credentials/${id}`);
    }
}

export const apiClient = new ApiClient();
