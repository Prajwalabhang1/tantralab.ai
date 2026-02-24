/**
 * PostgreSQL Node - Execute queries and manage database
 * Direct PostgreSQL integration
 */

import { Pool, PoolClient } from 'pg';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class PostgreSQLNode extends BaseNode {
    name = 'PostgreSQL';
    type = 'postgres';
    description = 'Execute SQL queries on PostgreSQL database';
    version = 1;

    private pools: Map<string, Pool> = new Map();

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'postgres');

            if (!credentials) {
                return this.error('PostgreSQL credentials required');
            }

            const pool = this.getPool(credentials);

            switch (operation) {
                case 'executeQuery':
                    return await this.executeQuery(context, pool);
                case 'insert':
                    return await this.insert(context, pool);
                case 'update':
                    return await this.update(context, pool);
                case 'delete':
                    return await this.delete(context, pool);
                case 'select':
                    return await this.select(context, pool);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`PostgreSQL operation failed: ${error.message}`);
        }
    }

    private getPool(credentials: any): Pool {
        const key = `${credentials.host}:${credentials.port}:${credentials.database}`;

        if (!this.pools.has(key)) {
            const pool = new Pool({
                host: credentials.host,
                port: credentials.port || 5432,
                database: credentials.database,
                user: credentials.user,
                password: credentials.password,
                ssl: credentials.ssl ? { rejectUnauthorized: false } : false,
                max: 10,
                idleTimeoutMillis: 30000
            });

            this.pools.set(key, pool);
        }

        return this.pools.get(key)!;
    }

    private async executeQuery(context: ExecutionContext, pool: Pool): Promise<NodeExecutionResult> {
        const query = this.getParameter<string>(context, 'query');
        const parameters = this.getParameter<any[]>(context, 'parameters', []);

        const result = await pool.query(query, parameters);

        return this.success(this.multiItemOutput(result.rows));
    }

    private async insert(context: ExecutionContext, pool: Pool): Promise<NodeExecutionResult> {
        const table = this.getParameter<string>(context, 'table');
        const data = this.getParameter<any>(context, 'data');

        const keys = Object.keys(data);
        const values = Object.values(data);
        const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');

        const query = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders}) RETURNING *`;

        const result = await pool.query(query, values);

        return this.success(this.singleItemOutput({
            inserted: result.rows[0],
            rowCount: result.rowCount
        }));
    }

    private async update(context: ExecutionContext, pool: Pool): Promise<NodeExecutionResult> {
        const table = this.getParameter<string>(context, 'table');
        const data = this.getParameter<any>(context, 'data');
        const where = this.getParameter<string>(context, 'where');

        const keys = Object.keys(data);
        const values = Object.values(data);
        const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(', ');

        const query = `UPDATE ${table} SET ${setClause} WHERE ${where} RETURNING *`;

        const result = await pool.query(query, values);

        return this.success(this.multiItemOutput(result.rows));
    }

    private async delete(context: ExecutionContext, pool: Pool): Promise<NodeExecutionResult> {
        const table = this.getParameter<string>(context, 'table');
        const where = this.getParameter<string>(context, 'where');

        const query = `DELETE FROM ${table} WHERE ${where} RETURNING *`;

        const result = await pool.query(query);

        return this.success(this.singleItemOutput({
            deleted: result.rows,
            rowCount: result.rowCount
        }));
    }

    private async select(context: ExecutionContext, pool: Pool): Promise<NodeExecutionResult> {
        const table = this.getParameter<string>(context, 'table');
        const columns = this.getParameter<string>(context, 'columns', '*');
        const where = this.getParameter<string>(context, 'where', '');
        const orderBy = this.getParameter<string>(context, 'orderBy', '');
        const limit = this.getParameter<number>(context, 'limit');

        let query = `SELECT ${columns} FROM ${table}`;

        if (where) {
            query += ` WHERE ${where}`;
        }

        if (orderBy) {
            query += ` ORDER BY ${orderBy}`;
        }

        if (limit) {
            query += ` LIMIT ${limit}`;
        }

        const result = await pool.query(query);

        return this.success(this.multiItemOutput(result.rows));
    }

    async cleanup(): Promise<void> {
        // Close all pools on node cleanup
        for (const [key, pool] of this.pools.entries()) {
            await pool.end();
            this.pools.delete(key);
        }
    }
}
