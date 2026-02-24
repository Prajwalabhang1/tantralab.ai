/**
 * AI Service - Core AI integration layer
 * Handles communication with OpenAI, Anthropic, and other AI providers
 */
import type { Workflow, WorkflowContext, NodeSuggestion, DebugSuggestion } from '../types';
export interface AIProvider {
    name: 'openai' | 'anthropic' | 'local';
    apiKey: string;
    model?: string;
}
export interface GenerateWorkflowOptions {
    prompt: string;
    context?: any;
    provider?: AIProvider;
}
export interface AIResponse<T> {
    data: T;
    tokensUsed: number;
    model: string;
    cached: boolean;
}
export declare class AIService {
    private openai;
    private anthropic;
    private cache;
    private defaultProvider;
    constructor(providers: AIProvider[]);
    /**
     * Generate a workflow from natural language description
     */
    generateWorkflow(options: GenerateWorkflowOptions): Promise<AIResponse<Workflow>>;
    /**
     * Suggest next nodes based on workflow context
     */
    suggestNodes(context: WorkflowContext): Promise<AIResponse<NodeSuggestion[]>>;
    /**
     * Debug workflow errors with AI assistance
     */
    debugError(error: any, workflow: Workflow): Promise<AIResponse<DebugSuggestion>>;
    /**
     * Infer node parameters based on context
     */
    inferParameters(nodeType: string, context: any): Promise<AIResponse<any>>;
    /**
     * Count tokens in a text
     */
    countTokens(text: string, model?: string): number;
    /**
     * Clear cache
     */
    clearCache(): void;
    private buildWorkflowGenerationPrompt;
    private buildNodeSuggestionPrompt;
    private buildDebugPrompt;
}
//# sourceMappingURL=AIService.d.ts.map