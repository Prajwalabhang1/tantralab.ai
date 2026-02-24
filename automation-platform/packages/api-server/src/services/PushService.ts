/**
 * Push Service - WebSocket-based real-time updates
 * Enables bidirectional communication with frontend
 */

import { Server as SocketIOServer } from 'socket.io';
import type { Server as HTTPServer } from 'http';

export interface PushEvent {
    type: string;
    data: any;
}

export class PushService {
    private io: SocketIOServer | null = null;
    private initialized = false;

    /**
     * Initialize Socket.IO server
     */
    init(httpServer: HTTPServer): void {
        if (this.initialized) {
            console.warn('⚠️ PushService already initialized');
            return;
        }

        this.io = new SocketIOServer(httpServer, {
            cors: {
                origin: process.env.CORS_ORIGIN || '*',
                methods: ['GET', 'POST'],
                credentials: true,
            },
            path: '/push',
            transports: ['websocket', 'polling'],
        });

        // Connection handler
        this.io.on('connection', (socket) => {
            console.log(`📡 Client connected: ${socket.id}`);

            // Extract user info from handshake (if authenticated)
            const userId = (socket.handshake.auth as any)?.userId || 'anonymous';
            socket.data.userId = userId;

            // Join user-specific room
            socket.join(`user:${userId}`);

            // Handle workflow subscription
            socket.on('subscribe:workflow', (workflowId: string) => {
                socket.join(`workflow:${workflowId}`);
                console.log(`📌 Client ${socket.id} subscribed to workflow ${workflowId}`);
            });

            // Handle workflow unsubscription
            socket.on('unsubscribe:workflow', (workflowId: string) => {
                socket.leave(`workflow:${workflowId}`);
                console.log(`📍 Client ${socket.id} unsubscribed from workflow ${workflowId}`);
            });

            // Handle execution subscription
            socket.on('subscribe:execution', (executionId: string) => {
                socket.join(`execution:${executionId}`);
                console.log(`📌 Client ${socket.id} subscribed to execution ${executionId}`);
            });

            // Disconnect handler
            socket.on('disconnect', () => {
                console.log(`📴 Client disconnected: ${socket.id}`);
            });
        });

        this.initialized = true;
        console.log('✅ PushService initialized on /push');
    }

    /**
     * Broadcast event to all connected clients
     */
    broadcast(event: string, data: any): void {
        if (!this.io) {
            console.warn('⚠️ PushService not initialized');
            return;
        }

        this.io.emit(event, data);
    }

    /**
     * Send event to specific user
     */
    sendToUser(userId: string, event: string, data: any): void {
        if (!this.io) {
            console.warn('⚠️ PushService not initialized');
            return;
        }

        this.io.to(`user:${userId}`).emit(event, data);
    }

    /**
     * Broadcast to workflow subscribers
     */
    broadcastToWorkflow(workflowId: string, event: string, data: any): void {
        if (!this.io) {
            console.warn('⚠️ PushService not initialized');
            return;
        }

        this.io.to(`workflow:${workflowId}`).emit(event, data);
        console.log(`📡 Broadcast to workflow ${workflowId}: ${event}`);
    }

    /**
     * Broadcast to execution subscribers
     */
    broadcastToExecution(executionId: string, event: string, data: any): void {
        if (!this.io) {
            console.warn('⚠️ PushService not initialized');
            return;
        }

        this.io.to(`execution:${executionId}`).emit(event, data);
        console.log(`📡 Broadcast to execution ${executionId}: ${event}`);
    }

    /**
     * Get number of connected clients
     */
    getConnectedClientsCount(): number {
        if (!this.io) {
            return 0;
        }

        return this.io.engine.clientsCount;
    }

    /**
     * Close all connections
     */
    async close(): Promise<void> {
        if (this.io) {
            await new Promise<void>((resolve) => {
                this.io!.close(() => {
                    console.log('📴 PushService closed');
                    resolve();
                });
            });
            this.io = null;
            this.initialized = false;
        }
    }

    /**
     * Check if initialized
     */
    isInitialized(): boolean {
        return this.initialized;
    }
}

// Singleton instance
let pushService: PushService | null = null;

export function getPushService(): PushService {
    if (!pushService) {
        pushService = new PushService();
    }
    return pushService;
}
