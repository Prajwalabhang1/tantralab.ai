/**
 * API Routes - Express route definitions
 * Updated with auth routes and instance endpoints
 */

import { Router } from 'express';
import { WorkflowController } from '../controllers/workflow.controller';
import { ExecutionController } from '../controllers/execution.controller';
import { AuditController } from '../controllers/audit.controller';
import { TwoFactorController } from '../controllers/TwoFactorController';
import authRoutes from './auth.routes';
import aiRoutes from './ai.routes';
import credentialRoutes from './credential.routes';
import { WorkflowService, ExecutionService, QueueService, AuditService } from '../services';

export function createApiRoutes(
    workflowService: WorkflowService,
    executionService: ExecutionService,
    queueService: QueueService,
    instanceRoutes?: Router
): Router {
    const router = Router();

    // Initialize controllers
    const workflowController = new WorkflowController(workflowService, queueService);
    const executionController = new ExecutionController(); // Uses IntegratedExecutionService internally
    const auditService = new AuditService();
    const auditController = new AuditController(auditService);

    // Auth routes
    router.use('/auth', authRoutes);

    // AI routes
    router.use('/ai', aiRoutes);

    // 2FA Routes - Temporarily disabled until speakeasy/qrcode are installed
    // router.post('/auth/2fa/setup', TwoFactorController.setup);
    // router.post('/auth/2fa/enable', TwoFactorController.enable);
    // router.post('/auth/2fa/disable', TwoFactorController.disable);
    // router.post('/auth/2fa/verify', TwoFactorController.verify);
    // router.post('/auth/2fa/backup-codes/regenerate', TwoFactorController.regenerateBackupCodes);
    // router.get('/auth/2fa/status', TwoFactorController.getStatus);

    // Workflow routes
    router.get('/workflows', (req, res) => workflowController.getAll(req, res));
    router.get('/workflows/:id', (req, res) => workflowController.getById(req, res));
    router.post('/workflows', (req, res) => workflowController.create(req, res));
    router.put('/workflows/:id', (req, res) => workflowController.update(req, res));
    router.delete('/workflows/:id', (req, res) => workflowController.delete(req, res));

    // Workflow lifecycle routes
    router.put('/workflows/:id/draft', (req, res) => workflowController.saveDraft(req, res));
    router.post('/workflows/:id/publish', (req, res) => workflowController.publish(req, res));
    router.post('/workflows/:id/archive', (req, res) => workflowController.archive(req, res));
    router.post('/workflows/:id/discard-draft', (req, res) => workflowController.discardDraft(req, res));

    // Workflow version routes
    router.get('/workflows/:id/versions', (req, res) => workflowController.getVersions(req, res));
    router.post('/workflows/:id/versions/:versionId/restore', (req, res) => workflowController.restoreVersion(req, res));

    // Execution endpoint (rate limiting handled globally)
    router.post('/workflows/:id/execute', (req, res) => workflowController.execute(req, res));

    // Execution routes
    router.get('/executions', (req, res) => executionController.getAll(req, res));
    router.get('/executions/stats', (req, res) => executionController.getStats(req, res));
    router.get('/executions/:id', (req, res) => executionController.getById(req, res));
    router.delete('/executions/:id', (req, res) => executionController.delete(req, res));

    // Templates endpoint (placeholder for now)
    router.get('/templates', (req, res) => {
        res.json([]);
    });

    // Health check
    router.get('/health', (req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // Database health check with pool stats
    router.get('/health/db', async (req, res) => {
        const { checkDatabaseHealth, getPoolStatistics } = await import('../config/database.js');

        const health = await checkDatabaseHealth();
        const poolStats = await getPoolStatistics();

        res.json({
            database: health.healthy ? 'ok' : 'error',
            latency: health.latency,
            error: health.error,
            pool: poolStats,
            timestamp: new Date().toISOString(),
        });
    });

    // Prometheus metrics endpoint
    router.get('/metrics', async (req, res) => {
        const { getPrometheusService } = await import('../services/PrometheusService');
        const prometheus = getPrometheusService();

        res.set('Content-Type', 'text/plain');
        res.send(await prometheus.getMetrics());
    });

    // Credential routes
    router.use('/credentials', credentialRoutes);

    // Audit routes (admin only - TODO: add auth middleware)
    router.get('/audit', (req, res) => auditController.getAll(req, res));
    router.get('/audit/user/:userId', (req, res) => auditController.getUserAuditTrail(req, res));
    router.get('/audit/resource/:resource/:resourceId', (req, res) => auditController.getResourceAuditTrail(req, res));
    router.get('/audit/export', (req, res) => auditController.exportLogs(req, res));

    // Instance endpoints (if multi-instance mode)
    if (instanceRoutes) {
        router.use('/instance', instanceRoutes);
    }

    return router;
}
