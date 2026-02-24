/**
 * AI Controller - Handle AI-powered features
 * Production endpoints for workflow generation, error analysis, etc.
 */

import { Request, Response } from 'express';
import { OpenAIService, WorkflowGenerator } from '@automation/ai-engine';

// Initialize AI services (will be properly configured in production)
const openaiService = new OpenAIService({
    apiKey: process.env.OPENAI_API_KEY || 'test-key',
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
});

const workflowGenerator = new WorkflowGenerator(openaiService);

/**
 * POST /api/ai/generate-workflow - Generate workflow from natural language
 */
export async function generateWorkflow(req: Request, res: Response): Promise<void> {
    try {
        const { prompt } = req.body;

        if (!prompt || typeof prompt !== 'string') {
            res.status(400).json({ message: 'Prompt is required and must be a string' });
            return;
        }

        // Check if OpenAI is configured
        if (!process.env.OPENAI_API_KEY) {
            res.status(503).json({
                message: 'AI features not configured. Please set OPENAI_API_KEY.',
            });
            return;
        }

        // Generate workflow
        const workflow = await workflowGenerator.generateFromPrompt(prompt);

        res.json({
            message: 'Workflow generated successfully',
            workflow,
            metadata: {
                prompt,
                generatedAt: new Date().toISOString(),
            },
        });
    } catch (error: any) {
        console.error('AI workflow generation error:', error);
        res.status(500).json({
            message: 'Failed to generate workflow',
            error: error.message,
        });
    }
}

/**
 * POST /api/ai/suggest-node - Suggest next workflow node
 */
export async function suggestNode(req: Request, res: Response): Promise<void> {
    try {
        const { workflow, lastNode } = req.body;

        if (!workflow) {
            res.status(400).json({ message: 'Workflow context is required' });
            return;
        }

        // TODO: Implement node suggestion logic
        // For now, return mock suggestions
        const suggestions = [
            {
                nodeType: 'httpRequest',
                reason: 'Make API call to process data',
                confidence: 0.9,
                suggestedParameters: {
                    method: 'POST',
                    url: 'https://api.example.com',
                },
            },
            {
                nodeType: 'dataMapper',
                reason: 'Transform data for next step',
                confidence: 0.7,
                suggestedParameters: {
                    operation: 'merge',
                },
            },
        ];

        res.json({ suggestions });
    } catch (error: any) {
        console.error('Node suggestion error:', error);
        res.status(500).json({
            message: 'Failed to suggest nodes',
            error: error.message,
        });
    }
}

/**
 * POST /api/ai/analyze-error - Analyze workflow error with AI
 */
export async function analyzeError(req: Request, res: Response): Promise<void> {
    try {
        const { error, nodeType, parameters } = req.body;

        if (!error) {
            res.status(400).json({ message: 'Error message is required' });
            return;
        }

        // TODO: Implement AI error analysis
        // For now, return mock analysis
        const analysis = {
            rootCause: 'API endpoint returned 404 - resource not found',
            suggestions: [
                {
                    title: 'Check API URL',
                    description: 'Verify the URL is correct and the endpoint exists',
                    fix: 'Update the URL parameter in node configuration',
                },
                {
                    title: 'Check Authentication',
                    description: 'Ensure API credentials are valid',
                    fix: 'Verify authentication headers or tokens',
                },
            ],
            documentation: 'https://docs.tantrayan.ai/troubleshooting/api-errors',
        };

        res.json({ analysis });
    } catch (error: any) {
        console.error('Error analysis error:', error);
        res.status(500).json({
            message: 'Failed to analyze error',
            error: error.message,
        });
    }
}

/**
 * POST /api/ai/detect-schema - Detect data schema
 */
export async function detectSchema(req: Request, res: Response): Promise<void> {
    try {
        const { data } = req.body;

        if (!Array.isArray(data) || data.length === 0) {
            res.status(400).json({ message: 'Data array is required' });
            return;
        }

        // TODO: Implement AI schema detection
        // For now, return mock schema
        const schema = {
            fields: {
                id: { type: 'string', required: true },
                name: { type: 'string', required: true },
                email: { type: 'string', required: false },
                createdAt: { type: 'date', required: true },
            },
            suggestions: [
                {
                    operation: 'Add email validation',
                    description: 'Validate email format before processing',
                },
                {
                    operation: 'Format dates',
                    description: 'Convert createdAt to ISO 8601 format',
                },
            ],
        };

        res.json({ schema });
    } catch (error: any) {
        console.error('Schema detection error:', error);
        res.status(500).json({
            message: 'Failed to detect schema',
            error: error.message,
        });
    }
}

/**
 * GET /api/ai/health - Check AI services health
 */
export async function aiHealth(req: Request, res: Response): Promise<void> {
    try {
        const configured = !!process.env.OPENAI_API_KEY;
        let operational = false;

        if (configured) {
            operational = await openaiService.healthCheck();
        }

        res.json({
            configured,
            operational,
            model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
        });
    } catch (error: any) {
        res.status(500).json({
            configured: !!process.env.OPENAI_API_KEY,
            operational: false,
            error: error.message,
        });
    }
}
