/**
 * Instance Settings Service - Manages instance role and leader election
 * Enables multiple API instances with leader election and failover
 */

import Redis from 'ioredis';

export type InstanceRole = 'leader' | 'follower';

export interface InstanceSettings {
    instanceId: string;
    role: InstanceRole;
    isLeader: boolean;
    startTime: Date;
    lastHeartbeat: Date;
}

export class InstanceSettingsService {
    private redis: Redis;
    private instanceId: string;
    private role: InstanceRole = 'follower';
    private heartbeatInterval?: NodeJS.Timeout;
    private leaderKey = 'tantrayan:leader';
    private instancesKey = 'tantrayan:instances';
    private leaderTTL = 10; // Leader key expires after 10 seconds
    private heartbeatIntervalMs = 5000; // Heartbeat every 5 seconds

    constructor(instanceId?: string) {
        this.instanceId = instanceId || process.env.INSTANCE_ID ||
            `instance-${Date.now()}-${Math.random().toString(36).substring(7)}`;

        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            maxRetriesPerRequest: 3,
            retryStrategy(times: number) {
                const delay = Math.min(times * 50, 2000);
                return delay;
            },
        });

        this.redis.on('error', (error) => {
            console.error('InstanceSettings Redis error:', error);
        });
    }

    /**
     * Initialize instance and attempt to become leader
     */
    async init(): Promise<void> {
        console.log(`🔧 Initializing instance: ${this.instanceId}`);

        // Try to become leader
        await this.attemptLeaderElection();

        // Start heartbeat
        this.startHeartbeat();

        // Register this instance
        await this.registerInstance();

        console.log(`✅ Instance initialized as ${this.role}`);
    }

    /**
     * Attempt to become leader using Redis SET NX
     */
    private async attemptLeaderElection(): Promise<boolean> {
        try {
            // Try to set leader key with NX (only if not exists) and EX (expiration)
            const result = await this.redis.set(
                this.leaderKey,
                this.instanceId,
                'EX',
                this.leaderTTL,
                'NX'
            );

            if (result === 'OK') {
                this.role = 'leader';
                console.log(`👑 Elected as LEADER`);
                return true;
            } else {
                this.role = 'follower';
                const currentLeader = await this.redis.get(this.leaderKey);
                console.log(`👥 Running as FOLLOWER (leader: ${currentLeader})`);
                return false;
            }
        } catch (error) {
            console.error('❌ Leader election failed:', error);
            this.role = 'follower';
            return false;
        }
    }

    /**
     * Start heartbeat to maintain leader status or attempt takeover
     */
    private startHeartbeat(): void {
        this.heartbeatInterval = setInterval(async () => {
            await this.sendHeartbeat();
        }, this.heartbeatIntervalMs);

        console.log(`💓 Heartbeat started (every ${this.heartbeatIntervalMs}ms)`);
    }

    /**
     * Send heartbeat - renew leader key if leader, attempt election if follower
     */
    private async sendHeartbeat(): Promise<void> {
        try {
            if (this.role === 'leader') {
                // Renew leader key
                const currentLeader = await this.redis.get(this.leaderKey);

                if (currentLeader === this.instanceId) {
                    // Still the leader, renew
                    await this.redis.expire(this.leaderKey, this.leaderTTL);
                } else {
                    // Lost leadership (shouldn't happen, but handle it)
                    console.warn('⚠️ Lost leadership unexpectedly');
                    this.role = 'follower';
                    await this.attemptLeaderElection();
                }
            } else {
                // Follower - check if leader is alive
                const leaderExists = await this.redis.exists(this.leaderKey);

                if (!leaderExists) {
                    // Leader is dead, attempt to take over
                    console.log('🔄 Leader is down, attempting to take over...');
                    const becameLeader = await this.attemptLeaderElection();

                    if (becameLeader) {
                        console.log('🎉 Successfully took over as leader!');
                    }
                }
            }

            // Update instance heartbeat
            await this.updateInstanceHeartbeat();

        } catch (error) {
            console.error('❌ Heartbeat error:', error);
        }
    }

    /**
     * Register this instance in the instances set
     */
    private async registerInstance(): Promise<void> {
        const instanceData = {
            instanceId: this.instanceId,
            role: this.role,
            startTime: new Date().toISOString(),
            lastHeartbeat: new Date().toISOString(),
        };

        await this.redis.hset(
            this.instancesKey,
            this.instanceId,
            JSON.stringify(instanceData)
        );
    }

    /**
     * Update instance heartbeat timestamp
     */
    private async updateInstanceHeartbeat(): Promise<void> {
        const instanceData = await this.redis.hget(this.instancesKey, this.instanceId);

        if (instanceData) {
            const data = JSON.parse(instanceData);
            data.lastHeartbeat = new Date().toISOString();
            data.role = this.role;

            await this.redis.hset(
                this.instancesKey,
                this.instanceId,
                JSON.stringify(data)
            );
        }
    }

    /**
     * Get current instance settings
     */
    getSettings(): InstanceSettings {
        return {
            instanceId: this.instanceId,
            role: this.role,
            isLeader: this.role === 'leader',
            startTime: new Date(), // Could be stored if needed
            lastHeartbeat: new Date(),
        };
    }

    /**
     * Check if this instance is the leader
     */
    isLeader(): boolean {
        return this.role === 'leader';
    }

    /**
     * Get the current leader instance ID
     */
    async getLeaderId(): Promise<string | null> {
        return await this.redis.get(this.leaderKey);
    }

    /**
     * Get all active instances
     */
    async getActiveInstances(): Promise<InstanceSettings[]> {
        const instances = await this.redis.hgetall(this.instancesKey);
        const now = Date.now();
        const activeInstances: InstanceSettings[] = [];

        for (const [instanceId, data] of Object.entries(instances)) {
            const instanceData = JSON.parse(data);
            const lastHeartbeat = new Date(instanceData.lastHeartbeat).getTime();

            // Consider instance active if heartbeat within last 30 seconds
            if (now - lastHeartbeat < 30000) {
                activeInstances.push({
                    instanceId,
                    role: instanceData.role,
                    isLeader: instanceData.role === 'leader',
                    startTime: new Date(instanceData.startTime),
                    lastHeartbeat: new Date(instanceData.lastHeartbeat),
                });
            }
        }

        return activeInstances;
    }

    /**
     * Cleanup dead instances from the registry
     */
    async cleanupDeadInstances(): Promise<void> {
        const instances = await this.redis.hgetall(this.instancesKey);
        const now = Date.now();
        let removed = 0;

        for (const [instanceId, data] of Object.entries(instances)) {
            const instanceData = JSON.parse(data);
            const lastHeartbeat = new Date(instanceData.lastHeartbeat).getTime();

            // Remove if no heartbeat for over 60 seconds
            if (now - lastHeartbeat > 60000) {
                await this.redis.hdel(this.instancesKey, instanceId);
                removed++;
            }
        }

        if (removed > 0) {
            console.log(`🧹 Cleaned up ${removed} dead instances`);
        }
    }

    /**
     * Shutdown - resign as leader and cleanup
     */
    async shutdown(): Promise<void> {
        console.log('🛑 Shutting down instance...');

        // Stop heartbeat
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
        }

        // Resign as leader if applicable
        if (this.role === 'leader') {
            const currentLeader = await this.redis.get(this.leaderKey);
            if (currentLeader === this.instanceId) {
                await this.redis.del(this.leaderKey);
                console.log('👋 Resigned as leader');
            }
        }

        // Remove from instances registry
        await this.redis.hdel(this.instancesKey, this.instanceId);

        // Close Redis connection
        await this.redis.quit();

        console.log('✅ Instance shutdown complete');
    }
}
