/**
 * Authorization Middleware - Permission-based access control
 */

import type { Request, Response, NextFunction } from 'express';
import type { Permission } from '../constants/permissions';

/**
 * Check if user has required permission
 */
export function authorize(...requiredPermissions: Permission[]) {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const user = (req as any).user;

            // Check if user is authenticated
            if (!user) {
                res.status(401).json({ error: 'Authentication required' });
                return;
            }

            // Super admin bypass (owner role)
            if (user.roles?.some((role: any) => role.name === 'owner')) {
                next();
                return;
            }

            // Get user permissions from roles
            const userPermissions = getUserPermissions(user);

            // Check if user has all required permissions
            const hasPermission = requiredPermissions.every(permission =>
                userPermissions.includes(permission)
            );

            if (!hasPermission) {
                res.status(403).json({
                    error: 'Insufficient permissions',
                    required: requiredPermissions,
                });
                return;
            }

            next();
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    };
}

/**
 * Extract permissions from user roles
 */
function getUserPermissions(user: any): string[] {
    if (!user.roles || !Array.isArray(user.roles)) {
        return [];
    }

    const permissions = new Set<string>();

    for (const role of user.roles) {
        if (role.permissions && Array.isArray(role.permissions)) {
            role.permissions.forEach((perm: string) => permissions.add(perm));
        }
    }

    return Array.from(permissions);
}

/**
 * Check if user is admin (for simpler checks)
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
    const user = (req as any).user;

    if (!user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }

    const isAdmin = user.roles?.some((role: any) =>
        role.name === 'owner' || role.name === 'admin'
    );

    if (!isAdmin) {
        res.status(403).json({ error: 'Admin access required' });
        return;
    }

    next();
}
