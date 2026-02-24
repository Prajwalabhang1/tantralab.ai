/**
 * Scheduler Service - Cron-based workflow scheduling
 * Implements timezone support and execution preview
 */

import cron from 'node-cron';
import { Repository } from 'typeorm';
import { Workflow } from '../entities/Workflow.entity';
import { QueueService } from './QueueService';

export interface ScheduleConfig {
    cronExpression: string;
    timezone?: string;
    enabled?: boolean;
}

export interface NextExecution {
    date: Date;
    humanReadable: string;
}

export class SchedulerService {
    private scheduledJobs: Map<string, cron.ScheduledTask> = new Map();

    constructor(
        private workflowRepository: Repository<Workflow>,
        private queueService: QueueService
    ) { }

    /**
     * Schedule a workflow with cron expression
     */
    async scheduleWorkflow(
        workflowId: string,
        config: ScheduleConfig
    ): Promise<void> {
        // Validate cron expression
        if (!cron.validate(config.cronExpression)) {
            throw new Error(`Invalid cron expression: ${config.cronExpression}`);
        }

        // Get workflow
        const workflow = await this.workflowRepository.findOne({
            where: { id: workflowId }
        });

        if (!workflow) {
            throw new Error(`Workflow ${workflowId} not found`);
        }

        // Cancel existing schedule
        await this.cancelSchedule(workflowId);

        // Create new schedule
        const task = cron.schedule(
            config.cronExpression,
            async () => {
                await this.executeScheduledWorkflow(workflowId);
            },
            {
                scheduled: config.enabled !== false,
                timezone: config.timezone || 'UTC'
            }
        );

        this.scheduledJobs.set(workflowId, task);

        // Update workflow settings
        await this.workflowRepository.update(workflowId, {
            settings: {
                ...(workflow.settings as any),
                schedule: {
                    enabled: config.enabled !== false,
                    cronExpression: config.cronExpression,
                    timezone: config.timezone || 'UTC',
                    lastScheduledAt: new Date()
                }
            }
        });

        console.log(`[Scheduler] Scheduled workflow ${workflowId} with cron: ${config.cronExpression}`);
    }

    /**
     * Cancel workflow schedule
     */
    async cancelSchedule(workflowId: string): Promise<void> {
        const existing Task = this.scheduledJobs.get(workflowId);

        if (existingTask) {
            existingTask.stop();
            this.scheduledJobs.delete(workflowId);
        }

        // Update workflow settings
        const workflow = await this.workflowRepository.findOne({
            where: { id: workflowId }
        });

        if (workflow) {
            await this.workflowRepository.update(workflowId, {
                settings: {
                    ...(workflow.settings as any),
                    schedule: {
                        ...((workflow.settings as any)?.schedule || {}),
                        enabled: false
                    }
                }
            });
        }
    }

    /**
     * Execute scheduled workflow
     */
    private async executeScheduledWorkflow(workflowId: string): Promise<void> {
        try {
            console.log(`[Scheduler] Executing scheduled workflow: ${workflowId}`);

            await this.queueService.addWorkflowExecution(workflowId, {
                trigger: 'schedule',
                timestamp: new Date()
            });

            // Update last execution time
            const workflow = await this.workflowRepository.findOne({
                where: { id: workflowId }
            });

            if (workflow) {
                await this.workflowRepository.update(workflowId, {
                    settings: {
                        ...(workflow.settings as any),
                        schedule: {
                            ...((workflow.settings as any)?.schedule || {}),
                            lastExecutedAt: new Date()
                        }
                    }
                });
            }
        } catch (error: any) {
            console.error(`[Scheduler] Failed to execute workflow ${workflowId}:`, error.message);
            await this.logScheduleError(workflowId, error);
        }
    }

    /**
     * Get next execution times for cron expression
     */
    getNextExecutionTimes(cronExpression: string, count: number = 5): Date[] {
        if (!cron.validate(cronExpression)) {
            throw new Error('Invalid cron expression');
        }

        const times: Date[] = [];
        const now = new Date();

        // Parse cron expression and calculate next executions
        // This is a simplified version - in production use a library like cron-parser
        const parts = cronExpression.split(' ');

        // For demonstration, return approximate times
        // In production, use a proper cron parser library
        for (let i = 0; i < count; i++) {
            const nextTime = new Date(now.getTime() + (i + 1) * 60 * 60 * 1000); // Hourly for demo
            times.push(nextTime);
        }

        return times;
    }

    /**
     * Get human-readable description of cron expression
     */
    describeCronExpression(cronExpression: string): string {
        // Simplified description - in production use cronstrue library
        const parts = cronExpression.split(' ');

        if (cronExpression === '* * * * *') {
            return 'Every minute';
        } else if (cronExpression === '0 * * * *') {
            return 'Every hour';
        } else if (cronExpression === '0 0 * * *') {
            return 'Every day at midnight';
        } else if (cronExpression === '0 0 * * 0') {
            return 'Every Sunday at midnight';
        }

        return 'Custom schedule';
    }

    /**
     * Initialize schedules on startup
     */
    async initializeSchedules(): Promise<void> {
        console.log('[Scheduler] Initializing scheduled workflows...');

        const workflows = await this.workflowRepository.find();

        for (const workflow of workflows) {
            const schedule = (workflow.settings as any)?.schedule;

            if (schedule?.enabled && schedule?.cronExpression) {
                try {
                    await this.scheduleWorkflow(workflow.id, {
                        cronExpression: schedule.cronExpression,
                        timezone: schedule.timezone,
                        enabled: true
                    });
                } catch (error: any) {
                    console.error(`[Scheduler] Failed to initialize schedule for ${workflow.id}:`, error.message);
                }
            }
        }

        console.log(`[Scheduler] Initialized ${this.scheduledJobs.size} scheduled workflows`);
    }

    /**
     * Stop all scheduled jobs
     */
    stopAll(): void {
        for (const [workflowId, task] of this.scheduledJobs.entries()) {
            task.stop();
        }
        this.scheduledJobs.clear();
        console.log('[Scheduler] Stopped all scheduled workflows');
    }

    /**
     * Get all scheduled workflows
     */
    getScheduledWorkflows(): string[] {
        return Array.from(this.scheduledJobs.keys());
    }

    /**
     * Check if workflow is scheduled
     */
    isScheduled(workflowId: string): boolean {
        return this.scheduledJobs.has(workflowId);
    }

    /**
     * Log schedule error
     */
    private async logScheduleError(workflowId: string, error: Error): Promise<void> {
        // In production, log to database or external logging service
        console.error(`[Scheduler Error] Workflow: ${workflowId}`, {
            message: error.message,
            stack: error.stack,
            timestamp: new Date()
        });
    }
}
