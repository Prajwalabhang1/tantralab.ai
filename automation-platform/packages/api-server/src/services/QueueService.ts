/**
 * Queue Service - Bull-based job queue
 * Supports both main (enqueue only) and worker (process) modes
 */

import Queue from 'bull';
import type { Job } from 'bull';
import type { WorkflowService } from './WorkflowService';
import type { ExecutionService } from './ExecutionService';

export class QueueService {
    private queue: Queue.Queue;
    private isWorkerMode: boolean;
    private processingJobs = false;

    constructor(
        private workflowService: WorkflowService,
        private executionService: ExecutionService
    ) {
        // Check if running in worker mode
        this.isWorkerMode = process.env.EXECUTION_MODE === 'queue' && process.env.PROCESS_TYPE === 'worker';

        this.queue = new Queue('workflow-execution', {
            redis: {
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT || '6379'),
            },
            settings: {
                stalledInterval: 30000, // Check for stalled jobs every 30s
                maxStalledCount: 3, // Retry stalled jobs 3 times
            },
        });

        // In worker mode, don't auto-start processing (use startWorker instead)
        if (!this.isWorkerMode) {
            console.log('📦 Queue initialized in main mode (enqueue only)');
        }
    }

    /**
     * Start worker mode - process jobs from queue
     * Only call this in worker processes!
     */
    async startWorker(): Promise<void> {
        if (this.processingJobs) {
            console.log('⚠️ Worker already processing jobs');
            return;
        }

        console.log('🔧 Starting Bull worker for workflow execution...');
        console.log(`⚙️ Concurrency: ${process.env.WORKER_CONCURRENCY || 5} jobs`);

        this.processingJobs = true;

        // Process workflow execution jobs
        this.queue.process(
            'execute-workflow',
            parseInt(process.env.WORKER_CONCURRENCY || '5'),
            async (job: Job) => {
                const { workflowId, data } = job.data;

                console.log(`🚀 Worker processing job ${job.id}: workflow ${workflowId}`);

                try {
                    // Execute the workflow
                    const execution = await this.executionService.executeWorkflow(workflowId, data);

                    console.log(`✅ Job ${job.id} completed: execution ${execution.id}`);

                    return {
                        success: true,
                        executionId: execution.id,
                    };
                } catch (error: any) {
                    console.error(`❌ Job ${job.id} failed:`, error.message);
                    throw error; // Bull will handle retry logic
                }
            }
        );

        // Event handlers
        this.queue.on('completed', (job: Job, result: any) => {
            console.log(`✅ Job ${job.id} completed successfully`);
        });

        this.queue.on('failed', (job: Job | undefined, error: Error) => {
            console.error(`❌ Job ${job?.id} failed:`, error.message);
        });

        this.queue.on('stalled', (job: Job) => {
            console.warn(`⚠️ Job ${job.id} stalled, will retry`);
        });

        console.log('✅ Worker ready to process jobs');
    }

    /**
     * Enqueue a workflow execution job
     */
    async enqueueWorkflowExecution(workflowId: string, data: any = {}): Promise<string> {
        const job = await this.queue.add(
            'execute-workflow',
            { workflowId, data },
            {
                attempts: 3, // Retry up to 3 times
                backoff: {
                    type: 'exponential',
                    delay: 2000, // Start with 2 second delay
                },
                removeOnComplete: true, // Clean up completed jobs
                removeOnFail: false, // Keep failed jobs for debugging
            }
        );

        console.log(`📥 Enqueued workflow ${workflowId} as job ${job.id}`);

        return job.id.toString();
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
        const progress = job.progress();

        return {
            id: job.id,
            status: state,
            progress,
            attempts: job.attemptsMade,
            data: job.data,
            failedReason: job.failedReason,
        };
    }

    /**
     * Get queue statistics
     */
    async getStats(): Promise<any> {
        const [waiting, active, completed, failed, delayed] = await Promise.all([
            this.queue.getWaitingCount(),
            this.queue.getActiveCount(),
            this.queue.getCompletedCount(),
            this.queue.getFailedCount(),
            this.queue.getDelayedCount(),
        ]);

        return {
            waiting,
            active,
            completed,
            failed,
            delayed,
            total: waiting + active + completed + failed + delayed,
        };
    }

    /**
     * Close queue connection
     */
    async close(): Promise<void> {
        console.log('🛑 Closing queue connection...');

        if (this.processingJobs) {
            console.log('⏳ Waiting for active jobs to complete...');
            await this.queue.close(); // Waits for active jobs
        } else {
            await this.queue.close();
        }

        console.log('✅ Queue closed');
    }
}
