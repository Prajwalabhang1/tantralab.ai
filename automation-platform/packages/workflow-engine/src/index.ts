/**
 * Workflow Engine Package - Main Exports
 */

// Core execution
export { WorkflowExecutor } from './executor/WorkflowExecutor';
export { WorkflowExecutionService, workflowExecutionService } from './WorkflowExecutionService';

// Queue management
export { WorkflowQueue } from './queue/WorkflowQueue';
export type { WorkflowExecutionJob } from './queue/WorkflowQueue';

// Node executors
export { NodeExecutorRegistry } from './nodes/NodeExecutorRegistry';
export { HttpRequestExecutor } from './nodes/HttpRequestExecutor';
export { SetNodeExecutor } from './nodes/SetNodeExecutor';

// Execution types
export type {
    IWorkflow,
    IWorkflowNode,
    IWorkflowConnection,
    INodeExecutionData,
    IExecuteContext,
    INodeExecutionResult,
    IWorkflowExecutionResult,
    IBinaryData,
} from './types/execution.types';
export { ExecutionStatus } from './types/execution.types';

// Legacy exports (for backward compatibility)
export { WorkflowRunner } from './WorkflowRunner';
export type { WorkflowGraph } from './GraphResolver';
export { ExpressionParser } from './ExpressionParser';
export * from './types';
