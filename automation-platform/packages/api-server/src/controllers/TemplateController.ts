/**
 * Template Controller - API endpoints for workflow templates
 */

import { Request, Response } from 'express';
import { TemplateService } from '../services/TemplateService';
import { AppDataSource } from '../config/database';
import { WorkflowTemplate } from '../entities/WorkflowTemplate.entity';
import { Workflow } from '../entities/Workflow.entity';

const templateService = new TemplateService(
    AppDataSource.getRepository(WorkflowTemplate),
    AppDataSource.getRepository(Workflow)
);

export class TemplateController {
    /**
     * GET /api/templates
     * Search and filter templates
     */
    static async search(req: Request, res: Response) {
        try {
            const {
                searchQuery,
                categories,
                tags,
                difficulty,
                featured,
                minRating,
                limit = 20,
                offset = 0
            } = req.query;

            const filters = {
                searchQuery: searchQuery as string,
                categories: categories ? (categories as string).split(',') : undefined,
                tags: tags ? (tags as string).split(',') : undefined,
                difficulty: difficulty as string,
                featured: featured === 'true',
                minRating: minRating ? Number(minRating) : undefined
            };

            const result = await templateService.searchTemplates(
                filters,
                Number(limit),
                Number(offset)
            );

            res.json({
                success: true,
                templates: result.templates,
                total: result.total,
                limit: Number(limit),
                offset: Number(offset)
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/templates/:id
     * Get template by ID
     */
    static async getById(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const template = await templateService.getById(id);

            if (!template) {
                return res.status(404).json({
                    success: false,
                    error: 'Template not found'
                });
            }

            res.json({
                success: true,
                template
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/templates/featured
     * Get featured templates
     */
    static async getFeatured(req: Request, res: Response) {
        try {
            const { limit = 10 } = req.query;
            const templates = await templateService.getFeatured(Number(limit));

            res.json({
                success: true,
                templates
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/templates/popular
     * Get popular templates
     */
    static async getPopular(req: Request, res: Response) {
        try {
            const { limit = 10 } = req.query;
            const templates = await templateService.getPopular(Number(limit));

            res.json({
                success: true,
                templates
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/templates/category/:category
     * Get templates by category
     */
    static async getByCategory(req: Request, res: Response) {
        try {
            const { category } = req.params;
            const { limit = 20 } = req.query;

            const templates = await templateService.getByCategory(
                category,
                Number(limit)
            );

            res.json({
                success: true,
                templates
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/templates/:id/use
     * Create workflow from template
     */
    static async createFromTemplate(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name } = req.body;
            const userId = req.user?.id || 'system';

            const workflow = await templateService.createWorkflowFromTemplate(
                id,
                name,
                userId
            );

            res.json({
                success: true,
                workflow,
                message: 'Workflow created from template'
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/templates/:id/rate
     * Rate a template
     */
    static async rate(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { rating } = req.body;

            if (!rating || rating < 1 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    error: 'Rating must be between 1 and 5'
                });
            }

            await templateService.rateTemplate(id, rating);

            res.json({
                success: true,
                message: 'Template rated successfully'
            });
        } catch (error: any) {
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/templates/create
     * Create new template from workflow
     */
    static async create(req: Request, res: Response) {
        try {
            const { workflowId, metadata } = req.body;

            const workflow = await AppDataSource.getRepository(Workflow).findOne({
                where: { id: workflowId }
            });

            if (!workflow) {
                return res.status(404).json({
                    success: false,
                    error: 'Workflow not found'
                });
            }

            const template = await templateService.createFromWorkflow(workflow, metadata);

            res.status(201).json({
                success: true,
                template,
                message: 'Template created successfully'
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/templates/categories
     * Get all categories
     */
    static async getCategories(req: Request, res: Response) {
        try {
            const categories = await templateService.getAllCategories();

            res.json({
                success: true,
                categories
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/templates/tags
     * Get all tags
     */
    static async getTags(req: Request, res: Response) {
        try {
            const tags = await templateService.getAllTags();

            res.json({
                success: true,
                tags
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}
