/**
 * Active Workflow Manager Service
 * Manages workflow activation with retry logic and batch processing
 */

import type { WorkflowService } from './WorkflowService';
import type { ActivationErrorsService } from './ActivationErrorsService';

interface QueuedActivation {
    workflowId: string;
    timeout: number;
    lastError: Error;
    attempts: number;
}

export class ActiveWorkflowManagerService {
    private queuedActivations: Map<string, QueuedActivation> = new Map();
    private initialTimeout: number;
    private maxTimeout: number;
    private batchSize: number;

    constructor(
        private workflowService: WorkflowService,
        private activationErrors: ActivationErrorsService
    ) {
        this.initialTimeout = parseInt(process.env.WORKFLOW_RETRY_INITIAL_TIMEOUT || '5000'); // 5s
        this.maxTimeout = parseInt(process.env.WORKFLOW_RETRY_MAX_TIMEOUT || '300000'); // 5min
        this.batchSize = parseInt(process.env.WORKFLOW_ACTIVATION_BATCH_SIZE || '10');
    }

    /**
     * Activate a workflow with retry logic
     */
    async activateWorkflow(workflowId: string): Promise<void> {
        try {
            // Perform activation logic here
            // For now, just update the workflow to active
            await this.workflowService.update(workflowId, { active: true });

            // Clear any queued retry
            this.queuedActivations.delete(workflowId);

            // Clear activation error
            await this.activationErrors.clear(workflowId);

            console.log(`✅ Activated workflow ${workflowId}`);

        } catch (error: any) {
            console.error(`❌ Failed to activate workflow ${workflowId}:`, error.message);

            // Register error
            await this.activationErrors.register(workflowId, error.message);

            // Queue for retry
            this.queueRetry(workflowId, error);
        }
    }

    /**
     * Deactivate a workflow
     */
    async deactivateWorkflow(workflowId: string): Promise<void> {
        try {
            await this.workflowService.update(workflowId, { active: false });

            // Cancel any pending retries
            this.queuedActivations.delete(workflowId);

            console.log(`✅ Deactivated workflow ${workflowId}`);

        } catch (error: any) {
            console.error(`❌ Failed to deactivate workflow ${workflowId}:`, error.message);
            throw error;
        }
    }

    /**
     * Queue workflow for retry with exponential backoff
     */
    private queueRetry(workflowId: string, error: Error): void {
        const existing = this.queuedActivations.get(workflowId);

        let timeout: number;
        let attempts: number;

        if (existing) {
            // Exponential backoff: double the timeout
            timeout = Math.min(existing.timeout * 2, this.maxTimeout);
            attempts = existing.attempts + 1;
        } else {
            timeout = this.initialTimeout;
            attempts = 1;
        }

        const queuedActivation: QueuedActivation = {
            workflowId,
            timeout,
            lastError: error,
            attempts,
        };

        this.queuedActivations.set(workflowId, queuedActivation);

        console.log(`⏰ Queued workflow ${workflowId} for retry in ${timeout}ms (attempt ${attempts})`);

        // Schedule retry
        setTimeout(() => {
            console.log(`🔄 Retrying activation for workflow ${workflowId}...`);
            this.activateWorkflow(workflowId);
        }, timeout);
    }

    /**
     * Activate all active workflows on startup with batch processing
     */
    async activateAllWorkflows(): Promise<void> {
        console.log('🚀 Activating all active workflows...');

        try {
            // Get all active workflows
            const activeWorkflows = await this.workflowService.getActive();

            if (activeWorkflows.length === 0) {
                console.log('ℹ️ No active workflows to activate');
                return;
            }

            console.log(`📋 Found ${activeWorkflows.length} active workflows`);

            // Process in batches
            const batches: any[][] = [];
            for (let i = 0; i < activeWorkflows.length; i += this.batchSize) {
                batches.push(activeWorkflows.slice(i, i + this.batchSize));
            }

            console.log(`📦 Processing ${batches.length} batches of ${this.batchSize} workflows`);

            for (let i = 0; i < batches.length; i++) {
                const batch = batches[i];
                console.log(`📦 Batch ${i + 1}/${batches.length}: Activating ${batch.length} workflows...`);

                // Process batch in parallel
                await Promise.allSettled(
                    batch.map(workflow => this.activateWorkflow(workflow.id))
                );

                // Small delay between batches to avoid overwhelming the system
                if (i < batches.length - 1) {
                    await this.sleep(100); // 100ms between batches
                }
            }

            console.log('✅ Workflow activation complete');

        } catch (error) {
            console.error('❌ Error during workflow activation:', error);
            throw error;
        }
    }

    /**
     * Get queued activations (for debugging)
     */
    getQueuedActivations(): QueuedActivation[] {
        return Array.from(this.queuedActivations.values());
    }

    /**
     * Clear all queued activations
     */
    clearQueue(): void {
        this.queuedActivations.clear();
    }

    /**
     * Helper: sleep for ms
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
