/**
 * Execution Service - Business logic for execution management
 * 100% original implementation
 */

import { Repository } from 'typeorm';
import { Execution } from '../entities';
import { AppDataSource } from '../config/database';

export class ExecutionService {
    private repository: Repository<Execution>;

    constructor() {
        this.repository = AppDataSource.getRepository(Execution);
    }

    /**
     * Saves an execution result
     */
    async saveExecution(data: {
        id: string;
        workflowId: string;
        status: string;
        startTime: Date;
        endTime?: Date;
        nodeResults?: object;
        error?: string;
    }): Promise<Execution> {
        const execution = this.repository.create({
            id: data.id,
            workflowId: data.workflowId,
            status: data.status as any,
            startedAt: data.startTime,
            stoppedAt: data.endTime,
            executionData: data.nodeResults as any,
            error: data.error,
        });
        return await this.repository.save(execution);
    }

    /**
     * Gets all executions
     */
    async getAll(limit = 50): Promise<Execution[]> {
        return await this.repository.find({
            relations: ['workflow'],
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }

    /**
     * Gets an execution by ID
     */
    async getById(id: string): Promise<Execution | null> {
        return await this.repository.findOne({
            where: { id },
            relations: ['workflow'],
        });
    }

    /**
     * Gets executions for a specific workflow
     */
    async getByWorkflowId(workflowId: string, limit = 20): Promise<Execution[]> {
        return await this.repository.find({
            where: { workflowId },
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }

    /**
     * Deletes an execution
     */
    async delete(id: string): Promise<boolean> {
        const result = await this.repository.delete(id);
        return (result.affected || 0) > 0;
    }

    /**
     * Gets execution statistics
     */
    async getStats(): Promise<{
        total: number;
        success: number;
        error: number;
        running: number;
    }> {
        const [total, success, error, running] = await Promise.all([
            this.repository.count(),
            this.repository.count({ where: { status: 'success' } }),
            this.repository.count({ where: { status: 'error' } }),
            this.repository.count({ where: { status: 'running' } }),
        ]);

        return { total, success, error, running };
    }

    /**
     * Execute a workflow and save the execution
     * Used by worker processes
     */
    async executeWorkflow(workflowId: string, data: any = {}): Promise<Execution> {
        const { WorkflowRunner } = await import('@automation/workflow-engine');
        const { WorkflowService } = await import('./WorkflowService.js');

        const workflowService = new WorkflowService();
        const workflow = await workflowService.getById(workflowId);

        if (!workflow) {
            throw new Error(`Workflow not found: ${workflowId}`);
        }

        // Create execution record
        const execution = await this.repository.save({
            workflowId,
            status: 'running',
            startTime: new Date(),
        } as any);

        try {
            // Run workflow
            const runner = new WorkflowRunner({
                id: workflow.id,
                name: workflow.name,
                nodes: workflow.nodes as any,
                connections: workflow.connections as any,
                settings: workflow.settings as any,
            });

            const result = await runner.execute();

            // Update execution with results
            execution.status = result.status as any;
            execution.endTime = new Date();
            execution.nodeResults = Array.from(result.nodeResults.entries()).reduce(
                (acc, [key, value]) => {
                    acc[key] = value;
                    return acc;
                },
                {} as Record<string, any>
            );

            if (result.error) {
                execution.error = result.error;
            }

            await this.repository.save(execution);
            return execution;

        } catch (error: any) {
            execution.status = 'failed';
            execution.endTime = new Date();
            execution.error = error.message;
            await this.repository.save(execution);
            throw error;
        }
    }
}
