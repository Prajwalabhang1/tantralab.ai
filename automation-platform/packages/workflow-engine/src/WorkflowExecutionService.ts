/**
 * Workflow Execution Service
 * Main entry point that ties everything together
 */

import { WorkflowQueue, WorkflowExecutionJob } from './queue/WorkflowQueue';
import { WorkflowExecutor } from './executor/WorkflowExecutor';
import { NodeExecutorRegistry } from './nodes/NodeExecutorRegistry';
import { IWorkflow, INodeExecutionData } from './types/execution.types';
import type { Job } from 'bull';

export class WorkflowExecutionService {
    private queue: WorkflowQueue;
    private executor: WorkflowExecutor;
    private isProcessing: boolean = false;

    constructor() {
        this.queue = new WorkflowQueue();
        this.executor = new WorkflowExecutor();

        console.log('🚀 Workflow Execution Service initialized');
    }

    /**
     * Start processing jobs from the queue
     * Call this in worker mode
     */
    async startWorker(concurrency: number = 5): Promise<void> {
        if (this.isProcessing) {
            console.warn('⚠️  Worker already running');
            return;
        }

        console.log(`🔧 Starting workflow execution worker (concurrency: ${concurrency})`);

        this.isProcessing = true;

        this.queue.process(concurrency, async (job: Job<WorkflowExecutionJob>) => {
            return await this.processJob(job);
        });

        console.log('✅ Worker ready to process workflows');
    }

    /**
     * Execute a workflow immediately (no queue)
     */
    async executeWorkflow(
        workflow: IWorkflow,
        executionId: string,
        mode: 'manual' | 'trigger' | 'webhook' | 'schedule' = 'manual',
        inputData?: INodeExecutionData[]
    ): Promise<any> {
        console.log(`🚀 Executing workflow: ${workflow.name} (${executionId})`);

        return await this.executor.execute(
            workflow,
            executionId,
            mode,
            inputData
        );
    }

    /**
     * Queue a workflow for execution
     */
    async queueWorkflow(
        workflowId: string,
        executionId: string,
        mode: 'manual' | 'trigger' | 'webhook' | 'schedule' = 'manual',
        inputData?: any[],
        userId?: string
    ): Promise<string> {
        const job = await this.queue.addJob({
            workflowId,
            executionId,
            mode,
            inputData,
            userId,
        });

        console.log(`📥 Queued workflow ${workflowId} as job ${job.id}`);

        return job.id.toString();
    }

    /**
     * Process a job from the queue
     */
    private async processJob(job: Job<WorkflowExecutionJob>): Promise<any> {
        const { workflowId, executionId, mode, inputData } = job.data;

        console.log(`🔄 Processing job ${job.id}: workflow ${workflowId}`);

        try {
            // In a real implementation, we'd fetch the workflow from database
            // For now, this is a placeholder
            const workflow: IWorkflow = await this.fetchWorkflow(workflowId);

            // Execute the workflow
            const result = await this.executor.execute(
                workflow,
                executionId,
                mode,
                inputData
            );

            console.log(`✅ Job ${job.id} completed successfully`);

            return {
                success: true,
                executionId,
                status: result.status,
                data: result.data,
            };
        } catch (error: any) {
            console.error(`❌ Job ${job.id} failed:`, error);

            throw error; // Bull will handle retries
        }
    }

    /**
     * Fetch workflow from database (placeholder)
     */
    private async fetchWorkflow(workflowId: string): Promise<IWorkflow> {
        // This will be replaced with actual database query
        throw new Error('fetchWorkflow not implemented - needs database integration');
    }

    /**
     * Get job status
     */
    async getJobStatus(jobId: string): Promise<any> {
        const job = await this.queue.getJob(jobId);

        if (!job) {
            return { status: 'not_found' };
        }

        const state = await job.getState();

        return {
            jobId: job.id,
            status: state,
            progress: job.progress(),
            attempts: job.attemptsMade,
            data: job.data,
            failedReason: job.failedReason,
        };
    }

    /**
     * Get queue statistics
     */
    async getQueueStats(): Promise<any> {
        return await this.queue.getJobCounts();
    }

    /**
     * Pause queue processing
     */
    async pauseQueue(): Promise<void> {
        await this.queue.pause();
        console.log('⏸️  Queue paused');
    }

    /**
     * Resume queue processing
     */
    async resumeQueue(): Promise<void> {
        await this.queue.resume();
        console.log('▶️  Queue resumed');
    }

    /**
     * Graceful shutdown
     */
    async shutdown(): Promise<void> {
        console.log('🛑 Shutting down workflow execution service...');

        await this.queue.close();
        this.isProcessing = false;

        console.log('✅ Shutdown complete');
    }
}

// Export singleton instance
export const workflowExecutionService = new WorkflowExecutionService();
