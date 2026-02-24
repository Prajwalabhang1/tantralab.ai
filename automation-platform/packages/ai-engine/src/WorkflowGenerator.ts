/**
 * Workflow Generator - AI-powered workflow creation
 * Converts natural language to workflow specifications
 */

import { OpenAIService } from './OpenAIService';
import {
    WORKFLOW_SYSTEM_PROMPT,
    buildWorkflowPrompt,
} from './PromptTemplates';

export interface WorkflowNode {
    id: string;
    name: string;
    type: string;
    position: { x: number; y: number };
    parameters: Record<string, any>;
}

export interface NodeConnection {
    sourceNode: string;
    targetNode: string;
    connectionType: 'main' | 'error';
    sourceOutput: number;
    targetInput: number;
}

export interface GeneratedWorkflow {
    name: string;
    description?: string;
    nodes: WorkflowNode[];
    connections: NodeConnection[];
}

export class WorkflowGenerator {
    constructor(private openai: OpenAIService) { }

    /**
     * Generate workflow from natural language prompt
     */
    async generateFromPrompt(userPrompt: string): Promise<GeneratedWorkflow> {
        try {
            // Build complete prompt
            const prompt = buildWorkflowPrompt(userPrompt);

            // Get AI response
            const response = await this.openai.generateJSON<GeneratedWorkflow>(
                WORKFLOW_SYSTEM_PROMPT,
                prompt,
            );

            // Validate workflow structure
            this.validateWorkflow(response);

            return response;
        } catch (error: any) {
            throw new Error(`Failed to generate workflow: ${error.message}`);
        }
    }

    /**
     * Validate generated workflow structure
     */
    private validateWorkflow(workflow: GeneratedWorkflow): void {
        if (!workflow.name) {
            throw new Error('Generated workflow missing name');
        }

        if (!Array.isArray(workflow.nodes) || workflow.nodes.length === 0) {
            throw new Error('Generated workflow has no nodes');
        }

        if (!Array.isArray(workflow.connections)) {
            throw new Error('Generated workflow missing connections');
        }

        // Validate each node
        for (const node of workflow.nodes) {
            if (!node.id || !node.type) {
                throw new Error('Invalid node structure');
            }

            // Ensure node has position
            if (!node.position) {
                node.position = { x: 0, y: 0 };
            }

            // Ensure node has parameters
            if (!node.parameters) {
                node.parameters = {};
            }
        }

        // Validate connections reference existing nodes
        const nodeIds = new Set(workflow.nodes.map((n) => n.id));
        for (const conn of workflow.connections) {
            if (!nodeIds.has(conn.sourceNode) || !nodeIds.has(conn.targetNode)) {
                throw new Error('Connection references non-existent node');
            }
        }
    }

    /**
     * Generate workflow examples for testing
     */
    async generateExample(): Promise<GeneratedWorkflow> {
        return this.generateFromPrompt(
            'Create a workflow that fetches data from an API and sends it to Slack',
        );
    }
}
