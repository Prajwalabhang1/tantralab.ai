/**
 * Workflow Controller - HTTP request handlers for workflows
 * 100% original implementation
 */

import { Request, Response } from 'express';
import { WorkflowService } from '../services';
import { QueueService } from '../services/QueueService';

export class WorkflowController {
    constructor(
        private workflowService: WorkflowService,
        private queueService: QueueService
    ) { }

    /**
     * GET /api/workflows - List all workflows
     */
    async getAll(req: Request, res: Response): Promise<void> {
        try {
            const workflows = await this.workflowService.getAll();
            res.json(workflows);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch workflows' });
        }
    }

    /**
     * GET /api/workflows/:id - Get workflow by ID
     */
    async getById(req: Request, res: Response): Promise<void> {
        try {
            const workflow = await this.workflowService.getById(req.params.id);

            if (!workflow) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            res.json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch workflow' });
        }
    }

    /**
     * POST /api/workflows - Create new workflow
     */
    async create(req: Request, res: Response): Promise<void> {
        try {
            const { name, nodes, connections, settings } = req.body;

            if (!name || !nodes || !connections) {
                res.status(400).json({ error: 'Missing required fields' });
                return;
            }

            const workflow = await this.workflowService.create({
                name,
                nodes,
                connections,
                settings,
            });

            res.status(201).json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to create workflow' });
        }
    }

    /**
     * PUT /api/workflows/:id - Update workflow
     */
    async update(req: Request, res: Response): Promise<void> {
        try {
            const { name, nodes, connections, settings, active } = req.body;

            const workflow = await this.workflowService.update(req.params.id, {
                name,
                nodes,
                connections,
                settings,
                active,
            });

            if (!workflow) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            res.json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to update workflow' });
        }
    }

    /**
     * DELETE /api/workflows/:id - Delete workflow
     */
    async delete(req: Request, res: Response): Promise<void> {
        try {
            const deleted = await this.workflowService.delete(req.params.id);

            if (!deleted) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            res.status(204).send();
        } catch (error) {
            res.status(500).json({ error: 'Failed to delete workflow' });
        }
    }

    /**
     * POST /api/workflows/:id/execute - Execute workflow
     */
    async execute(req: Request, res: Response): Promise<void> {
        try {
            const workflowId = req.params.id;
            const workflow = await this.workflowService.getById(workflowId);

            if (!workflow) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            // Add to queue for background execution
            const executionId = await this.queueService.enqueueWorkflowExecution(
                workflowId,
                req.body.triggerData
            );

            res.status(202).json({
                executionId,
                message: 'Workflow execution queued',
            });
        } catch (error) {
            res.status(500).json({ error: 'Failed to execute workflow' });
        }
    }

    /**
     * PUT /api/workflows/:id/draft - Save draft changes
     */
    async saveDraft(req: Request, res: Response): Promise<void> {
        try {
            const { nodes, connections, settings, name } = req.body;
            const workflow = await this.workflowService.saveDraft(req.params.id, {
                name,
                nodes,
                connections,
                settings,
            });

            if (!workflow) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            res.json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to save draft' });
        }
    }

    /**
     * POST /api/workflows/:id/publish - Publish workflow
     */
    async publish(req: Request, res: Response): Promise<void> {
        try {
            const { changeDescription } = req.body;
            const workflow = await this.workflowService.publish(
                req.params.id,
                changeDescription
            );

            if (!workflow) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            res.json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to publish workflow' });
        }
    }

    /**
     * POST /api/workflows/:id/archive - Archive workflow
     */
    async archive(req: Request, res: Response): Promise<void> {
        try {
            const workflow = await this.workflowService.archive(req.params.id);

            if (!workflow) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            res.json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to archive workflow' });
        }
    }

    /**
     * POST /api/workflows/:id/discard-draft - Discard unpublished changes
     */
    async discardDraft(req: Request, res: Response): Promise<void> {
        try {
            const workflow = await this.workflowService.discardDraft(req.params.id);

            if (!workflow) {
                res.status(404).json({ error: 'Workflow not found' });
                return;
            }

            res.json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to discard draft' });
        }
    }

    /**
     * GET /api/workflows/:id/versions - Get workflow version history
     */
    async getVersions(req: Request, res: Response): Promise<void> {
        try {
            const versions = await this.workflowService.getVersions(req.params.id);
            res.json(versions);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch versions' });
        }
    }

    /**
     * POST /api/workflows/:id/versions/:versionId/restore - Restore workflow to a specific version
     */
    async restoreVersion(req: Request, res: Response): Promise<void> {
        try {
            const { id, versionId } = req.params;
            const workflow = await this.workflowService.restoreVersion(id, versionId);

            if (!workflow) {
                res.status(404).json({ error: 'Workflow or version not found' });
                return;
            }

            res.json(workflow);
        } catch (error) {
            res.status(500).json({ error: 'Failed to restore version' });
        }
    }
}
