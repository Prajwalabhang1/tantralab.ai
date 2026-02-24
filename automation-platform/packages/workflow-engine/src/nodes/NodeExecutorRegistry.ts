/**
 * Node Executor Registry
 * Maps node types to their executors
 */

import { HttpRequestExecutor } from './HttpRequestExecutor';
import { SetNodeExecutor } from './SetNodeExecutor';
import {
    INodeExecutionData,
    IWorkflowNode,
    IExecuteContext,
} from '../types/execution.types';

export interface INodeExecutor {
    execute(
        node: IWorkflowNode,
        inputItems: INodeExecutionData[],
        context: IExecuteContext
    ): Promise<{ data: INodeExecutionData[][] }>;
}

/**
 * Node Executor Registry
 * Central registry for all node executors
 */
export class NodeExecutorRegistry {
    private static executors: Map<string, INodeExecutor> = new Map();

    /**
     * Initialize registry with built-in nodes
     */
    static initialize(): void {
        // Register core nodes
        this.register('httpRequest', new HttpRequestExecutor());
        this.register('set', new SetNodeExecutor());

        console.log(`📦 Registered ${this.executors.size} node executors`);
    }

    /**
     * Register a node executor
     */
    static register(nodeType: string, executor: INodeExecutor): void {
        this.executors.set(nodeType, executor);
    }

    /**
     * Get executor for a node type
     */
    static get(nodeType: string): INodeExecutor | undefined {
        return this.executors.get(nodeType);
    }

    /**
     * Check if executor exists
     */
    static has(nodeType: string): boolean {
        return this.executors.has(nodeType);
    }

    /**
     * Get all registered node types
     */
    static getRegisteredTypes(): string[] {
        return Array.from(this.executors.keys());
    }
}

// Initialize on module load
NodeExecutorRegistry.initialize();
