/**
 * Workflow Repository - Database operations for workflows
 */

import { AppDataSource } from '../config/database';
import { Workflow } from '../entities/Workflow.entity';
import { Repository } from 'typeorm';

export class WorkflowRepository {
    private repo: Repository<Workflow>;

    constructor() {
        this.repo = AppDataSource.getRepository(Workflow);
    }

    /**
     * Get all workflows for a user
     */
    async findAll(userId?: string): Promise<Workflow[]> {
        const query = this.repo.createQueryBuilder('workflow')
            .leftJoinAndSelect('workflow.createdBy', 'user')
            .orderBy('workflow.updatedAt', 'DESC');

        if (userId) {
            query.where('workflow.createdById = :userId', { userId });
        }

        return query.getMany();
    }

    /**
     * Get a single workflow by ID
     */
    async findById(id: string): Promise<Workflow | null> {
        return this.repo.findOne({
            where: { id },
            relations: ['createdBy'],
        });
    }

    /**
     * Create a new workflow
     */
    async create(data: Partial<Workflow>): Promise<Workflow> {
        const workflow = this.repo.create(data);
        return this.repo.save(workflow);
    }

    /**
     * Update an existing workflow
     */
    async update(id: string, data: Partial<Workflow>): Promise<Workflow | null> {
        await this.repo.update(id, data);
        return this.findById(id);
    }

    /**
     * Delete a workflow
     */
    async delete(id: string): Promise<boolean> {
        const result = await this.repo.delete(id);
        return (result.affected ?? 0) > 0;
    }

    /**
     * Activate/deactivate a workflow
     */
    async setActive(id: string, active: boolean): Promise<Workflow | null> {
        await this.repo.update(id, { active });
        return this.findById(id);
    }

    /**
     * Search workflows by name or tags
     */
    async search(query: string, userId?: string): Promise<Workflow[]> {
        const qb = this.repo.createQueryBuilder('workflow')
            .leftJoinAndSelect('workflow.createdBy', 'user')
            .where('workflow.name ILIKE :query', { query: `%${query}%` });

        if (userId) {
            qb.andWhere('workflow.createdById = :userId', { userId });
        }

        return qb.getMany();
    }

    /**
     * Get active workflows
     */
    async findActive(userId?: string): Promise<Workflow[]> {
        const query = this.repo.createQueryBuilder('workflow')
            .where('workflow.active = :active', { active: true });

        if (userId) {
            query.andWhere('workflow.createdById = :userId', { userId });
        }

        return query.getMany();
    }
}
