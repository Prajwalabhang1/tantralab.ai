/**
 * MongoDB Node - NoSQL database operations
 * Direct MongoDB integration
 */

import { MongoClient, Db, Collection } from 'mongodb';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class MongoDBNode extends BaseNode {
    name = 'MongoDB';
    type = 'mongodb';
    description = 'Perform operations on MongoDB database';
    version = 1;

    private clients: Map<string, MongoClient> = new Map();

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'mongodb');

            if (!credentials) {
                return this.error('MongoDB credentials required');
            }

            const client = await this.getClient(credentials);
            const database = this.getParameter<string>(context, 'database');
            const collection = this.getParameter<string>(context, 'collection');

            const db = client.db(database);
            const coll = db.collection(collection);

            switch (operation) {
                case 'find':
                    return await this.find(context, coll);
                case 'findOne':
                    return await this.findOne(context, coll);
                case 'insert':
                    return await this.insert(context, coll);
                case 'insertMany':
                    return await this.insertMany(context, coll);
                case 'update':
                    return await this.update(context, coll);
                case 'updateMany':
                    return await this.updateMany(context, coll);
                case 'delete':
                    return await this.delete(context, coll);
                case 'deleteMany':
                    return await this.deleteMany(context, coll);
                case 'aggregate':
                    return await this.aggregate(context, coll);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`MongoDB operation failed: ${error.message}`);
        }
    }

    private async getClient(credentials: any): Promise<MongoClient> {
        const uri = credentials.connectionString ||
            `mongodb://${credentials.user}:${credentials.password}@${credentials.host}:${credentials.port || 27017}`;

        if (!this.clients.has(uri)) {
            const client = new MongoClient(uri);
            await client.connect();
            this.clients.set(uri, client);
        }

        return this.clients.get(uri)!;
    }

    private async find(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const filter = this.getParameter<any>(context, 'filter', {});
        const limit = this.getParameter<number>(context, 'limit', 100);
        const sort = this.getParameter<any>(context, 'sort', {});
        const projection = this.getParameter<any>(context, 'projection', {});

        const documents = await collection
            .find(filter)
            .limit(limit)
            .sort(sort)
            .project(projection)
            .toArray();

        return this.success(this.multiItemOutput(documents));
    }

    private async findOne(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const filter = this.getParameter<any>(context, 'filter');

        const document = await collection.findOne(filter);

        if (!document) {
            return this.success(this.singleItemOutput({ found: false }));
        }

        return this.success(this.singleItemOutput(document));
    }

    private async insert(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const document = this.getParameter<any>(context, 'document');

        const result = await collection.insertOne(document);

        return this.success(this.singleItemOutput({
            insertedId: result.insertedId,
            acknowledged: result.acknowledged
        }));
    }

    private async insertMany(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const documents = this.getParameter<any[]>(context, 'documents');

        const result = await collection.insertMany(documents);

        return this.success(this.singleItemOutput({
            insertedCount: result.insertedCount,
            insertedIds: result.insertedIds,
            acknowledged: result.acknowledged
        }));
    }

    private async update(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const filter = this.getParameter<any>(context, 'filter');
        const update = this.getParameter<any>(context, 'update');
        const upsert = this.getParameter<boolean>(context, 'upsert', false);

        const result = await collection.updateOne(filter, { $set: update }, { upsert });

        return this.success(this.singleItemOutput({
            matchedCount: result.matchedCount,
            modifiedCount: result.modifiedCount,
            upsertedId: result.upsertedId,
            acknowledged: result.acknowledged
        }));
    }

    private async updateMany(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const filter = this.getParameter<any>(context, 'filter');
        const update = this.getParameter<any>(context, 'update');

        const result = await collection.updateMany(filter, { $set: update });

        return this.success(this.singleItemOutput({
            matchedCount: result.matchedCount,
            modifiedCount: result.modifiedCount,
            acknowledged: result.acknowledged
        }));
    }

    private async delete(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const filter = this.getParameter<any>(context, 'filter');

        const result = await collection.deleteOne(filter);

        return this.success(this.singleItemOutput({
            deletedCount: result.deletedCount,
            acknowledged: result.acknowledged
        }));
    }

    private async deleteMany(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const filter = this.getParameter<any>(context, 'filter');

        const result = await collection.deleteMany(filter);

        return this.success(this.singleItemOutput({
            deletedCount: result.deletedCount,
            acknowledged: result.acknowledged
        }));
    }

    private async aggregate(context: ExecutionContext, collection: Collection): Promise<NodeExecutionResult> {
        const pipeline = this.getParameter<any[]>(context, 'pipeline');

        const documents = await collection.aggregate(pipeline).toArray();

        return this.success(this.multiItemOutput(documents));
    }

    async cleanup(): Promise<void> {
        for (const [uri, client] of this.clients.entries()) {
            await client.close();
            this.clients.delete(uri);
        }
    }
}
