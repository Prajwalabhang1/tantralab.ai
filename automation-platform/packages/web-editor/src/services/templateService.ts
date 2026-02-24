/**
 * Template Service - API client for workflow templates
 */

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface WorkflowTemplate {
    id: string;
    name: string;
    description: string;
    category: string;
    tags: string[];
    workflow: any;
    imageUrl?: string;
    rating: number;
    usageCount: number;
    createdBy: string;
    createdAt: string;
    updatedAt: string;
}

export interface TemplateFilters {
    category?: string;
    tags?: string[];
    search?: string;
    sortBy?: 'popular' | 'recent' | 'rating';
}

class TemplateService {
    /**
     * Get all templates with optional filters
     */
    async getAll(filters?: TemplateFilters) {
        const params = new URLSearchParams();
        if (filters?.category) params.append('category', filters.category);
        if (filters?.tags) filters.tags.forEach(tag => params.append('tags', tag));
        if (filters?.search) params.append('search', filters.search);
        if (filters?.sortBy) params.append('sortBy', filters.sortBy);

        const response = await axios.get(`${API_URL}/templates?${params}`);
        return response.data;
    }

    /**
     * Search templates
     */
    async search(query: string, filters?: Omit<TemplateFilters, 'search'>) {
        const params = new URLSearchParams({ query });
        if (filters?.category) params.append('category', filters.category);
        if (filters?.tags) filters.tags.forEach(tag => params.append('tags', tag));

        const response = await axios.get(`${API_URL}/templates/search?${params}`);
        return response.data;
    }

    /**
     * Get featured templates
     */
    async getFeatured() {
        const response = await axios.get(`${API_URL}/templates/featured`);
        return response.data;
    }

    /**
     * Get popular templates
     */
    async getPopular(limit: number = 10) {
        const response = await axios.get(`${API_URL}/templates/popular?limit=${limit}`);
        return response.data;
    }

    /**
     * Get template by ID
     */
    async getById(id: string) {
        const response = await axios.get(`${API_URL}/templates/${id}`);
        return response.data;
    }

    /**
     * Create workflow from template
     */
    async useTemplate(id: string, workflowName?: string) {
        const response = await axios.post(`${API_URL}/templates/${id}/use`, {
            workflowName
        });
        return response.data;
    }

    /**
     * Rate a template
     */
    async rateTemplate(id: string, rating: number) {
        const response = await axios.post(`${API_URL}/templates/${id}/rate`, {
            rating
        });
        return response.data;
    }

    /**
     * Create new template (for admins)
     */
    async create(template: Partial<WorkflowTemplate>) {
        const response = await axios.post(`${API_URL}/templates`, template);
        return response.data;
    }

    /**
     * Delete template
     */
    async delete(id: string) {
        await axios.delete(`${API_URL}/templates/${id}`);
    }
}

export const templateService = new TemplateService();
