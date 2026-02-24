/**
 * Permission Constants - Centralized permission definitions
 */

export const PERMISSIONS = {
    // Workflow permissions
    WORKFLOW_READ: 'workflow:read',
    WORKFLOW_CREATE: 'workflow:create',
    WORKFLOW_UPDATE: 'workflow:update',
    WORKFLOW_DELETE: 'workflow:delete',
    WORKFLOW_EXECUTE: 'workflow:execute',

    // User permissions
    USER_READ: 'user:read',
    USER_CREATE: 'user:create',
    USER_UPDATE: 'user:update',
    USER_DELETE: 'user:delete',

    // Execution permissions
    EXECUTION_READ: 'execution:read',
    EXECUTION_DELETE: 'execution:delete',

    // Settings permissions
    SETTINGS_READ: 'settings:read',
    SETTINGS_UPDATE: 'settings:update',

    // Audit permissions
    AUDIT_READ: 'audit:read',
    AUDIT_EXPORT: 'audit:export',
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

/**
 * Default role configurations
 */
export const DEFAULT_ROLES = {
    OWNER: {
        name: 'owner',
        description: 'Full system access',
        permissions: Object.values(PERMISSIONS),
    },

    ADMIN: {
        name: 'admin',
        description: 'Administrative access',
        permissions: [
            PERMISSIONS.WORKFLOW_READ,
            PERMISSIONS.WORKFLOW_CREATE,
            PERMISSIONS.WORKFLOW_UPDATE,
            PERMISSIONS.WORKFLOW_DELETE,
            PERMISSIONS.WORKFLOW_EXECUTE,
            PERMISSIONS.USER_READ,
            PERMISSIONS.USER_CREATE,
            PERMISSIONS.USER_UPDATE,
            PERMISSIONS.EXECUTION_READ,
            PERMISSIONS.EXECUTION_DELETE,
            PERMISSIONS.SETTINGS_READ,
            PERMISSIONS.AUDIT_READ,
        ],
    },

    MEMBER: {
        name: 'member',
        description: 'Standard user access',
        permissions: [
            PERMISSIONS.WORKFLOW_READ,
            PERMISSIONS.WORKFLOW_CREATE,
            PERMISSIONS.WORKFLOW_UPDATE,
            PERMISSIONS.WORKFLOW_EXECUTE,
            PERMISSIONS.USER_READ,
            PERMISSIONS.EXECUTION_READ,
        ],
    },

    VIEWER: {
        name: 'viewer',
        description: 'Read-only access',
        permissions: [
            PERMISSIONS.WORKFLOW_READ,
            PERMISSIONS.USER_READ,
            PERMISSIONS.EXECUTION_READ,
        ],
    },
};
