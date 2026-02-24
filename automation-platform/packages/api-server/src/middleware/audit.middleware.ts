/**
 * Audit Middleware - Automatically log all API requests
 * Provides comprehensive audit trail for compliance
 */

import type { Request, Response, NextFunction } from 'express';
import { AuditService } from '../services/AuditService';

const auditService = new AuditService();

// Actions to skip (too noisy)
const SKIP_ACTIONS = [
    'GET /api/health',
    'GET /api/metrics',
];

/**
 * Audit middleware - logs all API requests
 */
export function auditMiddleware(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();

    // Capture response
    const originalSend = res.send;
    res.send = function (data: any): Response {
        res.send = originalSend;

        // Log after response
        setImmediate(() => {
            logRequest(req, res, Date.now() - start);
        });

        return res.send(data);
    };

    next();
}

/**
 * Log the request to audit trail
 */
async function logRequest(req: Request, res: Response, duration: number): Promise<void> {
    const path = req.path;
    const method = req.method;
    const actionKey = `${method} ${path}`;

    // Skip noisy endpoints
    if (SKIP_ACTIONS.some(skip => actionKey.startsWith(skip))) {
        return;
    }

    // Determine action from route
    const action = determineAction(method, path);
    const resource = determineResource(path);

    await auditService.log({
        userId: (req as any).user?.id,
        action,
        resource,
        resourceId: req.params.id,
        metadata: {
            method,
            path,
            statusCode: res.statusCode,
            duration,
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        status: res.statusCode < 400 ? 'success' : 'failure',
    });
}

/**
 * Determine action from HTTP method and path
 */
function determineAction(method: string, path: string): string {
    if (path.includes('/login')) return 'user.login';
    if (path.includes('/logout')) return 'user.logout';
    if (path.includes('/register')) return 'user.register';

    const resource = determineResource(path);

    switch (method) {
        case 'GET':
            return `${resource}.view`;
        case 'POST':
            if (path.includes('/execute')) return `${resource}.execute`;
            return `${resource}.create`;
        case 'PUT':
        case 'PATCH':
            return `${resource}.update`;
        case 'DELETE':
            return `${resource}.delete`;
        default:
            return `${resource}.${method.toLowerCase()}`;
    }
}

/**
 * Determine resource from path
 */
function determineResource(path: string): string {
    if (path.includes('/workflows')) return 'workflow';
    if (path.includes('/executions')) return 'execution';
    if (path.includes('/users')) return 'user';
    if (path.includes('/credentials')) return 'credential';
    if (path.includes('/audit')) return 'audit';
    if (path.includes('/settings')) return 'settings';

    return 'system';
}
