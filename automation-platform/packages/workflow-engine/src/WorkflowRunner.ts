/**
 * Workflow Runner - Core workflow execution orchestrator
 * 100% original implementation
 */

import { WorkflowGraph } from './GraphResolver';
import { ExpressionParser } from './ExpressionParser';
import {
    WorkflowDefinition,
    WorkflowNode,
    NodeConnection,
    NodeExecutionData,
    ExecutionStatus,
    WorkflowExecutionResult,
    NodeExecutionResult,
} from './types';

/**
 * Main class for executing workflows
 */
export class WorkflowRunner {
    private definition: WorkflowDefinition;
    private graph: WorkflowGraph;
    private expressionParser: ExpressionParser;
    private executionId: string;

    constructor(definition: WorkflowDefinition) {
        this.definition = definition;
        this.graph = new WorkflowGraph(definition.nodes, definition.connections);
        this.expressionParser = new ExpressionParser();
        this.executionId = this.generateExecutionId();
    }

    /**
     * Validates the workflow structure before execution
     */
    public validate(): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        // Check if workflow has nodes
        if (this.definition.nodes.length === 0) {
            errors.push('Workflow must contain at least one node');
        }

        // Validate graph structure
        const graphValidation = this.graph.validate();
        if (!graphValidation.valid) {
            errors.push(...graphValidation.errors);
        }

        // Check that all connection references exist
        for (const conn of this.definition.connections) {
            const sourceExists = this.definition.nodes.some((n) => n.id === conn.sourceNode);
            const targetExists = this.definition.nodes.some((n) => n.id === conn.targetNode);

            if (!sourceExists) {
                errors.push(`Connection references non-existent source node: ${conn.sourceNode}`);
            }
            if (!targetExists) {
                errors.push(`Connection references non-existent target node: ${conn.targetNode}`);
            }
        }

        return {
            valid: errors.length === 0,
            errors,
        };
    }

    /**
     * Executes the workflow and returns the result
     * This is a simplified synchronous execution - real implementation would be async
     */
    public async execute(): Promise<WorkflowExecutionResult> {
        const startTime = new Date();
        const nodeResults = new Map<string, NodeExecutionResult>();

        try {
            // Validate workflow before execution
            const validation = this.validate();
            if (!validation.valid) {
                throw new Error(`Workflow validation failed: ${validation.errors.join(', ')}`);
            }

            // Get execution order
            const executionOrder = this.graph.getExecutionOrder();

            // Execute nodes in order
            for (const nodeId of executionOrder) {
                const node = this.graph.getNode(nodeId);
                if (!node) {
                    throw new Error(`Node not found: ${nodeId}`);
                }

                // Skip disabled nodes
                if (node.disabled) {
                    continue;
                }

                // Get input data from parent nodes
                const inputData = this.getNodeInputData(node, nodeResults);

                // Execute the node (placeholder - actual execution handled by execution-core)
                const nodeResult = await this.executeNode(node, inputData);

                nodeResults.set(nodeId, nodeResult);

                // If node failed, stop execution
                if (!nodeResult.success) {
                    return {
                        executionId: this.executionId,
                        workflowId: this.definition.id || 'unknown',
                        status: ExecutionStatus.ERROR,
                        startTime,
                        endTime: new Date(),
                        nodeResults,
                        error: nodeResult.error,
                    };
                }
            }

            // Workflow completed successfully
            return {
                executionId: this.executionId,
                workflowId: this.definition.id || 'unknown',
                status: ExecutionStatus.SUCCESS,
                startTime,
                endTime: new Date(),
                nodeResults,
            };
        } catch (error) {
            return {
                executionId: this.executionId,
                workflowId: this.definition.id || 'unknown',
                status: ExecutionStatus.ERROR,
                startTime,
                endTime: new Date(),
                nodeResults,
                error: error instanceof Error ? error.message : String(error),
            };
        }
    }

    /**
     * Gets input data for a node from its parent nodes' results
     */
    private getNodeInputData(
        node: WorkflowNode,
        nodeResults: Map<string, NodeExecutionResult>
    ): NodeExecutionData[][] {
        const parentNodeIds = this.graph.getParentNodes(node.id);

        if (parentNodeIds.length === 0) {
            // Start node - no input data
            return [[]];
        }

        // Collect output data from all parent nodes
        const inputData: NodeExecutionData[][] = [];

        for (const parentId of parentNodeIds) {
            const parentResult = nodeResults.get(parentId);
            if (parentResult && parentResult.success) {
                // Get the first output (most common case)
                const parentOutput = parentResult.outputData[0] || [];
                inputData.push(parentOutput);
            }
        }

        return inputData.length > 0 ? inputData : [[]];
    }

    /**
     * Executes a single node (placeholder implementation)
     * Real execution will be handled by the execution-core package
     */
    private async executeNode(
        node: WorkflowNode,
        inputData: NodeExecutionData[][]
    ): Promise<NodeExecutionResult> {
        const nodeStartTime = Date.now();

        try {
            // Resolve expressions in parameters
            const expressionData = ExpressionParser.createExpressionData(
                {
                    workflowId: this.definition.id || 'unknown',
                    executionId: this.executionId,
                    nodeId: node.id,
                    inputData,
                    parameters: node.parameters,
                    getNodeParameter: <T>(name: string, defaultValue?: T): T => {
                        const value = node.parameters[name];
                        if (value === undefined) {
                            if (defaultValue !== undefined) {
                                return defaultValue;
                            }
                            throw new Error(`Required parameter '${name}' not found`);
                        }
                        return value as T;
                    },
                    getCredential: async (type: string) => {
                        // Placeholder - will be implemented in execution-core
                        return {};
                    },
                },
                inputData,
                this.definition.name
            );

            const resolvedParameters = this.expressionParser.resolveParameters(
                node.parameters,
                expressionData
            );

            // Placeholder: actual node execution happens in execution-core
            // For now, just pass through input data
            const outputData: NodeExecutionData[][] = [
                inputData[0] || [{ json: { nodeId: node.id, type: node.type } }],
            ];

            return {
                success: true,
                outputData,
                executionTime: Date.now() - nodeStartTime,
            };
        } catch (error) {
            return {
                success: false,
                outputData: [[]],
                error: error instanceof Error ? error.message : String(error),
                executionTime: Date.now() - nodeStartTime,
            };
        }
    }

    /**
     * Generates a unique execution ID
     */
    private generateExecutionId(): string {
        return `exec_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    }

    /**
     * Gets the workflow definition
     */
    public getDefinition(): WorkflowDefinition {
        return this.definition;
    }

    /**
     * Gets the execution graph
     */
    public getGraph(): WorkflowGraph {
        return this.graph;
    }

    /**
     * Gets the current execution ID
     */
    public getExecutionId(): string {
        return this.executionId;
    }
}
