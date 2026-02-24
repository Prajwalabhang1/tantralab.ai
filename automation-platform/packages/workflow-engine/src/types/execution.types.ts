/**
 * Execution Data Types
 * TypeScript interfaces for workflow execution
 */

/** Single item in workflow execution - follows n8n's structure */
export interface INodeExecutionData {
    /** JSON data payload */
    json: Record<string, any>;

    /** Binary data (files, images, etc.) */
    binary?: Record<string, IBinaryData>;

    /** Pairing information for matching items across nodes */
    pairedItem?: {
        item: number;
        input?: number;
    };
}

/** Binary data structure */
export interface IBinaryData {
    data: Buffer | string;
    mimeType: string;
    fileName?: string;
    fileSize?: number;
    fileExtension?: string;
}

/** Execution context passed to nodes */
export interface IExecuteContext {
    /** Execution ID */
    executionId: string;

    /** Workflow ID */
    workflowId: string;

    /** Current node ID */
    nodeId: string;

    /** Execution mode */
    mode: 'manual' | 'trigger' | 'webhook' | 'schedule';

    /** All execution data (results from all nodes) */
    executionData: Record<string, INodeExecutionData[]>;

    /** Credentials for the current node */
    credentials?: Record<string, any>;

    /** Workflow settings */
    settings?: Record<string, any>;
}

/** Node execution result */
export interface INodeExecutionResult {
    /** Output data arrays (multiple outputs possible) */
    data: INodeExecutionData[][];

    /** Execution metadata */
    metadata?: {
        startTime: Date;
        endTime: Date;
        executionTime: number;
    };
}

/** Workflow execution status */
export type ExecutionStatus = 'running' | 'success' | 'error' | 'waiting' | 'cancelled';

/** Workflow execution result */
export interface IWorkflowExecutionResult {
    /** Execution ID */
    executionId: string;

    /** Final status */
    status: ExecutionStatus;

    /** Data from all nodes */
    data: Record<string, INodeExecutionData[]>;

    /** Error if failed */
    error?: {
        message: string;
        nodeId?: string;
        stack?: string;
    };

    /** Execution timestamps */
    startedAt: Date;
    stoppedAt?: Date;

    /** Execution mode */
    mode: 'manual' | 'trigger' | 'webhook' | 'schedule';
}

/** Node definition from workflow */
export interface IWorkflowNode {
    /** Unique node ID */
    id: string;

    /** Node type (httpRequest, set, if, etc.) */
    type: string;

    /** Node position on canvas */
    position: { x: number; y: number };

    /** Node configuration data */
    data: {
        /** Display label */
        label: string;

        /** Parameter values */
        parameters: Record<string, any>;

        /** Credentials reference */
        credentials?: string;
    };
}

/** Connection between nodes */
export interface IWorkflowConnection {
    /** Source node ID */
    source: string;

    /** Source output handle */
    sourceHandle: string;

    /** Target node ID */
    target: string;

    /** Target input handle */
    targetHandle: string;
}

/** Complete workflow structure */
export interface IWorkflow {
    /** Workflow ID */
    id: string;

    /** Workflow name */
    name: string;

    /** Nodes in the workflow */
    nodes: IWorkflowNode[];

    /** Connections between nodes */
    connections: IWorkflowConnection[];

    /** Workflow settings */
    settings?: Record<string, any>;

    /** Active status */
    active: boolean;
}
