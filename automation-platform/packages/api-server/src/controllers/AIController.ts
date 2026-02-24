/**
 * AI Controller - Handle AI-powered workflow features
 */

import { Request, Response } from 'express';
import { AIService } from '../../../ai-engine/src/services/AIService';
import { WorkflowParser } from '../../../ai-engine/src/parsers/WorkflowParser';
import { AppDataSource } from '../config/database';
import { AIUsage } from '../entities/AIUsage.entity';
import { Workflow } from '../entities/Workflow.entity';

export class AIController {
    private aiService: AIService;
    private workflowParser: WorkflowParser;
    private readonly FREE_TIER_LIMIT = 10; // Free generations per month
    private readonly TOKEN_COST_PER_1K = 0.01; // Cost per 1000 tokens

    constructor() {
        // Initialize AI service with providers
        const providers = [];

        if (process.env.OPENAI_API_KEY) {
            providers.push({
                name: 'openai' as const,
                apiKey: process.env.OPENAI_API_KEY,
                model: 'gpt-4-turbo-preview'
            });
        }

        if (process.env.ANTHROPIC_API_KEY) {
            providers.push({
                name: 'anthropic' as const,
                apiKey: process.env.ANTHROPIC_API_KEY,
                model: 'claude-3-sonnet-20240229'
            });
        }

        if (providers.length === 0) {
            console.warn('No AI providers configured. AI features will be disabled.');
        }

        this.aiService = new AIService(providers);

        // Available node types for validation
        const allowedNodeTypes = [
            'HTTPRequest', 'Gmail', 'Slack', 'GoogleSheets', 'PostgreSQL',
            'MongoDB', 'Code', 'Filter', 'DataTransform', 'Discord',
            'SendGrid', 'Telegram', 'MySQL', 'Redis', 'Notion'
        ];

        this.workflowParser = new WorkflowParser(allowedNodeTypes);
    }

    /**
     * Generate workflow from natural language
     * POST /api/ai/generate-workflow
     */
    async generateWorkflow(req: Request, res: Response): Promise<void> {
        try {
            const { prompt, context } = req.body;
            const userId = (req as any).user.id;

            if (!prompt) {
                res.status(400).json({ error: 'Prompt is required' });
                return;
            }

            // Check usage limits
            const canUse = await this.checkUsageLimit(userId);
            if (!canUse) {
                res.status(429).json({
                    error: 'Monthly AI generation limit reached. Upgrade to Pro for unlimited access.',
                    limit: this.FREE_TIER_LIMIT
                });
                return;
            }

            // Generate workflow
            const result = await this.aiService.generateWorkflow({
                prompt,
                context
            });

            // Parse and validate
            const validationResult = this.workflowParser.parse(result.data);

            if (!validationResult.valid) {
                // Try auto-fix
                const fixed = this.workflowParser.autoFix(result.data);
                const revalidation = this.workflowParser.parse(fixed);

                if (!revalidation.valid) {
                    res.status(400).json({
                        error: 'Generated workflow is invalid',
                        errors: validationResult.errors,
                        warnings: validationResult.warnings
                    });
                    return;
                }

                validationResult.workflow = revalidation.workflow;
            }

            // Track usage
            await this.trackUsage(userId, {
                tokensUsed: result.tokensUsed,
                type: 'generation'
            });

            res.json({
                workflow: validationResult.workflow,
                confidence: 0.85, // Can be enhanced with actual confidence scoring
                tokensUsed: result.tokensUsed,
                warnings: validationResult.warnings,
                cached: result.cached
            });

        } catch (error: any) {
            console.error('AI workflow generation error:', error);
            res.status(500).json({ error: 'Failed to generate workflow', message: error.message });
        }
    }

    /**
     * Get node suggestions based on context
     * POST /api/ai/suggest-nodes
     */
    async suggestNodes(req: Request, res: Response): Promise<void> {
        try {
            const { currentWorkflow, cursorPosition } = req.body;
            const userId = (req as any).user.id;

            const context = {
                workflowId: currentWorkflow?.id,
                workflowGoal: currentWorkflow?.name,
                lastNode: cursorPosition?.lastNode
            };

            const result = await this.aiService.suggestNodes(context);

            // Track usage
            await this.trackUsage(userId, {
                tokensUsed: result.tokensUsed,
                type: 'suggestion'
            });

            res.json({
                suggestions: result.data,
                tokensUsed: result.tokensUsed,
                cached: result.cached
            });

        } catch (error: any) {
            console.error('Node suggestion error:', error);
            res.status(500).json({ error: 'Failed to suggest nodes', message: error.message });
        }
    }

    /**
     * Debug workflow errors with AI
     * POST /api/ai/debug-error
     */
    async debugError(req: Request, res: Response): Promise<void> {
        try {
            const { error, workflow } = req.body;
            const userId = (req as any).user.id;

            if (!error || !workflow) {
                res.status(400).json({ error: 'Error details and workflow are required' });
                return;
            }

            const result = await this.aiService.debugError(error, workflow);

            // Track usage
            await this.trackUsage(userId, {
                tokensUsed: result.tokensUsed,
                type: 'debugging'
            });

            res.json({
                analysis: result.data.analysis,
                suggestions: result.data.suggestions,
                severity: result.data.severity,
                autoFixAvailable: result.data.autoFixAvailable,
                autoFix: result.data.autoFix,
                tokensUsed: result.tokensUsed
            });

        } catch (error: any) {
            console.error('AI debugging error:', error);
            res.status(500).json({ error: 'Failed to debug error', message: error.message });
        }
    }

    /**
     * Infer parameters for a node
     * POST /api/ai/infer-parameters
     */
    async inferParameters(req: Request, res: Response): Promise<void> {
        try {
            const { nodeType, context } = req.body;
            const userId = (req as any).user.id;

            if (!nodeType) {
                res.status(400).json({ error: 'Node type is required' });
                return;
            }

            const result = await this.aiService.inferParameters(nodeType, context);

            await this.trackUsage(userId, {
                tokensUsed: result.tokensUsed,
                type: 'suggestion'
            });

            res.json({
                parameters: result.data,
                confidence: 0.8,
                tokensUsed: result.tokensUsed
            });

        } catch (error: any) {
            console.error('Parameter inference error:', error);
            res.status(500).json({ error: 'Failed to infer parameters', message: error.message });
        }
    }

    /**
     * Get AI usage statistics
     * GET /api/ai/usage
     */
    async getUsage(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user.id;
            const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

            const usageRepo = AppDataSource.getRepository(AIUsage);
            const usage = await usageRepo.findOne({
                where: { userId, month: currentMonth }
            });

            const generationsLeft = usage
                ? Math.max(0, this.FREE_TIER_LIMIT - usage.generationsCount)
                : this.FREE_TIER_LIMIT;

            res.json({
                month: currentMonth,
                tokensUsed: usage?.tokensUsed || 0,
                generationsCount: usage?.generationsCount || 0,
                generationsLimit: this.FREE_TIER_LIMIT,
                generationsLeft,
                debuggingCount: usage?.debuggingCount || 0,
                suggestionsCount: usage?.suggestionsCount || 0,
                cost: usage?.cost || 0
            });

        } catch (error: any) {
            console.error('Get usage error:', error);
            res.status(500).json({ error: 'Failed to get usage statistics' });
        }
    }

    /**
     * Check if user can use AI features
     */
    private async checkUsageLimit(userId: string): Promise<boolean> {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const usageRepo = AppDataSource.getRepository(AIUsage);

        const usage = await usageRepo.findOne({
            where: { userId, month: currentMonth }
        });

        // Check if user has Pro subscription (implement later)
        // For now, enforce free tier limits
        return !usage || usage.generationsCount < this.FREE_TIER_LIMIT;
    }

    /**
     * Track AI usage
     */
    private async trackUsage(userId: string, data: { tokensUsed: number; type: 'generation' | 'debugging' | 'suggestion' }): Promise<void> {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const usageRepo = AppDataSource.getRepository(AIUsage);

        let usage = await usageRepo.findOne({
            where: { userId, month: currentMonth }
        });

        if (!usage) {
            usage = usageRepo.create({
                userId,
                month: currentMonth,
                tokensUsed: 0,
                generationsCount: 0,
                debuggingCount: 0,
                suggestionsCount: 0,
                cost: 0
            });
        }

        usage.tokensUsed += data.tokensUsed;
        usage.cost += (data.tokensUsed / 1000) * this.TOKEN_COST_PER_1K;

        if (data.type === 'generation') {
            usage.generationsCount += 1;
        } else if (data.type === 'debugging') {
            usage.debuggingCount += 1;
        } else if (data.type === 'suggestion') {
            usage.suggestionsCount += 1;
        }

        await usageRepo.save(usage);
    }
}
