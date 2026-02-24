/**
 * Execution Controller - HTTP endpoints for workflow execution
 * Updated to use IntegratedExecutionService
 */

import { Request, Response } from 'express';
import { integratedExecutionService } from '../services/IntegratedExecutionService';

export class ExecutionController {
    /**
     * POST /api/workflows/:id/execute - Execute a workflow
     */
    async execute(req: Request, res: Response): Promise<void> {
        try {
            const workflowId = req.params.id;
            const mode = (req.body.mode || 'manual') as 'manual' | 'trigger' | 'webhook' | 'schedule';

            // Queue the workflow execution
            const executionId = await integratedExecutionService.executeWorkflow(
                workflowId,
                mode
            );

            res.status(202).json({
                message: 'Workflow execution queued',
                executionId,
            });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/executions - List executions
     */
    async getAll(req: Request, res: Response): Promise<void> {
        try {
            const { ExecutionRepository } = await import('../repositories/ExecutionRepository');
            const repo = new ExecutionRepository();

            const limit = parseInt(req.query.limit as string) || 50;
            const offset = parseInt(req.query.offset as string) || 0;
            const workflowId = req.query.workflowId as string;
            const status = req.query.status as string;

            const { executions, total } = await repo.findAll({
                workflowId,
                status,
                limit,
                offset,
            });

            res.json({
                executions,
                total,
                limit,
                offset,
            });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/executions/:id - Get execution by ID
     */
    async getById(req: Request, res: Response): Promise<void> {
        try {
            const executionId = req.params.id;
            const execution = await integratedExecutionService.getExecutionStatus(executionId);

            if (execution.status === 'not_found') {
                res.status(404).json({ error: 'Execution not found' });
                return;
            }

            res.json(execution);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/executions/:id - Delete execution
     */
    async delete(req: Request, res: Response): Promise<void> {
        try {
            const { ExecutionRepository } = await import('../repositories/ExecutionRepository');
            const repo = new ExecutionRepository();

            const deleted = await repo.delete(req.params.id);

            if (!deleted) {
                res.status(404).json({ error: 'Execution not found' });
                return;
            }

            res.status(204).send();
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/executions/stats - Get execution statistics
     */
    async getStats(req: Request, res: Response): Promise<void> {
        try {
            const workflowId = req.query.workflowId as string;
            const stats = await integratedExecutionService.getExecutionStats(workflowId);

            res.json(stats);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/queue/stats - Get queue statistics
     */
    async getQueueStats(req: Request, res: Response): Promise<void> {
        try {
            const stats = await integratedExecutionService.getQueueStats();
            res.json(stats);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
}
