/**
 * Execution Repository - Database operations for workflow executions
 */

import { AppDataSource } from '../config/database';
import { Execution } from '../entities/Execution.entity';
import { Repository, FindOptionsWhere } from 'typeorm';

export class ExecutionRepository {
    private repo: Repository<Execution>;

    constructor() {
        this.repo = AppDataSource.getRepository(Execution);
    }

    /**
     * Get all executions with optional filters
     */
    async findAll(filters?: {
        workflowId?: string;
        status?: string;
        mode?: string;
        limit?: number;
        offset?: number;
    }): Promise<{ executions: Execution[]; total: number }> {
        const qb = this.repo.createQueryBuilder('execution')
            .leftJoinAndSelect('execution.workflow', 'workflow')
            .orderBy('execution.startedAt', 'DESC');

        if (filters?.workflowId) {
            qb.andWhere('execution.workflowId = :workflowId', { workflowId: filters.workflowId });
        }

        if (filters?.status) {
            qb.andWhere('execution.status = :status', { status: filters.status });
        }

        if (filters?.mode) {
            qb.andWhere('execution.mode = :mode', { mode: filters.mode });
        }

        // Get total count
        const total = await qb.getCount();

        // Apply pagination
        if (filters?.limit) {
            qb.limit(filters.limit);
        }
        if (filters?.offset) {
            qb.offset(filters.offset);
        }

        const executions = await qb.getMany();

        return { executions, total };
    }

    /**
     * Get a single execution by ID
     */
    async findById(id: string): Promise<Execution | null> {
        return this.repo.findOne({
            where: { id },
            relations: ['workflow'],
        });
    }

    /**
     * Create a new execution record
     */
    async create(data: {
        workflowId: string;
        mode: 'manual' | 'trigger' | 'webhook' | 'schedule';
        status?: 'running' | 'success' | 'error' | 'waiting';
    }): Promise<Execution> {
        const execution = this.repo.create({
            ...data,
            status: data.status || 'running',
            startedAt: new Date(),
            retryCount: 0,
        });
        return this.repo.save(execution);
    }

    /**
     * Update execution status and data
     */
    async update(id: string, data: Partial<Execution>): Promise<Execution | null> {
        await this.repo.update(id, data);
        return this.findById(id);
    }

    /**
     * Mark execution as completed (success or error)
     */
    async complete(id: string, status: 'success' | 'error', data?: {
        executionData?: Record<string, any>;
        error?: string;
    }): Promise<Execution | null> {
        await this.repo.update(id, {
            status,
            stoppedAt: new Date(),
            ...data,
        });
        return this.findById(id);
    }

    /**
     * Increment retry count
     */
    async incrementRetry(id: string): Promise<void> {
        await this.repo.increment({ id }, 'retryCount', 1);
    }

    /**
     * Delete an execution
     */
    async delete(id: string): Promise<boolean> {
        const result = await this.repo.delete(id);
        return (result.affected ?? 0) > 0;
    }

    /**
     * Delete old executions (cleanup)
     */
    async deleteOlderThan(days: number): Promise<number> {
        const date = new Date();
        date.setDate(date.getDate() - days);

        const result = await this.repo
            .createQueryBuilder()
            .delete()
            .where('startedAt < :date', { date })
            .execute();

        return result.affected ?? 0;
    }

    /**
     * Get execution statistics
     */
    async getStats(workflowId?: string): Promise<{
        total: number;
        running: number;
        success: number;
        error: number;
    }> {
        const qb = this.repo.createQueryBuilder('execution');

        if (workflowId) {
            qb.where('execution.workflowId = :workflowId', { workflowId });
        }

        const [total, running, success, error] = await Promise.all([
            qb.getCount(),
            qb.clone().andWhere('execution.status = :status', { status: 'running' }).getCount(),
            qb.clone().andWhere('execution.status = :status', { status: 'success' }).getCount(),
            qb.clone().andWhere('execution.status = :status', { status: 'error' }).getCount(),
        ]);

        return { total, running, success, error };
    }
}
