/**
 * Audit Controller - Admin endpoints for audit log management
 */

import type { Request, Response } from 'express';
import { AuditService } from '../services/AuditService';

export class AuditController {
    private auditService: AuditService;

    constructor(auditService: AuditService) {
        this.auditService = auditService;
    }

    /**
     * GET /api/audit - Get audit logs with filtering
     */
    async getAll(req: Request, res: Response): Promise<void> {
        try {
            const {
                userId,
                action,
                resource,
                resourceId,
                startDate,
                endDate,
                limit,
                offset,
            } = req.query;

            const result = await this.auditService.getLogs({
                userId: userId as string,
                action: action as string,
                resource: resource as string,
                resourceId: resourceId as string,
                startDate: startDate ? new Date(startDate as string) : undefined,
                endDate: endDate ? new Date(endDate as string) : undefined,
                limit: limit ? parseInt(limit as string) : 50,
                offset: offset ? parseInt(offset as string) : 0,
            });

            res.json(result);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/audit/user/:userId - Get audit trail for specific user
     */
    async getUserAuditTrail(req: Request, res: Response): Promise<void> {
        try {
            const { userId } = req.params;
            const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;

            const logs = await this.auditService.getUserAuditTrail(userId, limit);

            res.json({ logs, total: logs.length });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/audit/resource/:resource/:resourceId - Get audit trail for resource
     */
    async getResourceAuditTrail(req: Request, res: Response): Promise<void> {
        try {
            const { resource, resourceId } = req.params;

            const logs = await this.auditService.getResourceAuditTrail(resource, resourceId);

            res.json({ logs, total: logs.length });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/audit/export - Export audit logs
     */
    async exportLogs(req: Request, res: Response): Promise<void> {
        try {
            const { startDate, endDate, format } = req.query;

            const data = await this.auditService.exportLogs({
                startDate: startDate ? new Date(startDate as string) : undefined,
                endDate: endDate ? new Date(endDate as string) : undefined,
                format: (format as 'json' | 'csv') || 'json',
            });

            if (format === 'csv') {
                res.setHeader('Content-Type', 'text/csv');
                res.setHeader('Content-Disposition', 'attachment; filename=audit-logs.csv');
                res.send(data);
            } else {
                res.json(data);
            }
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
}
