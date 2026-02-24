/**
 * Audit Service - Centralized audit logging
 * Provides comprehensive audit trail for all user actions
 */

import { Repository } from 'typeorm';
import { AuditLog } from '../entities/AuditLog.entity';
import { AppDataSource } from '../config/database';

export interface AuditLogEntry {
    userId?: string;
    action: string;
    resource: string;
    resourceId?: string;
    metadata?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    status?: 'success' | 'failure';
}

export class AuditService {
    private repository: Repository<AuditLog>;

    constructor() {
        this.repository = AppDataSource.getRepository(AuditLog);
    }

    /**
     * Log an audit entry
     */
    async log(entry: AuditLogEntry): Promise<void> {
        try {
            const auditLog = this.repository.create({
                ...entry,
                status: entry.status || 'success',
                timestamp: new Date(),
            });

            // Async save - don't block the main request
            this.repository.save(auditLog).catch(error => {
                console.error('Failed to save audit log:', error);
            });

        } catch (error) {
            console.error('Failed to create audit log:', error);
        }
    }

    /**
     * Get audit logs with filtering
     */
    async getLogs(options: {
        userId?: string;
        action?: string;
        resource?: string;
        resourceId?: string;
        startDate?: Date;
        endDate?: Date;
        limit?: number;
        offset?: number;
    }): Promise<{ logs: AuditLog[]; total: number }> {
        const query = this.repository.createQueryBuilder('audit');

        if (options.userId) {
            query.andWhere('audit.userId = :userId', { userId: options.userId });
        }

        if (options.action) {
            query.andWhere('audit.action = :action', { action: options.action });
        }

        if (options.resource) {
            query.andWhere('audit.resource = :resource', { resource: options.resource });
        }

        if (options.resourceId) {
            query.andWhere('audit.resourceId = :resourceId', { resourceId: options.resourceId });
        }

        if (options.startDate) {
            query.andWhere('audit.timestamp >= :startDate', { startDate: options.startDate });
        }

        if (options.endDate) {
            query.andWhere('audit.timestamp <= :endDate', { endDate: options.endDate });
        }

        query.orderBy('audit.timestamp', 'DESC');

        const total = await query.getCount();

        query.limit(options.limit || 50);
        query.offset(options.offset || 0);

        const logs = await query.getMany();

        return { logs, total };
    }

    /**
     * Get audit logs for specific user
     */
    async getUserAuditTrail(userId: string, limit: number = 100): Promise<AuditLog[]> {
        return await this.repository.find({
            where: { userId },
            order: { timestamp: 'DESC' },
            take: limit,
        });
    }

    /**
     * Get logs for specific resource
     */
    async getResourceAuditTrail(resource: string, resourceId: string): Promise<AuditLog[]> {
        return await this.repository.find({
            where: { resource, resourceId },
            order: { timestamp: 'DESC' },
        });
    }

    /**
     * Export audit logs (for compliance)
     */
    async exportLogs(options: {
        startDate?: Date;
        endDate?: Date;
        format?: 'json' | 'csv';
    }): Promise<any> {
        const { logs } = await this.getLogs({
            startDate: options.startDate,
            endDate: options.endDate,
            limit: 10000, // Max export
        });

        if (options.format === 'csv') {
            return this.convertToCSV(logs);
        }

        return logs;
    }

    /**
     * Convert logs to CSV format
     */
    private convertToCSV(logs: AuditLog[]): string {
        const headers = ['Timestamp', 'User ID', 'Action', 'Resource', 'Resource ID', 'Status', 'IP Address'];
        const rows = logs.map(log => [
            log.timestamp.toISOString(),
            log.userId || '',
            log.action,
            log.resource,
            log.resourceId || '',
            log.status,
            log.ipAddress || '',
        ]);

        const csv = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
        ].join('\n');

        return csv;
    }

    /**
     * Delete old audit logs (retention policy)
     */
    async deleteOldLogs(daysToKeep: number = 90): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

        const result = await this.repository
            .createQueryBuilder()
            .delete()
            .where('timestamp < :cutoffDate', { cutoffDate })
            .execute();

        return result.affected || 0;
    }
}
