/**
 * Template Service - Workflow template management
 * CRUD operations, search, filtering, and recommendations
 */

import { Repository, Like, In } from 'typeorm';
import { WorkflowTemplate } from '../entities/WorkflowTemplate.entity';
import { Workflow } from '../entities/Workflow.entity';

export interface TemplateMetadata {
    name: string;
    description: string;
    categories: string[];
    tags: string[];
    author: string;
    imageUrl?: string;
    difficulty?: 'beginner' | 'intermediate' | 'advanced';
    estimatedTime?: number;
    useCase?: string;
}

export interface TemplateFilters {
    categories?: string[];
    tags?: string[];
    difficulty?: string;
    featured?: boolean;
    searchQuery?: string;
    minRating?: number;
}

export class TemplateService {
    constructor(
        private templateRepository: Repository<WorkflowTemplate>,
        private workflowRepository: Repository<Workflow>
    ) { }

    /**
     * Create template from workflow
     */
    async createFromWorkflow(
        workflow: Workflow,
        metadata: TemplateMetadata
    ): Promise<WorkflowTemplate> {
        const template = this.templateRepository.create({
            name: metadata.name,
            description: metadata.description,
            workflow: {
                nodes: workflow.nodes,
                connections: workflow.connections,
                settings: workflow.settings
            },
            categories: metadata.categories,
            tags: metadata.tags,
            author: metadata.author,
            imageUrl: metadata.imageUrl,
            metadata: {
                difficulty: metadata.difficulty,
                estimatedTime: metadata.estimatedTime,
                useCase: metadata.useCase
            },
            published: false // Requires review before publishing
        });

        return await this.templateRepository.save(template);
    }

    /**
     * Search templates
     */
    async searchTemplates(
        filters?: TemplateFilters,
        limit: number = 20,
        offset: number = 0
    ): Promise<{ templates: WorkflowTemplate[]; total: number }> {
        const query Builder = this.templateRepository.createQueryBuilder('template');

        // Only show published templates
        queryBuilder.where('template.published = :published', { published: true });

        // Search query
        if (filters?.searchQuery) {
            queryBuilder.andWhere(
                '(template.name ILIKE :query OR template.description ILIKE :query OR :query = ANY(template.tags))',
                { query: `%${filters.searchQuery}%` }
            );
        }

        // Category filter
        if (filters?.categories && filters.categories.length > 0) {
            queryBuilder.andWhere('template.categories && :categories', {
                categories: filters.categories
            });
        }

        // Tag filter
        if (filters?.tags && filters.tags.length > 0) {
            queryBuilder.andWhere('template.tags && :tags', {
                tags: filters.tags
            });
        }

        // Difficulty filter
        if (filters?.difficulty) {
            queryBuilder.andWhere("template.metadata->>'difficulty' = :difficulty", {
                difficulty: filters.difficulty
            });
        }

        // Featured filter
        if (filters?.featured) {
            queryBuilder.andWhere('template.featured = :featured', {
                featured: true
            });
        }

        // Rating filter
        if (filters?.minRating) {
            queryBuilder.andWhere('template.rating >= :minRating', {
                minRating: filters.minRating
            });
        }

        // Sorting: featured first, then by downloads, then by rating
        queryBuilder
            .orderBy('template.featured', 'DESC')
            .addOrderBy('template.downloads', 'DESC')
            .addOrderBy('template.rating', 'DESC')
            .addOrderBy('template.createdAt', 'DESC');

        // Pagination
        const total = await queryBuilder.getCount();
        const templates = await queryBuilder
            .skip(offset)
            .take(limit)
            .getMany();

        return { templates, total };
    }

    /**
     * Get template by ID
     */
    async getById(id: string): Promise<WorkflowTemplate | null> {
        return await this.templateRepository.findOne({ where: { id } });
    }

    /**
     * Get featured templates
     */
    async getFeatured(limit: number = 10): Promise<WorkflowTemplate[]> {
        return await this.templateRepository.find({
            where: { featured: true, published: true },
            order: { downloads: 'DESC', rating: 'DESC' },
            take: limit
        });
    }

    /**
     * Get popular templates
     */
    async getPopular(limit: number = 10): Promise<WorkflowTemplate[]> {
        return await this.templateRepository.find({
            where: { published: true },
            order: { downloads: 'DESC' },
            take: limit
        });
    }

    /**
     * Get templates by category
     */
    async getByCategory(category: string, limit: number = 20): Promise<WorkflowTemplate[]> {
        const queryBuilder = this.templateRepository.createQueryBuilder('template');

        return await queryBuilder
            .where('template.published = :published', { published: true })
            .andWhere(':category = ANY(template.categories)', { category })
            .orderBy('template.downloads', 'DESC')
            .take(limit)
            .getMany();
    }

    /**
     * Create workflow from template
     */
    async createWorkflowFromTemplate(
        templateId: string,
        workflowName: string,
        userId: string
    ): Promise<Workflow> {
        const template = await this.getById(templateId);

        if (!template) {
            throw new Error('Template not found');
        }

        // Increment download count
        await this.templateRepository.update(templateId, {
            downloads: template.downloads + 1
        });

        // Create new workflow from template
        const workflow = this.workflowRepository.create({
            name: workflowName || `${template.name} (Copy)`,
            nodes: template.workflow.nodes,
            connections: template.workflow.connections,
            settings: template.workflow.settings || {},
            active: false,
            createdBy: userId
        });

        return await this.workflowRepository.save(workflow);
    }

    /**
     * Rate template
     */
    async rateTemplate(templateId: string, rating: number): Promise<void> {
        if (rating < 1 || rating > 5) {
            throw new Error('Rating must be between 1 and 5');
        }

        const template = await this.getById(templateId);

        if (!template) {
            throw new Error('Template not found');
        }

        // Calculate new average rating
        const totalRating = template.rating * template.ratingCount;
        const newRatingCount = template.ratingCount + 1;
        const newAverage = (totalRating + rating) / newRatingCount;

        await this.templateRepository.update(templateId, {
            rating: Number(newAverage.toFixed(2)),
            ratingCount: newRatingCount
        });
    }

    /**
     * Update template
     */
    async update(
        id: string,
        updates: Partial<TemplateMetadata>
    ): Promise<WorkflowTemplate> {
        await this.templateRepository.update(id, {
            ...(updates.name && { name: updates.name }),
            ...(updates.description && { description: updates.description }),
            ...(updates.categories && { categories: updates.categories }),
            ...(updates.tags && { tags: updates.tags }),
            ...(updates.imageUrl && { imageUrl: updates.imageUrl }),
            ...(updates.difficulty || updates.estimatedTime || updates.useCase) && {
                metadata: {
                    difficulty: updates.difficulty,
                    estimatedTime: updates.estimatedTime,
                    useCase: updates.useCase
                }
            }
        });

        return (await this.getById(id))!;
    }

    /**
     * Delete template
     */
    async delete(id: string): Promise<void> {
        await this.templateRepository.delete(id);
    }

    /**
     * Publish template
     */
    async publish(id: string): Promise<void> {
        await this.templateRepository.update(id, { published: true });
    }

    /**
     * Unpublish template
     */
    async unpublish(id: string): Promise<void> {
        await this.templateRepository.update(id, { published: false });
    }

    /**
     * Feature template
     */
    async feature(id: string): Promise<void> {
        await this.templateRepository.update(id, { featured: true });
    }

    /**
     * Unfeature template
     */
    async unfeature(id: string): Promise<void> {
        await this.templateRepository.update(id, { featured: false });
    }

    /**
     * Get all categories
     */
    async getAllCategories(): Promise<string[]> {
        const templates = await this.templateRepository.find({
            select: ['categories'],
            where: { published: true }
        });

        const categoriesSet = new Set<string>();
        templates.forEach(template => {
            template.categories.forEach(cat => categoriesSet.add(cat));
        });

        return Array.from(categoriesSet).sort();
    }

    /**
     * Get all tags
     */
    async getAllTags(): Promise<string[]> {
        const templates = await this.templateRepository.find({
            select: ['tags'],
            where: { published: true }
        });

        const tagsSet = new Set<string>();
        templates.forEach(template => {
            template.tags.forEach(tag => tagsSet.add(tag));
        });

        return Array.from(tagsSet).sort();
    }
}
