/**
 * MySQL Node - Execute queries on MySQL database
 * Direct MySQL integration
 */

import mysql from 'mysql2/promise';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class MySQLNode extends BaseNode {
    name = 'MySQL';
    type = 'mysql';
    description = 'Execute SQL queries on MySQL database';
    version = 1;

    private pools: Map<string, mysql.Pool> = new Map();

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'mysql');

            if (!credentials) {
                return this.error('MySQL credentials required');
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
            return this.error(`MySQL operation failed: ${error.message}`);
        }
    }

    private getPool(credentials: any): mysql.Pool {
        const key = `${credentials.host}:${credentials.port}:${credentials.database}`;

        if (!this.pools.has(key)) {
            const pool = mysql.createPool({
                host: credentials.host,
                port: credentials.port || 3306,
                database: credentials.database,
                user: credentials.user,
                password: credentials.password,
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0
            });

            this.pools.set(key, pool);
        }

        return this.pools.get(key)!;
    }

    private async executeQuery(context: ExecutionContext, pool: mysql.Pool): Promise<NodeExecutionResult> {
        const query = this.getParameter<string>(context, 'query');
        const parameters = this.getParameter<any[]>(context, 'parameters', []);

        const [rows] = await pool.execute(query, parameters);

        return this.success(this.multiItemOutput(rows as any[]));
    }

    private async insert(context: ExecutionContext, pool: mysql.Pool): Promise<NodeExecutionResult> {
        const table = this.getParameter<string>(context, 'table');
        const data = this.getParameter<any>(context, 'data');

        const keys = Object.keys(data);
        const values = Object.values(data);
        const placeholders = keys.map(() => '?').join(', ');

        const query = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;

        const [result] = await pool.execute(query, values);

        return this.success(this.singleItemOutput({
            insertId: (result as any).insertId,
            affectedRows: (result as any).affectedRows
        }));
    }

    private async update(context: ExecutionContext, pool: mysql.Pool): Promise<NodeExecutionResult> {
        const table = this.getParameter<string>(context, 'table');
        const data = this.getParameter<any>(context, 'data');
        const where = this.getParameter<string>(context, 'where');

        const keys = Object.keys(data);
        const values = Object.values(data);
        const setClause = keys.map(key => `${key} = ?`).join(', ');

        const query = `UPDATE ${table} SET ${setClause} WHERE ${where}`;

        const [result] = await pool.execute(query, values);

        return this.success(this.singleItemOutput({
            affectedRows: (result as any).affectedRows,
            changedRows: (result as any).changedRows
        }));
    }

    private async delete(context: ExecutionContext, pool: mysql.Pool): Promise<NodeExecutionResult> {
        const table = this.getParameter<string>(context, 'table');
        const where = this.getParameter<string>(context, 'where');

        const query = `DELETE FROM ${table} WHERE ${where}`;

        const [result] = await pool.execute(query);

        return this.success(this.singleItemOutput({
            affectedRows: (result as any).affectedRows
        }));
    }

    private async select(context: ExecutionContext, pool: mysql.Pool): Promise<NodeExecutionResult> {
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

        const [rows] = await pool.execute(query);

        return this.success(this.multiItemOutput(rows as any[]));
    }

    async cleanup(): Promise<void> {
        for (const [key, pool] of this.pools.entries()) {
            await pool.end();
            this.pools.delete(key);
        }
    }
}
