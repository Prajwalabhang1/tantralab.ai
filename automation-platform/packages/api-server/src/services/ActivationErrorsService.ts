/**
 * Activation Errors Service - Tracks workflow activation failures
 * Helps debug why workflows fail to activate
 */

import Redis from 'ioredis';

export interface ActivationError {
    workflowId: string;
    error: string;
    timestamp: number;
    attempts: number;
}

export class ActivationErrorsService {
    private redis: Redis;
    private errorsKey = 'tantrayan:activation:errors';

    constructor() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
        });
    }

    /**
     * Register an activation error
     */
    async register(workflowId: string, error: string): Promise<void> {
        const existing = await this.get(workflowId);
        const attempts = existing ? existing.attempts + 1 : 1;

        const activationError: ActivationError = {
            workflowId,
            error,
            timestamp: Date.now(),
            attempts,
        };

        await this.redis.hset(
            this.errorsKey,
            workflowId,
            JSON.stringify(activationError)
        );

        console.warn(`⚠️ Activation error for workflow ${workflowId} (attempt ${attempts}): ${error}`);
    }

    /**
     * Get activation error for specific workflow
     */
    async get(workflowId: string): Promise<ActivationError | null> {
        const data = await this.redis.hget(this.errorsKey, workflowId);

        if (!data) {
            return null;
        }

        try {
            return JSON.parse(data);
        } catch (error) {
            console.error('Failed to parse activation error:', error);
            return null;
        }
    }

    /**
     * Get all activation errors
     */
    async getAll(): Promise<ActivationError[]> {
        const data = await this.redis.hgetall(this.errorsKey);
        const errors: ActivationError[] = [];

        for (const [workflowId, errorStr] of Object.entries(data)) {
            try {
                errors.push(JSON.parse(errorStr));
            } catch (error) {
                console.error('Failed to parse activation error:', error);
            }
        }

        return errors.sort((a, b) => b.timestamp - a.timestamp);
    }

    /**
     * Clear activation error for workflow (after successful activation)
     */
    async clear(workflowId: string): Promise<void> {
        await this.redis.hdel(this.errorsKey, workflowId);
        console.log(`✅ Cleared activation error for workflow ${workflowId}`);
    }

    /**
     * Clear all activation errors
     */
    async clearAll(): Promise<void> {
        await this.redis.del(this.errorsKey);
    }

    /**
     * Get workflows with activation errors
     */
    async getFailedWorkflowIds(): Promise<string[]> {
        const errors = await this.getAll();
        return errors.map(err => err.workflowId);
    }

    /**
     * Close Redis connection
     */
    async close(): Promise<void> {
        await this.redis.quit();
    }
}
