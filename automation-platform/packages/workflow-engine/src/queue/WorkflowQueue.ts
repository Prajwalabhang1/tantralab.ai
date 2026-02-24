/**
 * Workflow Execution Queue
 * Bull-based queue for managing workflow execution jobs
 */

import Bull, { Queue, Job, JobOptions } from 'bull';
import { Redis } from 'ioredis';

export interface WorkflowExecutionJob {
    workflowId: string;
    executionId: string;
    mode: 'manual' | 'trigger' | 'webhook' | 'schedule';
    inputData?: any[];
    userId?: string;
}

export class WorkflowQueue {
    private queue: Queue<WorkflowExecutionJob>;
    private redis: Redis;

    constructor() {
        const redisConfig = {
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            maxRetriesPerRequest: null,
            enableReadyCheck: false,
        };

        this.redis = new Redis(redisConfig);

        this.queue = new Bull<WorkflowExecutionJob>('workflow-execution', {
            redis: redisConfig,
            defaultJobOptions: {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 2000,
                },
                removeOnComplete: {
                    count: 100, // Keep last 100 completed jobs
                    age: 24 * 3600, // Keep for 24 hours
                },
                removeOnFail: {
                    count: 500, // Keep last 500 failed jobs for debugging
                },
            },
        });

        this.setupEventHandlers();
    }

    /**
     * Add a workflow execution job to the queue
     */
    async addJob(
        jobData: WorkflowExecutionJob,
        options?: JobOptions
    ): Promise<Job<WorkflowExecutionJob>> {
        return this.queue.add('execute-workflow', jobData, {
            jobId: jobData.executionId, // Use execution ID as job ID for idempotency
            ...options,
        });
    }

    /**
     * Process workflow execution jobs
     */
    process(
        concurrency: number,
        processor: (job: Job<WorkflowExecutionJob>) => Promise<any>
    ): void {
        this.queue.process('execute-workflow', concurrency, processor);
    }

    /**
     * Get job by ID
     */
    async getJob(jobId: string): Promise<Job<WorkflowExecutionJob> | null> {
        return this.queue.getJob(jobId);
    }

    /**
     * Get job counts by status
     */
    async getJobCounts(): Promise<{
        waiting: number;
        active: number;
        completed: number;
        failed: number;
        delayed: number;
    }> {
        return this.queue.getJobCounts();
    }

    /**
     * Pause the queue
     */
    async pause(): Promise<void> {
        await this.queue.pause();
    }

    /**
     * Resume the queue
     */
    async resume(): Promise<void> {
        await this.queue.resume();
    }

    /**
     * Clean old jobs
     */
    async clean(grace: number, status: 'completed' | 'failed'): Promise<Job[]> {
        return this.queue.clean(grace, status);
    }

    /**
     * Get queue
     */
    getQueue(): Queue<WorkflowExecutionJob> {
        return this.queue;
    }

    /**
     * Setup event handlers for monitoring
     */
    private setupEventHandlers(): void {
        this.queue.on('error', (error) => {
            console.error('Queue error:', error);
        });

        this.queue.on('waiting', (jobId) => {
            console.log(`Job ${jobId} is waiting`);
        });

        this.queue.on('active', (job) => {
            console.log(`Job ${job.id} started processing`);
        });

        this.queue.on('completed', (job, result) => {
            console.log(`Job ${job.id} completed with result:`, result);
        });

        this.queue.on('failed', (job, error) => {
            console.error(`Job ${job.id} failed:`, error.message);
        });

        this.queue.on('stalled', (job) => {
            console.warn(`Job ${job.id} has stalled`);
        });
    }

    /**
     * Graceful shutdown
     */
    async close(): Promise<void> {
        await this.queue.close();
        await this.redis.quit();
    }
}
