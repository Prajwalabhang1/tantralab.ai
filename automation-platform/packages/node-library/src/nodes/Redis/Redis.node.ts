/**
 * Redis Node - Cache operations and pub/sub
 * Direct Redis integration
 */

import { createClient, RedisClientType } from 'redis';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class RedisNode extends BaseNode {
    name = 'Redis';
    type = 'redis';
    description = 'Perform cache and pub/sub operations on Redis';
    version = 1;

    private clients: Map<string, RedisClientType> = new Map();

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'redis');

            if (!credentials) {
                return this.error('Redis credentials required');
            }

            const client = await this.getClient(credentials);

            switch (operation) {
                case 'get':
                    return await this.get(context, client);
                case 'set':
                    return await this.set(context, client);
                case 'delete':
                    return await this.delete(context, client);
                case 'increment':
                    return await this.increment(context, client);
                case 'expire':
                    return await this.expire(context, client);
                case 'exists':
                    return await this.exists(context, client);
                case 'keys':
                    return await this.keys(context, client);
                case 'publish':
                    return await this.publish(context, client);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Redis operation failed: ${error.message}`);
        }
    }

    private async getClient(credentials: any): Promise<RedisClientType> {
        const url = credentials.url || `redis://${credentials.host}:${credentials.port || 6379}`;

        if (!this.clients.has(url)) {
            const client = createClient({
                url,
                password: credentials.password
            });

            await client.connect();
            this.clients.set(url, client);
        }

        return this.clients.get(url)!;
    }

    private async get(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const key = this.getParameter<string>(context, 'key');

        const value = await client.get(key);

        return this.success(this.singleItemOutput({
            key,
            value: value ? JSON.parse(value) : null
        }));
    }

    private async set(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const key = this.getParameter<string>(context, 'key');
        const value = this.getParameter<any>(context, 'value');
        const ttl = this.getParameter<number>(context, 'ttl'); // seconds

        const options: any = {};
        if (ttl) {
            options.EX = ttl;
        }

        await client.set(key, JSON.stringify(value), options);

        return this.success(this.singleItemOutput({
            key,
            value,
            ttl,
            set: true
        }));
    }

    private async delete(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const key = this.getParameter<string>(context, 'key');

        const deleted = await client.del(key);

        return this.success(this.singleItemOutput({
            key,
            deleted: deleted > 0
        }));
    }

    private async increment(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const key = this.getParameter<string>(context, 'key');
        const amount = this.getParameter<number>(context, 'amount', 1);

        const value = await client.incrBy(key, amount);

        return this.success(this.singleItemOutput({
            key,
            value
        }));
    }

    private async expire(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const key = this.getParameter<string>(context, 'key');
        const seconds = this.getParameter<number>(context, 'seconds');

        const set = await client.expire(key, seconds);

        return this.success(this.singleItemOutput({
            key,
            expiresIn: seconds,
            set: set === 1
        }));
    }

    private async exists(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const key = this.getParameter<string>(context, 'key');

        const exists = await client.exists(key);

        return this.success(this.singleItemOutput({
            key,
            exists: exists === 1
        }));
    }

    private async keys(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const pattern = this.getParameter<string>(context, 'pattern', '*');

        const keys = await client.keys(pattern);

        return this.success(this.multiItemOutput(keys.map(key => ({ key }))));
    }

    private async publish(context: ExecutionContext, client: RedisClientType): Promise<NodeExecutionResult> {
        const channel = this.getParameter<string>(context, 'channel');
        const message = this.getParameter<any>(context, 'message');

        const subscribers = await client.publish(channel, JSON.stringify(message));

        return this.success(this.singleItemOutput({
            channel,
            message,
            subscribers
        }));
    }

    async cleanup(): Promise<void> {
        for (const [url, client] of this.clients.entries()) {
            await client.quit();
            this.clients.delete(url);
        }
    }
}
