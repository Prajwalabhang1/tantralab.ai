/**
 * Workflow Parser - Validates and sanitizes AI-generated workflows
 */

import { z } from 'zod';
import type { Workflow, WorkflowNode } from '../types';

// Zod schemas for validation
const NodeSchema = z.object({
    id: z.string(),
    type: z.string(),
    position: z.object({
        x: z.number(),
        y: z.number()
    }),
    parameters: z.record(z.any()),
    credentials: z.string().optional()
});

const ConnectionSchema = z.object({
    source: z.string(),
    target: z.string(),
    sourceOutput: z.string().optional(),
    targetInput: z.string().optional()
});

const WorkflowSchema = z.object({
    name: z.string(),
    nodes: z.array(NodeSchema),
    connections: z.array(ConnectionSchema),
    triggers: z.array(z.any()).optional(),
    settings: z.record(z.any()).optional()
});

export interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
    workflow?: Workflow;
}

export class WorkflowParser {
    private allowedNodeTypes: Set<string>;
    private securityPatterns: RegExp[];

    constructor(allowedNodeTypes: string[]) {
        this.allowedNodeTypes = new Set(allowedNodeTypes);

        // Dangerous patterns to detect
        this.securityPatterns = [
            /eval\(/gi,
            /Function\(/gi,
            /require\(['"]fs['"]\)/gi,
            /require\(['"]child_process['"]\)/gi,
            /process\.env/gi,
            /\.\.\/\.\.\//g // Path traversal
        ];
    }

    /**
     * Parse and validate AI-generated workflow
     */
    parse(workflowJson: any): ValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];

        try {
            // 1. Validate JSON structure
            const validatedWorkflow = WorkflowSchema.parse(workflowJson);

            // 2. Validate node types
            for (const node of validatedWorkflow.nodes) {
                if (!this.allowedNodeTypes.has(node.type)) {
                    errors.push(`Invalid node type: ${node.type}`);
                }

                // Security check on parameters
                const paramStr = JSON.stringify(node.parameters);
                for (const pattern of this.securityPatterns) {
                    if (pattern.test(paramStr)) {
                        errors.push(`Security issue detected in node ${node.id}: dangerous pattern found`);
                    }
                }
            }

            // 3. Validate connections
            const nodeIds = new Set(validatedWorkflow.nodes.map(n => n.id));
            for (const conn of validatedWorkflow.connections) {
                if (!nodeIds.has(conn.source)) {
                    errors.push(`Invalid connection: source node ${conn.source} not found`);
                }
                if (!nodeIds.has(conn.target)) {
                    errors.push(`Invalid connection: target node ${conn.target} not found`);
                }
            }

            // 4. Check for circular dependencies
            if (this.hasCircularDependency(validatedWorkflow)) {
                errors.push('Workflow contains circular dependencies');
            }

            // 5. Warnings for best practices
            if (validatedWorkflow.nodes.length === 0) {
                warnings.push('Workflow has no nodes');
            }

            if (validatedWorkflow.nodes.length > 50) {
                warnings.push('Workflow has more than 50 nodes, may affect performance');
            }

            // 6. Sanitize workflow
            const sanitized = this.sanitizeWorkflow(validatedWorkflow);

            return {
                valid: errors.length === 0,
                errors,
                warnings,
                workflow: errors.length === 0 ? sanitized : undefined
            };

        } catch (error: any) {
            if (error instanceof z.ZodError) {
                return {
                    valid: false,
                    errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
                    warnings: []
                };
            }

            return {
                valid: false,
                errors: [`Parse error: ${error.message}`],
                warnings: []
            };
        }
    }

    /**
     * Detect circular dependencies using DFS
     */
    private hasCircularDependency(workflow: Workflow): boolean {
        const graph = new Map<string, string[]>();

        // Build adjacency list
        for (const node of workflow.nodes) {
            graph.set(node.id, []);
        }

        for (const conn of workflow.connections) {
            const targets = graph.get(conn.source) || [];
            targets.push(conn.target);
            graph.set(conn.source, targets);
        }

        const visited = new Set<string>();
        const recStack = new Set<string>();

        const hasCycle = (nodeId: string): boolean => {
            visited.add(nodeId);
            recStack.add(nodeId);

            const neighbors = graph.get(nodeId) || [];
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    if (hasCycle(neighbor)) return true;
                } else if (recStack.has(neighbor)) {
                    return true;
                }
            }

            recStack.delete(nodeId);
            return false;
        };

        for (const nodeId of graph.keys()) {
            if (!visited.has(nodeId)) {
                if (hasCycle(nodeId)) return true;
            }
        }

        return false;
    }

    /**
     * Sanitize workflow to remove dangerous content
     */
    private sanitizeWorkflow(workflow: Workflow): Workflow {
        const sanitized = { ...workflow };

        // Sanitize node parameters
        sanitized.nodes = workflow.nodes.map(node => ({
            ...node,
            parameters: this.sanitizeParameters(node.parameters)
        }));

        return sanitized;
    }

    /**
     * Sanitize node parameters
     */
    private sanitizeParameters(params: Record<string, any>): Record<string, any> {
        const sanitized: Record<string, any> = {};

        for (const [key, value] of Object.entries(params)) {
            if (typeof value === 'string') {
                // Remove dangerous code patterns
                let sanitizedValue = value;
                for (const pattern of this.securityPatterns) {
                    sanitizedValue = sanitizedValue.replace(pattern, '/* SANITIZED */');
                }
                sanitized[key] = sanitizedValue;
            } else if (typeof value === 'object' && value !== null) {
                sanitized[key] = this.sanitizeParameters(value);
            } else {
                sanitized[key] = value;
            }
        }

        return sanitized;
    }

    /**
     * Auto-fix common issues
     */
    autoFix(workflow: Workflow): Workflow {
        const fixed = { ...workflow };

        // Fix 1: Ensure unique node IDs
        const nodeIds = new Set<string>();
        fixed.nodes = workflow.nodes.map((node, index) => {
            let id = node.id;
            while (nodeIds.has(id)) {
                id = `${node.type}_${index}_${Date.now()}`;
            }
            nodeIds.add(id);
            return { ...node, id };
        });

        // Fix 2: Remove invalid connections
        const validIds = new Set(fixed.nodes.map(n => n.id));
        fixed.connections = workflow.connections.filter(conn =>
            validIds.has(conn.source) && validIds.has(conn.target)
        );

        // Fix 3: Auto-position nodes if missing positions
        fixed.nodes = fixed.nodes.map((node, index) => ({
            ...node,
            position: node.position || {
                x: 100 + (index * 200),
                y: 100
            }
        }));

        return fixed;
    }
}
