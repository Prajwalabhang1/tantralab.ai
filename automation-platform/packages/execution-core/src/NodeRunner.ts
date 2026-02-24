/**
 * Node Executor - Handles execution of individual nodes
 * 100% original implementation
 */

import {
    ExecutionContext,
    NodeExecutionData,
    NodeExecutionResult,
    NodeParameters,
} from '@automation/workflow-engine';

/**
 * Interface for node implementations
 */
export interface INodeExecutor {
    execute(context: ExecutionContext): Promise<NodeExecutionResult>;
}

/**
 * Context for node execution with utility methods
 */
export class NodeExecutionContext implements ExecutionContext {
    workflowId: string;
    executionId: string;
    nodeId: string;
    inputData: NodeExecutionData[][];
    parameters: NodeParameters;

    constructor(
        workflowId: string,
        executionId: string,
        nodeId: string,
        inputData: NodeExecutionData[][],
        parameters: NodeParameters
    ) {
        this.workflowId = workflowId;
        this.executionId = executionId;
        this.nodeId = nodeId;
        this.inputData = inputData;
        this.parameters = parameters;
    }

    /**
     * Gets a node parameter with type safety
     */
    getNodeParameter<T = any>(parameterName: string, defaultValue?: T): T {
        const value = this.parameters[parameterName];
        if (value === undefined) {
            if (defaultValue !== undefined) {
                return defaultValue;
            }
            throw new Error(`Required parameter '${parameterName}' not found`);
        }
        return value as T;
    }

    /**
     * Gets credentials (placeholder - will integrate with credential service)
     */
    async getCredential(type: string): Promise<Record<string, any>> {
        // TODO: Implement credential retrieval from database
        console.warn(`Credential retrieval not yet implemented for type: ${type}`);
        return {};
    }

    /**
     * Gets input data for the current node
     */
    getInputData(inputIndex = 0): NodeExecutionData[] {
        return this.inputData[inputIndex] || [];
    }

    /**
     * Gets a single input item
     */
    getInputItem(inputIndex = 0, itemIndex = 0): NodeExecutionData {
        const input = this.getInputData(inputIndex);
        if (!input[itemIndex]) {
            throw new Error(
                `No input item at index ${itemIndex} for input ${inputIndex}`
            );
        }
        return input[itemIndex];
    }

    /**
     * Helper to get JSON data from first input item
     */
    getInputJson(inputIndex = 0, itemIndex = 0): Record<string, any> {
        return this.getInputItem(inputIndex, itemIndex).json;
    }
}

/**
 * Node Runner - Executes nodes with timeout and error handling
 */
export class NodeRunner {
    private timeout: number;

    constructor(timeout: number = 30000) {
        this.timeout = timeout;
    }

    /**
     * Executes a node with timeout and error handling
     */
    async executeNode(
        nodeExecutor: INodeExecutor,
        context: ExecutionContext
    ): Promise<NodeExecutionResult> {
        const startTime = Date.now();

        try {
            // Execute with timeout
            const result = await this.executeWithTimeout(
                nodeExecutor.execute(context),
                this.timeout
            );

            return {
                ...result,
                executionTime: Date.now() - startTime,
            };
        } catch (error) {
            return {
                success: false,
                outputData: [[]],
                error: error instanceof Error ? error.message : String(error),
                executionTime: Date.now() - startTime,
            };
        }
    }

    /**
     * Executes a promise with timeout
     */
    private executeWithTimeout<T>(
        promise: Promise<T>,
        timeoutMs: number
    ): Promise<T> {
        return Promise.race([
            promise,
            new Promise<T>((_, reject) =>
                setTimeout(
                    () => reject(new Error(`Node execution timeout after ${timeoutMs}ms`)),
                    timeoutMs
                )
            ),
        ]);
    }

    /**
     * Sets the execution timeout
     */
    setTimeout(timeout: number): void {
        this.timeout = timeout;
    }

    /**
     * Gets the current timeout
     */
    getTimeout(): number {
        return this.timeout;
    }
}
