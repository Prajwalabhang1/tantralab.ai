/**
 * AI Service - Frontend API client for AI features
 */

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface Workflow {
    id?: string;
    name: string;
    nodes: WorkflowNode[];
    connections: WorkflowConnection[];
    settings?: any;
}

export interface WorkflowNode {
    id: string;
    type: string;
    position: { x: number; y: number };
    parameters: Record<string, any>;
}

export interface WorkflowConnection {
    source: string;
    target: string;
}

export interface NodeSuggestion {
    nodeType: string;
    reason: string;
    confidence: number;
    suggestedParams?: Record<string, any>;
}

export interface DebugSuggestion {
    analysis: string;
    suggestions: string[];
    severity: 'low' | 'medium' | 'high' | 'critical';
    autoFixAvailable?: boolean;
    autoFix?: Partial<Workflow>;
}

export interface AIUsage {
    month: string;
    tokensUsed: number;
    generationsCount: number;
    generationsLimit: number;
    generationsLeft: number;
    cost: number;
}

class AIService {
    /**
     * Generate workflow from natural language prompt
     */
    async generateWorkflow(prompt: string, context?: any): Promise<{
        workflow: Workflow;
        confidence: number;
        tokensUsed: number;
        warnings?: string[];
        cached: boolean;
    }> {
        const response = await axios.post(`${API_URL}/ai/generate-workflow`, {
            prompt,
            context
        });
        return response.data;
    }

    /**
     * Get smart node suggestions based on workflow context
     */
    async suggestNodes(currentWorkflow: Workflow, cursorPosition?: any): Promise<{
        suggestions: NodeSuggestion[];
        tokensUsed: number;
        cached: boolean;
    }> {
        const response = await axios.post(`${API_URL}/ai/suggest-nodes`, {
            currentWorkflow,
            cursorPosition
        });
        return response.data;
    }

    /**
     * Debug workflow errors with AI assistance
     */
    async debugError(error: any, workflow: Workflow): Promise<{
        analysis: string;
        suggestions: string[];
        severity: string;
        autoFixAvailable?: boolean;
        autoFix?: Partial<Workflow>;
        tokensUsed: number;
    }> {
        const response = await axios.post(`${API_URL}/ai/debug-error`, {
            error,
            workflow
        });
        return response.data;
    }

    /**
     * Infer parameters for a node based on context
     */
    async inferParameters(nodeType: string, context: any): Promise<{
        parameters: Record<string, any>;
        confidence: number;
        tokensUsed: number;
    }> {
        const response = await axios.post(`${API_URL}/ai/infer-parameters`, {
            nodeType,
            context
        });
        return response.data;
    }

    /**
     * Get AI usage statistics for current user
     */
    async getUsage(): Promise<AIUsage> {
        const response = await axios.get(`${API_URL}/ai/usage`);
        return response.data;
    }
}

export const aiService = new AIService();
