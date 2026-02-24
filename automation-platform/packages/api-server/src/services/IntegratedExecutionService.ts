/**
 * Integrated Workflow Execution Service with Database
 * Connects execution engine to PostgreSQL repositories
 */

import { WorkflowQueue, WorkflowExecutionJob } from '@automation/workflow-engine';
import { WorkflowExecutor } from '@automation/workflow-engine';
import { WorkflowRepository } from '../repositories/WorkflowRepository';
import { ExecutionRepository } from '../repositories/ExecutionRepository';
import type { Job } from 'bull';
import type { IWorkflow } from '@automation/workflow-engine';

export class IntegratedExecutionService {
    private queue: WorkflowQueue;
    private executor: WorkflowExecutor;
    private workflowRepo: WorkflowRepository;
    private executionRepo: ExecutionRepository;

    constructor() {
        this.queue = new WorkflowQueue();
        this.executor = new WorkflowExecutor();
        this.workflowRepo = new WorkflowRepository();
        this.executionRepo = new ExecutionRepository();

        console.log('🚀 Integrated Execution Service initialized');
    }

    /**
     * Queue a workflow for execution
     */
    async executeWorkflow(
        workflowId: string,
        mode: 'manual' | 'trigger' | 'webhook' | 'schedule' = 'manual',
        userId?: string
    ): Promise<string> {
        // 1. Create execution record
        const execution = await this.executionRepo.create({
            workflowId,
            mode,
            status: 'running',
        });

        console.log(`📝 Created execution record: ${execution.id}`);

        // 2. Queue the job
        const job = await this.queue.addJob({
            workflowId,
            executionId: execution.id,
            mode,
            userId,
        });

        console.log(`📥 Queued execution ${execution.id} as job ${job.id}`);

        return execution.id;
    }

    /**
     * Start worker to process queued executions
     */
    async startWorker(concurrency: number = 5): Promise<void> {
        console.log(`🔧 Starting execution worker (concurrency: ${concurrency})`);

        this.queue.process(concurrency, async (job: Job<WorkflowExecutionJob>) => {
            return await this.processExecution(job);
        });

        console.log('✅ Worker ready to process workflow executions');
    }

    /**
     * Process a workflow execution job
     */
    private async processExecution(job: Job<WorkflowExecutionJob>): Promise<any> {
        const { workflowId, executionId, mode } = job.data;

        console.log(`🔄 Processing execution ${executionId} for workflow ${workflowId}`);

        try {
            // 1. Fetch workflow from database
            const workflowEntity = await this.workflowRepo.findById(workflowId);
            if (!workflowEntity) {
                throw new Error(`Workflow ${workflowId} not found`);
            }

            // 2. Convert to execution format
            const workflow: IWorkflow = {
                id: workflowEntity.id,
                name: workflowEntity.name,
                active: workflowEntity.active,
                nodes: workflowEntity.nodes as any[],
                connections: workflowEntity.connections as any[],
                settings: workflowEntity.settings,
            };

            // 3. Execute the workflow
            const result = await this.executor.execute(
                workflow,
                executionId,
                mode
            );

            // 4. Update execution in database
            const finalStatus = result.status === 'success' ? 'success' : 'error';
            await this.executionRepo.complete(executionId, finalStatus, {
                executionData: result.data,
                error: result.error?.message,
            });

            console.log(`✅ Execution ${executionId} completed: ${result.status}`);

            return {
                success: result.status === 'success',
                executionId,
                status: result.status,
            };
        } catch (error: any) {
            console.error(`❌ Execution ${executionId} failed:`, error);

            // Update execution as failed
            await this.executionRepo.complete(executionId, 'error', {
                error: error.message,
            });

            throw error; // Bull will handle retries
        }
    }

    /**
     * Get execution status
     */
    async getExecutionStatus(executionId: string): Promise<any> {
        const execution = await this.executionRepo.findById(executionId);
        if (!execution) {
            return { status: 'not_found' };
        }

        return {
            id: execution.id,
            workflowId: execution.workflowId,
            status: execution.status,
            mode: execution.mode,
            startedAt: execution.startedAt,
            stoppedAt: execution.stoppedAt,
            executionData: execution.executionData,
            error: execution.error,
            retryCount: execution.retryCount,
        };
    }

    /**
     * Get queue statistics
     */
    async getQueueStats(): Promise<any> {
        return await this.queue.getJobCounts();
    }

    /**
     * Get execution statistics
     */
    async getExecutionStats(workflowId?: string): Promise<any> {
        return await this.executionRepo.getStats(workflowId);
    }

    /**
     * Stop queue processing
     */
    async shutdown(): Promise<void> {
        console.log('🛑 Shutting down execution service...');
        await this.queue.close();
        console.log('✅ Shutdown complete');
    }

    /**
     * Get the queue instance (for Bull Board)
     */
    getQueue(): any {
        return this.queue.getQueue();
    }
}

// Export singleton
export const integratedExecutionService = new IntegratedExecutionService();
