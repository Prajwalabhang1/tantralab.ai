/**
 * BaseNode - Abstract base class for all workflow nodes
 * Provides helper methods for node execution
 */

import type { INode, ExecutionContext, NodeExecutionResult } from './INode';

export abstract class BaseNode implements INode {
    abstract name: string;
    abstract type: string;
    abstract description: string;

    /**
     * Execute the node - must be implemented by child classes
     */
    abstract execute(context: ExecutionContext): Promise<NodeExecutionResult>;

    /**
     * Helper method to return success result
     */
    protected success(data: any[][]): NodeExecutionResult {
        return {
            success: true,
            outputData: data,
        };
    }

    /**
     * Helper method to return error result
     */
    protected error(errorMessage: string): NodeExecutionResult {
        return {
            success: false,
            outputData: [],
            error: errorMessage,
        };
    }

    /**
     * Get input data from context
     */
    protected getInputData(context: ExecutionContext): any[] {
        return context.inputData;
    }

    /**
     * Get parameter value with type safety
     */
    protected getParameter<T>(
        context: ExecutionContext,
        name: string,
        defaultValue?: T,
    ): T {
        const value = context.node.parameters[name];
        if (value === undefined) {
            if (defaultValue !== undefined) {
                return defaultValue;
            }
            throw new Error(`Required parameter '${name}' not found`);
        }
        return value as T;
    }

    /**
     * Helper to create single item output
     */
    protected singleItemOutput(data: any): any[][] {
        return [[{ json: data }]];
    }

    /**
     * Helper to create multi-item output
     */
    protected multiItemOutput(items: any[]): any[][] {
        return [items.map((item) => ({ json: item }))];
    }
}
