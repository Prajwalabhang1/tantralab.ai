/**
 * Node Registry - Central registry for all automation nodes
 * Production-grade node management
 */

import { INode } from './base/INode';
import { HttpRequestNode } from './nodes/HttpRequest/HttpRequest.node';
import { WebhookNode } from './nodes/Webhook/Webhook.node';
import { CodeRunnerNode } from './nodes/CodeRunner/CodeRunner.node';
import { ConditionalNode } from './nodes/Conditional/Conditional.node';
import { DataMapperNode } from './nodes/DataMapper/DataMapper.node';

// Logic Nodes (Phase 5)
import { IfNode } from './nodes/If';
import { SetNode } from './nodes/Set';
import { LoopNode } from './nodes/Loop';
import { CodeNode } from './nodes/Code';
import { SwitchNode } from './nodes/Switch';
import { MergeNode } from './nodes/Merge';

export class NodeRegistry {
    private static instance: NodeRegistry;
    private nodes: Map<string, new () => INode> = new Map();

    private constructor() {
        this.registerDefaultNodes();
    }

    public static getInstance(): NodeRegistry {
        if (!NodeRegistry.instance) {
            NodeRegistry.instance = new NodeRegistry();
        }
        return NodeRegistry.instance;
    }

    private registerDefaultNodes(): void {
        // HTTP & Triggers
        this.register('httpRequest', HttpRequestNode);
        this.register('webhook', WebhookNode);

        // Transform & Code
        this.register('codeRunner', CodeRunnerNode);
        this.register('dataMapper', DataMapperNode);

        // Legacy conditional (keep for compatibility)
        this.register('conditional', ConditionalNode);

        // Phase 5: Logic Nodes
        this.register('if', IfNode);
        this.register('set', SetNode);
        this.register('loop', LoopNode);
        this.register('code', CodeNode);
        this.register('switch', SwitchNode);
        this.register('merge', MergeNode);
    }

    public register(type: string, nodeClass: new () => INode): void {
        this.nodes.set(type, nodeClass);
    }

    public getNode(type: string): INode | null {
        const NodeClass = this.nodes.get(type);
        if (!NodeClass) {
            return null;
        }
        return new NodeClass();
    }

    public getAllNodeTypes(): string[] {
        return Array.from(this.nodes.keys());
    }

    public hasNode(type: string): boolean {
        return this.nodes.has(type);
    }
}

// Export singleton instance
export const nodeRegistry = NodeRegistry.getInstance();

// Export all node classes
export {
    HttpRequestNode,
    WebhookNode,
    CodeRunnerNode,
    ConditionalNode,
    DataMapperNode,
    // Phase 5 Logic Nodes
    IfNode,
    SetNode,
    LoopNode,
    CodeNode,
    SwitchNode,
    MergeNode,
};

// Export base types
export * from './base/INode';
