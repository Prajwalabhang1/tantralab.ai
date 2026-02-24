/**
 * useAI Hook - Main hook for AI features
 */

import { useState, useCallback } from 'react';
import { aiService, type Workflow, type NodeSuggestion, type DebugSuggestion, type AIUsage } from '../services/aiService';
import { toast } from 'sonner';

export function useAI() {
    const [usage, setUsage] = useState<AIUsage | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [isDebugging, setIsDebugging] = useState(false);

    /**
     * Generate workflow from natural language
     */
    const generateWorkflow = useCallback(async (prompt: string) => {
        if (!prompt.trim()) {
            toast.error('Please enter a workflow description');
            return null;
        }

        setIsGenerating(true);
        try {
            const result = await aiService.generateWorkflow(prompt);

            if (result.warnings && result.warnings.length > 0) {
                result.warnings.forEach(warning => toast.warning(warning));
            }

            toast.success('Workflow generated successfully!', {
                description: result.cached ? 'Loaded from cache' : `Used ${result.tokensUsed} tokens`
            });

            // Update usage after generation
            await checkUsage();

            return result.workflow;
        } catch (error: any) {
            const message = error.response?.data?.error || 'Failed to generate workflow';
            toast.error(message);
            return null;
        } finally {
            setIsGenerating(false);
        }
    }, []);

    /**
     * Get node suggestions
     */
    const suggestNodes = useCallback(async (currentWorkflow: Workflow, cursorPosition?: any) => {
        setIsSuggesting(true);
        try {
            const result = await aiService.suggestNodes(currentWorkflow, cursorPosition);
            return result.suggestions;
        } catch (error: any) {
            console.error('Failed to get suggestions:', error);
            return [];
        } finally {
            setIsSuggesting(false);
        }
    }, []);

    /**
     * Debug error with AI
     */
    const debugError = useCallback(async (error: any, workflow: Workflow) => {
        setIsDebugging(true);
        try {
            const result = await aiService.debugError(error, workflow);
            await checkUsage();
            return result;
        } catch (err: any) {
            toast.error('Failed to analyze error');
            return null;
        } finally {
            setIsDebugging(false);
        }
    }, []);

    /**
     * Infer parameters for a node
     */
    const inferParameters = useCallback(async (nodeType: string, context: any) => {
        try {
            const result = await aiService.inferParameters(nodeType, context);
            toast.success('Parameters suggested!', {
                description: `${Math.round(result.confidence * 100)}% confidence`
            });
            return result.parameters;
        } catch (error: any) {
            toast.error('Failed to infer parameters');
            return null;
        }
    }, []);

    /**
     * Check AI usage
     */
    const checkUsage = useCallback(async () => {
        try {
            const usageData = await aiService.getUsage();
            setUsage(usageData);

            // Warn if running low
            if (usageData.generationsLeft <= 2 && usageData.generationsLeft > 0) {
                toast.warning(`Only ${usageData.generationsLeft} AI generations left this month`, {
                    description: 'Upgrade to Pro for unlimited access'
                });
            }
        } catch (error) {
            console.error('Failed to fetch usage:', error);
        }
    }, []);

    return {
        // Methods
        generateWorkflow,
        suggestNodes,
        debugError,
        inferParameters,
        checkUsage,

        // State
        usage,
        isGenerating,
        isSuggesting,
        isDebugging,

        // Computed
        hasGenerationsLeft: usage ? usage.generationsLeft > 0 : true,
        usagePercentage: usage ? (usage.generationsCount / usage.generationsLimit) * 100 : 0
    };
}
