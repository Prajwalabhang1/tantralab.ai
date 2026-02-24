/**
 * Workflow Type Definitions
 */

export type WorkflowStatus = 'draft' | 'published' | 'archived'

export interface Workflow {
    id: string
    name: string
    description?: string
    status: WorkflowStatus
    nodes: WorkflowNode[]
    connections: NodeConnection[]
    settings?: WorkflowSettings
    createdAt: string
    updatedAt: string
    createdBy?: string
    publishedAt?: string
    publishedVersion?: string  // Reference to latest published version
    hasUnpublishedChanges?: boolean  // True if draft differs from published
    isActive?: boolean  // Has active executions or triggers
}

export interface WorkflowNode {
    id: string
    name: string
    type: string
    position: {
        x: number
        y: number
    }
    parameters: Record<string, any>
    disabled?: boolean
    notes?: string
}

export interface NodeConnection {
    id: string
    source: string
    target: string
    sourceHandle?: string
    targetHandle?: string
    type?: string
}

export interface WorkflowSettings {
    errorWorkflow?: string
    timezone?: string
    saveDataErrorExecution?: 'all' | 'none'
    saveDataSuccessExecution?: 'all' | 'none'
    saveManualExecutions?: boolean
    callerPolicy?: 'any' | 'workflowsFromSameOwner' | 'workflowsFromAList'
    executionTimeout?: number
}

export interface WorkflowVersion {
    id: string
    workflowId: string
    version: number
    snapshot: Omit<Workflow, 'id' | 'status' | 'publishedVersion' | 'hasUnpublishedChanges'>
    createdAt: string
    createdBy?: string
    publishedAt: string
    changeDescription?: string
}

export interface WorkflowListItem {
    id: string
    name: string
    status: WorkflowStatus
    hasUnpublishedChanges?: boolean
    isActive?: boolean
    updatedAt: string
    createdAt: string
}
