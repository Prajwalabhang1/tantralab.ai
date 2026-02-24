/**
 * Worker Process - Dedicated Workflow Execution
 * Runs separately from main API server to handle workflow executions
 * Prevents long-running workflows from blocking API requests
 */

import 'dotenv/config';
import { initializeDatabase } from './config/database';
import { QueueService } from './services/QueueService';
import { WorkflowService } from './services/WorkflowService';
import { ExecutionService } from './services/ExecutionService';

class WorkerProcess {
    private queueService!: QueueService;
    private isShuttingDown = false;

    async start() {
        console.log('🔧 Starting Worker Process...');
        console.log(`📍 Worker ID: ${process.env.WORKER_ID || 'worker-1'}`);

        try {
            // Initialize database
            await initializeDatabase();

            // Initialize services
            const workflowService = new WorkflowService();
            const executionService = new ExecutionService();
            this.queueService = new QueueService(workflowService, executionService);

            // Start processing queue (worker mode only)
            await this.queueService.startWorker();

            console.log('✅ Worker Process ready - waiting for jobs...');

            // Setup graceful shutdown
            this.setupShutdownHandlers();

        } catch (error) {
            console.error('❌ Worker process failed to start:', error);
            process.exit(1);
        }
    }

    private setupShutdownHandlers() {
        const shutdown = async (signal: string) => {
            if (this.isShuttingDown) return;
            this.isShuttingDown = true;

            console.log(`\n🛑 Received ${signal}, shutting down worker gracefully...`);

            try {
                // Close queue (waits for active jobs to complete)
                await this.queueService.close();
                console.log('✅ Worker shutdown complete');
                process.exit(0);
            } catch (error) {
                console.error('❌ Error during shutdown:', error);
                process.exit(1);
            }
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));

        // Handle uncaught errors
        process.on('uncaughtException', (error) => {
            console.error('❌ Uncaught exception in worker:', error);
            shutdown('uncaughtException').then(() => process.exit(1));
        });

        process.on('unhandledRejection', (reason) => {
            console.error('❌ Unhandled rejection in worker:', reason);
            shutdown('unhandledRejection').then(() => process.exit(1));
        });
    }
}

// Start worker if this file is run directly
if (require.main === module) {
    const worker = new WorkerProcess();
    worker.start().catch((error) => {
        console.error('Fatal error starting worker:', error);
        process.exit(1);
    });
}

export { WorkerProcess };
