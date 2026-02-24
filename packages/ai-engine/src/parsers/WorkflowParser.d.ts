/**
 * Workflow Parser - Validates and sanitizes AI-generated workflows
 */
import type { Workflow } from '../types';
export interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
    workflow?: Workflow;
}
export declare class WorkflowParser {
    private allowedNodeTypes;
    private securityPatterns;
    constructor(allowedNodeTypes: string[]);
    /**
     * Parse and validate AI-generated workflow
     */
    parse(workflowJson: any): ValidationResult;
    /**
     * Detect circular dependencies using DFS
     */
    private hasCircularDependency;
    /**
     * Sanitize workflow to remove dangerous content
     */
    private sanitizeWorkflow;
    /**
     * Sanitize node parameters
     */
    private sanitizeParameters;
    /**
     * Auto-fix common issues
     */
    autoFix(workflow: Workflow): Workflow;
}
//# sourceMappingURL=WorkflowParser.d.ts.map