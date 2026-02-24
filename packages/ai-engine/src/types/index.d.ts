/**
 * Type definitions for AI Engine
 */
export interface Workflow {
    id?: string;
    name: string;
    nodes: WorkflowNode[];
    connections: WorkflowConnection[];
    triggers?: WorkflowTrigger[];
    settings?: WorkflowSettings;
}
export interface WorkflowNode {
    id: string;
    type: string;
    position: {
        x: number;
        y: number;
    };
    parameters: Record<string, any>;
    credentials?: string;
}
export interface WorkflowConnection {
    source: string;
    target: string;
    sourceOutput?: string;
    targetInput?: string;
}
export interface WorkflowTrigger {
    type: string;
    parameters: Record<string, any>;
}
export interface WorkflowSettings {
    errorWorkflow?: string;
    timezone?: string;
    saveManualExecutions?: boolean;
}
export interface WorkflowContext {
    workflowId?: string;
    workflowGoal?: string;
    lastNode?: {
        id: string;
        type: string;
        output?: any;
    };
    availableNodes?: string[];
    userPreferences?: Record<string, any>;
}
export interface NodeSuggestion {
    nodeType: string;
    reason: string;
    confidence: number;
    suggestedParams?: Record<string, any>;
    category?: string;
}
export interface DebugSuggestion {
    analysis: string;
    suggestions: string[];
    severity: 'low' | 'medium' | 'high' | 'critical';
    autoFixAvailable?: boolean;
    autoFix?: Partial<Workflow>;
    relatedDocs?: string[];
}
export interface ExecutionError {
    message: string;
    stack?: string;
    nodeId?: string;
    code?: string;
    context?: Record<string, any>;
}
export interface AIUsageStats {
    userId: string;
    month: string;
    tokensUsed: number;
    generationsCount: number;
    debuggingCount: number;
    suggestionsCount: number;
    cost: number;
}
export interface PromptTemplate {
    name: string;
    system: string;
    user: string;
    variables?: string[];
}
//# sourceMappingURL=index.d.ts.map