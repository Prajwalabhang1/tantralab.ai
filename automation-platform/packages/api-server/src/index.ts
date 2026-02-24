/**
 * Express Server - Main API server
 * 100% original implementation
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { initializeDatabase } from './config/database';
import { createApiRoutes } from './routes/api.routes';
import { WorkflowService, ExecutionService, QueueService } from './services';
import { integratedExecutionService } from './services/IntegratedExecutionService';
import { setupBullBoard } from './config/bullBoard';
import { errorHandler } from './middleware/error.middleware';

async function startServer() {
    const app = express();
    const port = process.env.PORT || 3000;

    // Middleware
    app.use(helmet());
    app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
    app.use(express.json());
    app.use(morgan('dev'));

    // Metrics (if enabled) - Temporarily disabled
    let prometheusService: any;
    if (false) { // process.env.METRICS_ENABLED !== 'false'
        const { getPrometheusService } = await import('./services/PrometheusService');
        prometheusService = getPrometheusService();
        app.use(prometheusService.metricsMiddleware());
        console.log('📊 Prometheus metrics enabled');
    }

    // Rate limiting (if enabled) - Temporarily disabled
    if (false) { // process.env.RATE_LIMIT_ENABLED !== 'false'
        const { globalRateLimiter } = await import('./middleware/rate-limit.middleware.js');
        app.use(globalRateLimiter as any);
        console.log('🛡️ Rate limiting enabled');
    }

    // Initialize database
    await initializeDatabase();

    // Initialize Instance Settings if in multi-instance mode - Temporarily disabled
    let instanceSettings: any;
    if (false) { // process.env.MULTI_INSTANCE === 'true'
        const { InstanceSettingsService } = await import('./services/InstanceSettingsService.js');
        instanceSettings = new InstanceSettingsService();
        await instanceSettings.init();

        // Periodic cleanup of dead instances (every 60 seconds)
        setInterval(async () => {
            await instanceSettings.cleanupDeadInstances();
        }, 60000);
    }

    // Initialize PubSub if in multi-instance mode - Temporarily disabled
    let pubsubService: any;
    if (false) { // process.env.MULTI_INSTANCE === 'true'
        const { PubSubService } = await import('./services/PubSubService.js');
        pubsubService = new PubSubService();
        await pubsubService.init();
        console.log('📡 PubSub enabled for multi-instance coordination');
    }

    // Initialize services
    const workflowService = new WorkflowService(pubsubService);
    const executionService = new ExecutionService();
    const queueService = new QueueService(workflowService, executionService);

    // Start integrated execution worker (if in worker mode)
    if (process.env.EXECUTION_MODE === 'queue' && process.env.PROCESS_TYPE === 'worker') {
        await integratedExecutionService.startWorker(
            parseInt(process.env.WORKER_CONCURRENCY || '5')
        );
        console.log('🔧 Workflow execution worker started');
    }

    // Setup Bull Board for queue monitoring
    const bullBoardAdapter = setupBullBoard([integratedExecutionService.getQueue()]);
    app.use('/admin/queues', bullBoardAdapter.getRouter());

    // Create instance routes if in multi-instance mode
    let instanceRoutes;
    if (instanceSettings) {
        const { createInstanceRoutes } = await import('./routes/instance.routes.js');
        instanceRoutes = createInstanceRoutes(instanceSettings);
    }

    // Routes
    app.use('/api', createApiRoutes(workflowService, executionService, queueService, instanceRoutes));

    // Error handling
    app.use(errorHandler);

    // Create HTTP server (needed for Socket.IO)
    const http = await import('http');
    const httpServer = http.createServer(app);

    // Initialize Push/WebSocket if enabled - Temporarily disabled
    let pushServiceInstance: any;
    if (false) { // process.env.PUSH_ENABLED !== 'false'
        const { getPushService } = await import('./services/PushService.js');
        pushServiceInstance = getPushService();
        pushServiceInstance.init(httpServer);
        console.log('📡 Push/WebSocket enabled on /push');
    }

    // Start server
    httpServer.listen(port, () => {
        console.log(`🚀 Server running on port ${port}`);
        console.log(`📍 API endpoint: http://localhost:${port}/api`);
        if (pushServiceInstance) {
            console.log(`📡 WebSocket endpoint: ws://localhost:${port}/push`);
        }
        if (instanceSettings) {
            const settings = instanceSettings.getSettings();
            console.log(`👑 Instance role: ${settings.role.toUpperCase()}`);
        }
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
        console.log('SIGTERM received, closing server...');
        if (instanceSettings) await instanceSettings.shutdown();
        if (pubsubService) await pubsubService.close();
        if (pushServiceInstance) await pushServiceInstance.close();
        await queueService.close();
        process.exit(0);
    });
}

startServer().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
});
