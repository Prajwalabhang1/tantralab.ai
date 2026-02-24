/**
 * Rate Limit Middleware - Protects API from abuse
 * Uses Redis for distributed rate limiting across multiple instances
 */

import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import Redis from 'ioredis';
import { Request, Response } from 'express';

// Create Redis client for rate limiting
const redisClient = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    // enableOfflineQueue: true, // Default is true, allow buffering commands during connection
});

/**
 * Global rate limiter - applies to all requests
 */
export const globalRateLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes default
    max: parseInt(process.env.RATE_LIMIT_GLOBAL_MAX || '100'), // 100 requests per window
    standardHeaders: true, // Return rate limit info in headers
    legacyHeaders: false, // Disable X-RateLimit-* headers

    store: new RedisStore({
        // @ts-expect-error - RedisStore types
        sendCommand: (...args: string[]) => redisClient.call(...args),
        prefix: 'rl:global:',
    }),

    // Custom message
    message: {
        error: 'Too many requests, please try again later.',
        retryAfter: 'Retry after the specified time.',
    },

    // Skip on internal errors
    skipFailedRequests: process.env.RATE_LIMIT_SKIP_FAILED_REQUESTS === 'true',
    skipSuccessfulRequests: false,
});

/**
 * Strict rate limiter for sensitive endpoints
 */
export const strictRateLimiter = rateLimit({
    windowMs: 60000, // 1 minute
    max: 5, // 5 requests per minute
    standardHeaders: true,
    legacyHeaders: false,

    store: new RedisStore({
        // @ts-expect-error - RedisStore types
        sendCommand: (...args: string[]) => redisClient.call(...args),
        prefix: 'rl:strict:',
    }),

    message: {
        error: 'Too many requests to this endpoint. Please slow down.',
    },
});

/**
 * Per-user rate limiter (requires authentication)
 */
export const userRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    max: parseInt(process.env.RATE_LIMIT_USER_DAILY_MAX || '1000'), // 1000 requests per day per user
    standardHeaders: true,
    legacyHeaders: false,

    validate: { trustProxy: false, xForwardedForHeader: false },
    // Key by user ID
    keyGenerator: ((req: Request) => {
        return (req as any).user?.id || req.ip || 'anonymous';
    }) as any,

    store: new RedisStore({
        // @ts-expect-error - RedisStore types
        sendCommand: (...args: string[]) => redisClient.call(...args),
        prefix: 'rl:user:',
    }),

    message: {
        error: 'Daily request limit exceeded. Please try again tomorrow.',
    },
});

/**
 * Execution rate limiter - prevent workflow execution spam
 */
export const executionRateLimiter = rateLimit({
    windowMs: 60000, // 1 minute
    max: parseInt(process.env.RATE_LIMIT_EXECUTION_MAX || '10'), // 10 executions per minute
    standardHeaders: true,
    legacyHeaders: false,

    validate: { trustProxy: false, xForwardedForHeader: false },
    keyGenerator: ((req: Request) => {
        const userId = (req as any).user?.id || req.ip;
        const workflowId = req.params.id;
        return `${userId}:${workflowId}`;
    }) as any,

    store: new RedisStore({
        // @ts-expect-error - RedisStore types
        sendCommand: (...args: string[]) => redisClient.call(...args),
        prefix: 'rl:exec:',
    }),

    message: {
        error: 'Too many workflow executions. Please wait before triggering again.',
    },
});

/**
 * Create custom rate limiter with options
 */
export function createRateLimiter(options: {
    windowMs: number;
    max: number;
    prefix?: string;
    keyGenerator?: (req: Request) => string;
}): any {
    return rateLimit({
        windowMs: options.windowMs,
        max: options.max,
        standardHeaders: true,
        legacyHeaders: false,

        // Disable validation or use robust key generator
        validate: { trustProxy: false, xForwardedForHeader: false },
        keyGenerator: options.keyGenerator ? (options.keyGenerator as any) : ((req: Request) => req.ip || 'unknown'),

        store: new RedisStore({
            // @ts-expect-error - RedisStore types
            sendCommand: (...args: string[]) => redisClient.call(...args),
            prefix: options.prefix || 'rl:custom:',
        }),

        message: {
            error: 'Rate limit exceeded. Please try again later.',
        },
    });
}

/**
 * Error handler for rate limit errors
 */
export function rateLimitErrorHandler(err: any, req: Request, res: Response, next: any) {
    if (err.status === 429) {
        console.warn(`[RateLimit] ${req.ip} exceeded rate limit on ${req.path}`);
    }
    next(err);
}
