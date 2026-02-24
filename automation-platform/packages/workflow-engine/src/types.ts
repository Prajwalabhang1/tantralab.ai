/**
 * Core type definitions for the workflow automation platform
 * 100% original implementation - inspired by workflow automation patterns
 */

/**
 * Represents the type of connection between nodes
 */
export enum ConnectionType {
    MAIN = 'main',
    ERROR = 'error',
    CUSTOM = 'custom',
}

/**
 * Defines a connection between two nodes
 */
export interface NodeConnection {
    sourceNode: string;
    targetNode: string;
    connectionType: ConnectionType;
    sourceOutput: number;
    targetInput: number;
}

/**
 * Data structure for node parameters/configuration
 */
export type NodeParameterValue = string | number | boolean | null | NodeParameterValue[];

export interface NodeParameters {
    [key: string]: NodeParameterValue;
}

/**
 * Represents a single node in the workflow
 */
export interface WorkflowNode {
    id: string;
    name: string;
    type: string;
    position: {
        x: number;
        y: number;
    };
    parameters: NodeParameters;
    disabled?: boolean;
    notes?: string;
}

/**
 * Represents the complete workflow definition
 */
export interface WorkflowDefinition {
    id?: string;
    name: string;
    nodes: WorkflowNode[];
    connections: NodeConnection[];
    settings?: WorkflowSettings;
    createdAt?: Date;
    updatedAt?: Date;
}

/**
 * Workflow-level settings
 */
export interface WorkflowSettings {
    timezone?: string;
    saveExecutionProgress?: boolean;
    timeout?: number;
    errorWorkflow?: string;
}

/**
 * Data passed between nodes during execution
 */
export interface NodeExecutionData {
    json: Record<string, any>;
    binary?: Record<string, BinaryData>;
    metadata?: Record<string, any>;
}

/**
 * Binary file data structure
 */
export interface BinaryData {
    data: string; // base64 encoded
    mimeType: string;
    fileName?: string;
    fileSize?: number;
}

/**
 * Execution context available to nodes
 */
export interface ExecutionContext {
    workflowId: string;
    executionId: string;
    nodeId: string;
    inputData: NodeExecutionData[][];
    parameters: NodeParameters;
    getNodeParameter<T = NodeParameterValue>(parameterName: string, defaultValue?: T): T;
    getCredential(type: string): Promise<Record<string, any>>;
}

/**
 * Result of node execution
 */
export interface NodeExecutionResult {
    success: boolean;
    outputData: NodeExecutionData[][];
    error?: string;
    executionTime?: number;
}

/**
 * Workflow execution status
 */
export enum ExecutionStatus {
    RUNNING = 'running',
    SUCCESS = 'success',
    ERROR = 'error',
    WAITING = 'waiting',
    CANCELLED = 'cancelled',
}

/**
 * Complete workflow execution result
 */
export interface WorkflowExecutionResult {
    executionId: string;
    workflowId: string;
    status: ExecutionStatus;
    startTime: Date;
    endTime?: Date;
    nodeResults: Map<string, NodeExecutionResult>;
    error?: string;
}
