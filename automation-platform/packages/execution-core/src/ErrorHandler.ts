/**
 * Error Handler - Handles node execution errors with retry logic
 * 100% original implementation
 */

import { NodeExecutionResult } from '@automation/workflow-engine';

/**
 * Retry strategy configuration
 */
export interface RetryStrategy {
    maxAttempts: number;
    delayMs: number;
    backoffMultiplier?: number;
    retryOnErrorTypes?: string[];
}

/**
 * Error context for logging and debugging
 */
export interface ErrorContext {
    nodeId: string;
    nodeName?: string;
    executionId: string;
    attempt: number;
    error: Error;
    timestamp: Date;
}

/**
 * Error Handler with retry capabilities
 */
export class ErrorHandler {
    private defaultRetryStrategy: RetryStrategy = {
        maxAttempts: 3,
        delayMs: 1000,
        backoffMultiplier: 2,
    };

    /**
     * Executes a function with retry logic
     */
    async executeWithRetry<T>(
        executeFn: () => Promise<T>,
        context: Omit<ErrorContext, 'attempt' | 'error' | 'timestamp'>,
        retryStrategy?: RetryStrategy
    ): Promise<T> {
        const strategy = retryStrategy || this.defaultRetryStrategy;
        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= strategy.maxAttempts; attempt++) {
            try {
                return await executeFn();
            } catch (error) {
                lastError = error instanceof Error ? error : new Error(String(error));

                const errorContext: ErrorContext = {
                    ...context,
                    attempt,
                    error: lastError,
                    timestamp: new Date(),
                };

                // Check if we should retry this error type
                if (
                    strategy.retryOnErrorTypes &&
                    !this.shouldRetryError(lastError, strategy.retryOnErrorTypes)
                ) {
                    throw this.wrapError(lastError, errorContext);
                }

                // If this was the last attempt, throw the error
                if (attempt === strategy.maxAttempts) {
                    throw this.wrapError(lastError, errorContext);
                }

                // Calculate delay with backoff
                const delay = this.calculateDelay(
                    strategy.delayMs,
                    attempt,
                    strategy.backoffMultiplier || 1
                );

                // Log retry attempt
                console.warn(
                    `Node ${context.nodeId} failed (attempt ${attempt}/${strategy.maxAttempts}). ` +
                    `Retrying in ${delay}ms... Error: ${lastError.message}`
                );

                // Wait before retry
                await this.sleep(delay);
            }
        }

        // This should never be reached, but TypeScript needs it
        throw lastError || new Error('Unknown error during execution');
    }

    /**
     * Wraps an error with additional context
     */
    private wrapError(error: Error, context: ErrorContext): Error {
        const wrappedError = new Error(
            `Node execution failed after ${context.attempt} attempt(s): ${error.message}`
        );
        wrappedError.name = 'NodeExecutionError';
        wrappedError.stack = error.stack;

        // Attach context (in a real implementation, this would use a custom error class)
        (wrappedError as any).context = context;

        return wrappedError;
    }

    /**
     * Checks if an error should be retried based on type
     */
    private shouldRetryError(error: Error, retryTypes: string[]): boolean {
        return retryTypes.some((type) => error.message.includes(type));
    }

    /**
     * Calculates retry delay with exponential backoff
     */
    private calculateDelay(
        baseDelay: number,
        attempt: number,
        backoffMultiplier: number
    ): number {
        return Math.floor(baseDelay * Math.pow(backoffMultiplier, attempt - 1));
    }

    /**
     * Sleep utility
     */
    private sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    /**
     * Handles a node execution result and formats errors
     */
    handleExecutionResult(
        result: NodeExecutionResult,
        nodeId: string
    ): NodeExecutionResult {
        if (!result.success && result.error) {
            // Enhance error message with node context
            return {
                ...result,
                error: `Node '${nodeId}' error: ${result.error}`,
            };
        }

        return result;
    }

    /**
     * Creates a safe error message (sanitizes sensitive data)
     */
    createSafeErrorMessage(error: Error): string {
        let message = error.message;

        // Remove potential sensitive data patterns
        message = message.replace(/password[=:]\s*\S+/gi, 'password=***');
        message = message.replace(/token[=:]\s*\S+/gi, 'token=***');
        message = message.replace(/api[_-]?key[=:]\s*\S+/gi, 'api_key=***');

        return message;
    }

    /**
     * Determines if an error is recoverable
     */
    isRecoverableError(error: Error): boolean {
        const recoverablePatterns = [
            /timeout/i,
            /network/i,
            /ECONNREFUSED/i,
            /ETIMEDOUT/i,
            /rate limit/i,
            /429/i, // HTTP 429 Too Many Requests
            /503/i, // HTTP 503 Service Unavailable
        ];

        return recoverablePatterns.some((pattern) => pattern.test(error.message));
    }

    /**
     * Sets the default retry strategy
     */
    setDefaultRetryStrategy(strategy: RetryStrategy): void {
        this.defaultRetryStrategy = strategy;
    }

    /**
     * Gets the default retry strategy
     */
    getDefaultRetryStrategy(): RetryStrategy {
        return { ...this.defaultRetryStrategy };
    }
}
