/**
 * PubSub Service - Inter-instance communication via Redis
 * Enables multiple API instances to coordinate and share events
 */

import Redis from 'ioredis';
import { EventEmitter } from 'events';

export type PubSubEvent =
    | 'workflow:activated'
    | 'workflow:deactivated'
    | 'workflow:executed'
    | 'workflow:updated'
    | 'instance:heartbeat'
    | 'instance:started'
    | 'instance:stopped';

export interface PubSubMessage<T = any> {
    event: PubSubEvent;
    payload: T;
    instanceId: string;
    timestamp: string;
}

export class PubSubService extends EventEmitter {
    private publisher: Redis;
    private subscriber: Redis;
    private instanceId: string;
    private channelName = 'tantrayan:events';
    private isInitialized = false;

    constructor() {
        super();

        // Generate unique instance ID
        this.instanceId = process.env.INSTANCE_ID || `instance-${Date.now()}-${Math.random().toString(36).substring(7)}`;

        // Create Redis connections
        const redisConfig = {
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
            retryStrategy(times: number) {
                const delay = Math.min(times * 50, 2000);
                return delay;
            },
        };

        this.publisher = new Redis(redisConfig);
        this.subscriber = new Redis(redisConfig);

        // Handle connection errors
        this.publisher.on('error', (error) => {
            console.error('PubSub publisher error:', error);
        });

        this.subscriber.on('error', (error) => {
            console.error('PubSub subscriber error:', error);
        });
    }

    /**
     * Initialize PubSub - subscribe to events channel
     */
    async init(): Promise<void> {
        if (this.isInitialized) {
            console.log('⚠️ PubSub already initialized');
            return;
        }

        try {
            // Subscribe to events channel
            await this.subscriber.subscribe(this.channelName);

            // Handle incoming messages
            this.subscriber.on('message', (channel, message) => {
                this.handleMessage(channel, message);
            });

            this.isInitialized = true;
            console.log(`✅ PubSub initialized for instance: ${this.instanceId}`);

            // Announce this instance started
            await this.publish('instance:started', {
                instanceId: this.instanceId,
                startTime: new Date().toISOString(),
            });

        } catch (error) {
            console.error('❌ Failed to initialize PubSub:', error);
            throw error;
        }
    }

    /**
     * Handle incoming PubSub message
     */
    private handleMessage(channel: string, message: string): void {
        try {
            const msg: PubSubMessage = JSON.parse(message);

            // Ignore messages from this instance
            if (msg.instanceId === this.instanceId) {
                return;
            }

            console.log(`📨 Received event: ${msg.event} from ${msg.instanceId}`);

            // Emit event to local listeners
            this.emit(msg.event, msg.payload, msg.instanceId);

            // Also emit a generic 'message' event with full data
            this.emit('message', msg);

        } catch (error) {
            console.error('❌ Failed to parse PubSub message:', error);
        }
    }

    /**
     * Publish an event to all instances
     */
    async publish<T = any>(event: PubSubEvent, payload: T): Promise<void> {
        if (!this.isInitialized) {
            console.warn('⚠️ PubSub not initialized, skipping publish:', event);
            return;
        }

        const message: PubSubMessage<T> = {
            event,
            payload,
            instanceId: this.instanceId,
            timestamp: new Date().toISOString(),
        };

        try {
            const subscribers = await this.publisher.publish(
                this.channelName,
                JSON.stringify(message)
            );

            console.log(`📤 Published ${event} to ${subscribers} subscribers`);

        } catch (error) {
            console.error(`❌ Failed to publish event ${event}:`, error);
            throw error;
        }
    }

    /**
     * Get this instance's ID
     */
    getInstanceId(): string {
        return this.instanceId;
    }

    /**
     * Check if PubSub is initialized
     */
    isReady(): boolean {
        return this.isInitialized;
    }

    /**
     * Close PubSub connections
     */
    async close(): Promise<void> {
        if (!this.isInitialized) {
            return;
        }

        try {
            // Announce instance stopping
            await this.publish('instance:stopped', {
                instanceId: this.instanceId,
                stopTime: new Date().toISOString(),
            });

            // Unsubscribe and close connections
            await this.subscriber.unsubscribe(this.channelName);
            await this.subscriber.quit();
            await this.publisher.quit();

            this.isInitialized = false;
            console.log('✅ PubSub closed');

        } catch (error) {
            console.error('❌ Error closing PubSub:', error);
        }
    }
}
