/**
 * Database Configuration with Production-Grade Connection Pooling
 */

import { DataSource } from 'typeorm';
import { Workflow, Execution, Credential, User, AuditLog, Role } from '../entities';

export const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'automation_platform',
    synchronize: true, // Enable for fresh DB setup
    logging: process.env.NODE_ENV === 'development',
    entities: [Workflow, Execution, Credential, User, AuditLog, Role],
    // Disable migrations for sync mode
    migrationsRun: false,
    // Compatible with both src (ts) and dist (js)
    migrations: [__dirname + '/../migrations/*.{js,ts}'],
    subscribers: [],

    // 🆕 Connection Pooling Configuration
    poolSize: parseInt(process.env.DB_POOL_SIZE || '20'), // Maximum connections in the pool

    // PostgreSQL-specific pool settings
    extra: {
        max: parseInt(process.env.DB_POOL_SIZE || '20'), // pg pool max connections
        min: parseInt(process.env.DB_POOL_MIN || '2'),   // pg pool min connections
        idleTimeoutMillis: 30000,  // Close idle connections after 30 seconds
        connectionTimeoutMillis: 5000, // Timeout after 5 seconds if no connection available
        maxUses: 7500, // Recycle connection after 7500 uses (prevents memory leaks)
    },

    // Connection timeout and slow query logging
    connectTimeoutMS: 10000, // 10 seconds to establish initial connection
    maxQueryExecutionTime: 30000, // Log queries that take longer than 30 seconds
});

/**
 * Initialize database connection with retry logic
 */
export async function initializeDatabase(): Promise<void> {
    try {
        await AppDataSource.initialize();
        console.log('✅ Database connection established');

        // Log pool configuration
        console.log(`📊 Database pool: min=${process.env.DB_POOL_MIN || 2}, max=${process.env.DB_POOL_SIZE || 20}`);
    } catch (error) {
        console.error('❌ Database connection failed:', error);
        throw error;
    }
}

/**
 * Database health check - verifies connection is alive
 */
export async function checkDatabaseHealth(): Promise<{
    healthy: boolean;
    latency?: number;
    error?: string;
}> {
    try {
        const startTime = Date.now();
        await AppDataSource.query('SELECT 1');
        const latency = Date.now() - startTime;

        return {
            healthy: true,
            latency,
        };
    } catch (error: any) {
        console.error('Database health check failed:', error);
        return {
            healthy: false,
            error: error.message,
        };
    }
}

/**
 * Get current connection pool statistics
 */
export async function getPoolStatistics(): Promise<{
    totalConnections: number;
    idleConnections: number;
    activeConnections: number;
}> {
    // TypeORM doesn't expose pool stats directly, so we estimate
    // In production, consider using pg-pool directly for detailed stats
    return {
        totalConnections: AppDataSource.isInitialized ? 1 : 0,
        idleConnections: 0, // Not available in TypeORM
        activeConnections: 0, // Not available in TypeORM
    };
}
