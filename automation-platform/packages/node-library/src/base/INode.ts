/**
 * Node interfaces and types
 */

export interface WorkflowNode {
    id: string;
    name: string;
    type: string;
    parameters: Record<string, any>;
    position?: {
        x: number;
        y: number;
    };
}

export interface ExecutionContext {
    node: WorkflowNode;
    inputData: any[];
    workflowId: string;
    executionId: string;
    credentials?: Record<string, any>;
}

export interface NodeExecutionResult {
    success: boolean;
    outputData: any[][];
    error?: string;
    executionTime?: number;
}

export interface INode {
    name: string;
    type: string;
    description: string;
    execute(context: ExecutionContext): Promise<NodeExecutionResult>;
}

// Re-export BaseNode for convenience
export { BaseNode } from './BaseNode';
