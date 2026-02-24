/**
 * Prometheus Metrics Service - Comprehensive observability
 * Tracks HTTP requests, workflows, queue, database, and instance metrics
 */

import { Registry, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';
import type { Request, Response } from 'express';

export class PrometheusService {
    private registry: Registry;

    // HTTP Metrics
    private httpRequestDuration: Histogram;
    private httpRequestsTotal: Counter;

    // Workflow Metrics
    private workflowExecutionsTotal: Counter;
    private workflowExecutionDuration: Histogram;
    private workflowsActiveTotal: Gauge;

    // Queue Metrics
    private queueJobsWaiting: Gauge;
    private queueJobsActive: Gauge;
    private queueJobsCompleted: Counter;
    private queueJobsFailed: Counter;

    // Database Metrics
    private dbConnectionsActive: Gauge;
    private dbQueryDuration: Histogram;

    // Instance Metrics
    private instanceLeaderStatus: Gauge;
    private instanceUptimeSeconds: Gauge;

    constructor() {
        this.registry = new Registry();

        // Collect default metrics (CPU, memory, etc.)
        collectDefaultMetrics({ register: this.registry });

        // Initialize HTTP metrics
        this.httpRequestDuration = new Histogram({
            name: 'http_request_duration_seconds',
            help: 'Duration of HTTP requests in seconds',
            labelNames: ['method', 'route', 'status_code'],
            buckets: [0.1, 0.5, 1, 2, 5],
            registers: [this.registry],
        });

        this.httpRequestsTotal = new Counter({
            name: 'http_requests_total',
            help: 'Total number of HTTP requests',
            labelNames: ['method', 'route', 'status_code'],
            registers: [this.registry],
        });

        // Initialize Workflow metrics
        this.workflowExecutionsTotal = new Counter({
            name: 'workflow_executions_total',
            help: 'Total number of workflow executions',
            labelNames: ['status', 'workflow_id'],
            registers: [this.registry],
        });

        this.workflowExecutionDuration = new Histogram({
            name: 'workflow_execution_duration_seconds',
            help: 'Duration of workflow executions in seconds',
            labelNames: ['workflow_id', 'status'],
            buckets: [1, 5, 10, 30, 60, 300],
            registers: [this.registry],
        });

        this.workflowsActiveTotal = new Gauge({
            name: 'workflows_active_total',
            help: 'Number of active workflows',
            registers: [this.registry],
        });

        // Initialize Queue metrics
        this.queueJobsWaiting = new Gauge({
            name: 'queue_jobs_waiting',
            help: 'Number of jobs waiting in queue',
            registers: [this.registry],
        });

        this.queueJobsActive = new Gauge({
            name: 'queue_jobs_active',
            help: 'Number of jobs currently being processed',
            registers: [this.registry],
        });

        this.queueJobsCompleted = new Counter({
            name: 'queue_jobs_completed_total',
            help: 'Total number of completed queue jobs',
            registers: [this.registry],
        });

        this.queueJobsFailed = new Counter({
            name: 'queue_jobs_failed_total',
            help: 'Total number of failed queue jobs',
            registers: [this.registry],
        });

        // Initialize Database metrics
        this.dbConnectionsActive = new Gauge({
            name: 'db_connections_active',
            help: 'Number of active database connections',
            registers: [this.registry],
        });

        this.dbQueryDuration = new Histogram({
            name: 'db_query_duration_seconds',
            help: 'Duration of database queries in seconds',
            buckets: [0.01, 0.05, 0.1, 0.5, 1],
            registers: [this.registry],
        });

        // Initialize Instance metrics
        this.instanceLeaderStatus = new Gauge({
            name: 'instance_leader_status',
            help: 'Whether this instance is the leader (1=leader, 0=follower)',
            registers: [this.registry],
        });

        this.instanceUptimeSeconds = new Gauge({
            name: 'instance_uptime_seconds',
            help: 'Instance uptime in seconds',
            registers: [this.registry],
        });
    }

    /**
     * Record HTTP request metrics
     */
    recordHttpRequest(method: string, route: string, statusCode: number, duration: number): void {
        this.httpRequestsTotal.inc({ method, route, status_code: statusCode });
        this.httpRequestDuration.observe({ method, route, status_code: statusCode }, duration);
    }

    /**
     * Record workflow execution
     */
    recordWorkflowExecution(workflowId: string, status: string, duration: number): void {
        this.workflowExecutionsTotal.inc({ workflow_id: workflowId, status });
        this.workflowExecutionDuration.observe({ workflow_id: workflowId, status }, duration);
    }

    /**
     * Update active workflows count
     */
    setActiveWorkflowsCount(count: number): void {
        this.workflowsActiveTotal.set(count);
    }

    /**
     * Update queue metrics
     */
    updateQueueMetrics(waiting: number, active: number): void {
        this.queueJobsWaiting.set(waiting);
        this.queueJobsActive.set(active);
    }

    /**
     * Record queue job completion
     */
    recordQueueJobCompleted(): void {
        this.queueJobsCompleted.inc();
    }

    /**
     * Record queue job failure
     */
    recordQueueJobFailed(): void {
        this.queueJobsFailed.inc();
    }

    /**
     * Update database connection count
     */
    setDatabaseConnections(count: number): void {
        this.dbConnectionsActive.set(count);
    }

    /**
     * Record database query duration
     */
    recordDatabaseQuery(duration: number): void {
        this.dbQueryDuration.observe(duration);
    }

    /**
     * Set instance leader status
     */
    setLeaderStatus(isLeader: boolean): void {
        this.instanceLeaderStatus.set(isLeader ? 1 : 0);
    }

    /**
     * Update instance uptime
     */
    updateUptime(seconds: number): void {
        this.instanceUptimeSeconds.set(seconds);
    }

    /**
     * Get metrics for Prometheus scraping
     */
    async getMetrics(): Promise<string> {
        return await this.registry.metrics();
    }

    /**
     * Get registry for middleware integration
     */
    getRegistry(): Registry {
        return this.registry;
    }

    /**
     * Express middleware for automatic HTTP metrics
     */
    metricsMiddleware() {
        return (req: Request, res: Response, next: any) => {
            const start = Date.now();

            res.on('finish', () => {
                const duration = (Date.now() - start) / 1000;
                const route = req.route?.path || req.path;
                this.recordHttpRequest(req.method, route, res.statusCode, duration);
            });

            next();
        };
    }
}

// Singleton instance
let prometheusService: PrometheusService | null = null;

export function getPrometheusService(): PrometheusService {
    if (!prometheusService) {
        prometheusService = new PrometheusService();
    }
    return prometheusService;
}
