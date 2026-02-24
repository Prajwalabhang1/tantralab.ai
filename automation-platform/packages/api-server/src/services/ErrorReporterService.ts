/**
 * Error Reporter Service - Centralized error tracking and logging
 * Reports all errors with context for debugging
 */

import Redis from 'ioredis';

export interface ErrorContext {
    workflowId?: string;
    executionId?: string;
    nodeId?: string;
    userId?: string;
    [key: string]: any;
}

export interface ErrorReport {
    id: string;
    message: string;
    stack?: string;
    context: ErrorContext;
    timestamp: string;
}

export class ErrorReporterService {
    private redis: Redis;
    private errorsKey = 'tantrayan:errors';
    private maxErrors = 1000; // Keep last 1000 errors

    constructor() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
        });
    }

    /**
     * Report an error with context
     */
    async reportError(error: Error, context: ErrorContext = {}): Promise<void> {
        const errorReport: ErrorReport = {
            id: `err-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            message: error.message,
            stack: error.stack,
            context,
            timestamp: new Date().toISOString(),
        };

        // Log to console
        console.error('[ErrorReport]', {
            message: error.message,
            ...context,
            timestamp: errorReport.timestamp,
        });

        // Save to Redis (with expiration)
        try {
            await this.redis.zadd(
                this.errorsKey,
                Date.now(),
                JSON.stringify(errorReport)
            );

            // Trim to max size
            const count = await this.redis.zcard(this.errorsKey);
            if (count > this.maxErrors) {
                await this.redis.zremrangebyrank(this.errorsKey, 0, count - this.maxErrors - 1);
            }
        } catch (redisError) {
            console.error('Failed to save error to Redis:', redisError);
        }

        // Optional: Send to external service (Sentry, etc.)
        if (process.env.SENTRY_DSN) {
            // await Sentry.captureException(error, { extra: context });
        }
    }

    /**
     * Get recent errors
     */
    async getRecentErrors(limit: number = 50): Promise<ErrorReport[]> {
        try {
            const errorStrings = await this.redis.zrevrange(this.errorsKey, 0, limit - 1);
            return errorStrings.map(str => JSON.parse(str));
        } catch (error) {
            console.error('Failed to get recent errors:', error);
            return [];
        }
    }

    /**
     * Get errors for specific workflow
     */
    async getWorkflowErrors(workflowId: string, limit: number = 20): Promise<ErrorReport[]> {
        const allErrors = await this.getRecentErrors(200);
        return allErrors
            .filter(err => err.context.workflowId === workflowId)
            .slice(0, limit);
    }

    /**
     * Get errors for specific execution
     */
    async getExecutionErrors(executionId: string): Promise<ErrorReport[]> {
        const allErrors = await this.getRecentErrors(200);
        return allErrors.filter(err => err.context.executionId === executionId);
    }

    /**
     * Clear all errors
     */
    async clear(): Promise<void> {
        await this.redis.del(this.errorsKey);
    }

    /**
     * Close Redis connection
     */
    async close(): Promise<void> {
        await this.redis.quit();
    }
}
