/**
 * Graph Resolver - Original implementation of topological sorting for workflow execution
 * Uses Kahn's algorithm for cycle detection and execution order determination
 * 100% original code - no copying from n8n
 */

import { WorkflowNode, NodeConnection, ConnectionType } from './types';

/**
 * Graph representation for workflow execution planning
 */
export class WorkflowGraph {
    private nodes: Map<string, WorkflowNode>;
    private adjacencyList: Map<string, Set<string>>;
    private reverseAdjacencyList: Map<string, Set<string>>;
    private inDegree: Map<string, number>;

    constructor(nodes: WorkflowNode[], connections: NodeConnection[]) {
        this.nodes = new Map();
        this.adjacencyList = new Map();
        this.reverseAdjacencyList = new Map();
        this.inDegree = new Map();

        this.buildGraph(nodes, connections);
    }

    /**
     * Builds the internal graph structure from nodes and connections
     */
    private buildGraph(nodes: WorkflowNode[], connections: NodeConnection[]): void {
        // Initialize maps for all nodes
        for (const node of nodes) {
            this.nodes.set(node.id, node);
            this.adjacencyList.set(node.id, new Set());
            this.reverseAdjacencyList.set(node.id, new Set());
            this.inDegree.set(node.id, 0);
        }

        // Build adjacency lists and calculate in-degrees
        for (const conn of connections) {
            // Only process main connections for execution order (error handled separately)
            if (conn.connectionType === ConnectionType.MAIN) {
                const sourceId = conn.sourceNode;
                const targetId = conn.targetNode;

                // Add to adjacency list (forward)
                this.adjacencyList.get(sourceId)?.add(targetId);

                // Add to reverse adjacency list (for parent lookup)
                this.reverseAdjacencyList.get(targetId)?.add(sourceId);

                // Increment in-degree for target node
                const currentInDegree = this.inDegree.get(targetId) || 0;
                this.inDegree.set(targetId, currentInDegree + 1);
            }
        }
    }

    /**
     * Performs topological sort using Kahn's algorithm
     * Returns execution order or throws error if cycle detected
     */
    public getExecutionOrder(): string[] {
        const executionOrder: string[] = [];
        const queue: string[] = [];
        const inDegreeCopy = new Map(this.inDegree);

        // Find all nodes with no incoming edges (start nodes)
        for (const [nodeId, degree] of inDegreeCopy.entries()) {
            if (degree === 0) {
                queue.push(nodeId);
            }
        }

        // Process nodes in topological order
        while (queue.length > 0) {
            const currentNode = queue.shift()!;
            executionOrder.push(currentNode);

            // Get all nodes that depend on current node
            const dependents = this.adjacencyList.get(currentNode) || new Set();

            for (const dependentId of dependents) {
                const newInDegree = (inDegreeCopy.get(dependentId) || 0) - 1;
                inDegreeCopy.set(dependentId, newInDegree);

                // If dependent has no more incoming edges, add to queue
                if (newInDegree === 0) {
                    queue.push(dependentId);
                }
            }
        }

        // Check for cycles
        if (executionOrder.length !== this.nodes.size) {
            const missingNodes = Array.from(this.nodes.keys()).filter(
                (id) => !executionOrder.includes(id)
            );
            throw new Error(
                `Workflow contains cycles. Nodes involved: ${missingNodes.join(', ')}`
            );
        }

        return executionOrder;
    }

    /**
     * Gets all parent nodes for a given node
     */
    public getParentNodes(nodeId: string): string[] {
        return Array.from(this.reverseAdjacencyList.get(nodeId) || new Set());
    }

    /**
     * Gets all child nodes for a given node
     */
    public getChildNodes(nodeId: string): string[] {
        return Array.from(this.adjacencyList.get(nodeId) || new Set());
    }

    /**
     * Checks if the graph has cycles
     */
    public hasCycles(): boolean {
        try {
            this.getExecutionOrder();
            return false;
        } catch {
            return true;
        }
    }

    /**
     * Gets all nodes that have no dependencies (starting nodes)
     */
    public getStartNodes(): string[] {
        const startNodes: string[] = [];
        for (const [nodeId, degree] of this.inDegree.entries()) {
            if (degree === 0) {
                startNodes.push(nodeId);
            }
        }
        return startNodes;
    }

    /**
     * Gets all nodes that have no dependents (ending nodes)
     */
    public getEndNodes(): string[] {
        const endNodes: string[] = [];
        for (const [nodeId, neighbors] of this.adjacencyList.entries()) {
            if (neighbors.size === 0) {
                endNodes.push(nodeId);
            }
        }
        return endNodes;
    }

    /**
     * Gets the node object by ID
     */
    public getNode(nodeId: string): WorkflowNode | undefined {
        return this.nodes.get(nodeId);
    }

    /**
     * Gets all nodes in the graph
     */
    public getAllNodes(): WorkflowNode[] {
        return Array.from(this.nodes.values());
    }

    /**
     * Validates the workflow graph structure
     */
    public validate(): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        // Check for orphaned nodes (no connections at all)
        for (const nodeId of this.nodes.keys()) {
            const hasIncoming = (this.inDegree.get(nodeId) || 0) > 0;
            const hasOutgoing = (this.adjacencyList.get(nodeId)?.size || 0) > 0;

            if (!hasIncoming && !hasOutgoing && this.nodes.size > 1) {
                errors.push(`Node '${nodeId}' is isolated (no connections)`);
            }
        }

        // Check for cycles
        if (this.hasCycles()) {
            errors.push('Workflow contains circular dependencies');
        }

        return {
            valid: errors.length === 0,
            errors,
        };
    }
}
