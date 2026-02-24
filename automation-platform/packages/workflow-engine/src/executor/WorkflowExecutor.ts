/**
 * Workflow Execution Orchestrator
 * Manages the execution of workflows from start to finish
 */

import {
    IWorkflow,
    IWorkflowNode,
    IWorkflowConnection,
    INodeExecutionData,
    IExecuteContext,
    IWorkflowExecutionResult,
    ExecutionStatus,
} from '../types/execution.types';

export class WorkflowExecutor {
    /**
     * Execute a workflow end-to-end
     */
    async execute(
        workflow: IWorkflow,
        executionId: string,
        mode: 'manual' | 'trigger' | 'webhook' | 'schedule',
        inputData: INodeExecutionData[] = []
    ): Promise<IWorkflowExecutionResult> {
        const startedAt = new Date();
        const executionData: Record<string, INodeExecutionData[]> = {};

        try {
            console.log(`🚀 Starting workflow execution: ${workflow.name} (${executionId})`);

            // 1. Build execution graph
            const graph = this.buildExecutionGraph(workflow.nodes, workflow.connections);

            // 2. Get start node (node with no incoming connections)
            const startNode = this.getStartNode(graph);
            if (!startNode) {
                throw new Error('No start node found - workflow must have at least one trigger or entry point');
            }

            // 3. Execute nodes in order
            await this.executeNode(
                startNode,
                inputData.length > 0 ? inputData : [{ json: {} }], // Default empty item if no input
                executionData,
                graph,
                {
                    executionId,
                    workflowId: workflow.id,
                    nodeId: startNode.id,
                    mode,
                    executionData,
                    settings: workflow.settings,
                }
            );

            console.log(`✅ Workflow execution completed: ${executionId}`);

            return {
                executionId,
                status: 'success',
                data: executionData,
                startedAt,
                stoppedAt: new Date(),
                mode,
            };
        } catch (error: any) {
            console.error(`❌ Workflow execution failed: ${executionId}`, error);

            return {
                executionId,
                status: 'error',
                data: executionData,
                error: {
                    message: error.message,
                    stack: error.stack,
                },
                startedAt,
                stoppedAt: new Date(),
                mode,
            };
        }
    }

    /**
     * Execute a single node and its descendants
     */
    private async executeNode(
        node: IWorkflowNode,
        inputItems: INodeExecutionData[],
        executionData: Record<string, INodeExecutionData[]>,
        graph: ExecutionGraph,
        context: IExecuteContext
    ): Promise<void> {
        console.log(`  ▶ Executing node: ${node.data.label} (${node.type})`);

        try {
            // Get node executor (will be implemented per node type)
            const nodeExecutor = this.getNodeExecutor(node.type);

            // Execute the node with input items
            const result = await nodeExecutor.execute(node, inputItems, context);

            // Store results
            executionData[node.id] = result.data[0] || []; // Primary output

            console.log(`    ✓ Node completed: ${inputItems.length} items in → ${result.data[0]?.length || 0} items out`);

            // Get connected nodes
            const connections = graph.outgoing.get(node.id) || [];

            // Execute each connected node
            for (const connection of connections) {
                const nextNode = graph.nodes.get(connection.target);
                if (!nextNode) continue;

                // Determine which output to use (for nodes with multiple outputs)
                const outputIndex = this.getOutputIndex(connection.sourceHandle);
                const outputData = result.data[outputIndex] || [];

                // Update context for next node
                const nextContext: IExecuteContext = {
                    ...context,
                    nodeId: nextNode.id,
                    executionData,
                };

                await this.executeNode(nextNode, outputData, executionData, graph, nextContext);
            }
        } catch (error: any) {
            console.error(`    ✗ Node failed: ${node.data.label}`, error.message);

            // Check if should continue on fail
            const continueOnFail = node.data.parameters?.continueOnFail || false;
            if (!continueOnFail) {
                throw error;
            }

            // Store error data
            executionData[node.id] = [{
                json: {
                    error: error.message,
                    code: error.code || 'ERROR',
                },
            }];
        }
    }

    /**
     * Build execution graph from nodes and connections
     */
    private buildExecutionGraph(
        nodes: IWorkflowNode[],
        connections: IWorkflowConnection[]
    ): ExecutionGraph {
        const graph: ExecutionGraph = {
            nodes: new Map(),
            incoming: new Map(),
            outgoing: new Map(),
        };

        // Add all nodes
        nodes.forEach(node => {
            graph.nodes.set(node.id, node);
            graph.incoming.set(node.id, []);
            graph.outgoing.set(node.id, []);
        });

        // Add connections
        connections.forEach(conn => {
            graph.outgoing.get(conn.source)?.push(conn);
            graph.incoming.get(conn.target)?.push(conn);
        });

        return graph;
    }

    /**
     * Get the start node (no incoming connections)
     */
    private getStartNode(graph: ExecutionGraph): IWorkflowNode | null {
        for (const [nodeId, incoming] of graph.incoming.entries()) {
            if (incoming.length === 0) {
                return graph.nodes.get(nodeId) || null;
            }
        }
        return null;
    }

    /**
     * Get output index from handle name
     */
    private getOutputIndex(handleName: string): number {
        // Handle names like 'output', 'output-0', 'output-1', etc.
        if (handleName === 'output') return 0;
        const match = handleName.match(/output-(\d+)/);
        return match ? parseInt(match[1]) : 0;
    }

    /**
     * Get node executor for a given node type
     */
    private getNodeExecutor(nodeType: string): INodeExecutor {
        const { NodeExecutorRegistry } = require('../nodes/NodeExecutorRegistry');

        const executor = NodeExecutorRegistry.get(nodeType);
        if (!executor) {
            throw new Error(`No executor found for node type: ${nodeType}`);
        }

        return executor;
    }
}

/** Execution graph structure */
interface ExecutionGraph {
    nodes: Map<string, IWorkflowNode>;
    incoming: Map<string, IWorkflowConnection[]>;
    outgoing: Map<string, IWorkflowConnection[]>;
}

/** Node executor interface */
interface INodeExecutor {
    execute(
        node: IWorkflowNode,
        inputItems: INodeExecutionData[],
        context: IExecuteContext
    ): Promise<{ data: INodeExecutionData[][] }>;
}

/** Mock executor for testing */
class MockNodeExecutor implements INodeExecutor {
    constructor(private nodeType: string) { }

    async execute(
        node: IWorkflowNode,
        inputItems: INodeExecutionData[],
        context: IExecuteContext
    ): Promise<{ data: INodeExecutionData[][] }> {
        console.log(`    [MOCK] Executing ${this.nodeType} node`);

        // Simple pass-through for now
        return {
            data: [inputItems],
        };
    }
}
