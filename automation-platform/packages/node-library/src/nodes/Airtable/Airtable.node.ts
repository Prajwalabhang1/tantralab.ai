/**
 * Airtable Node - Database and spreadsheet operations
 * Integration with Airtable API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class AirtableNode extends BaseNode {
    name = 'Airtable';
    type = 'airtable';
    description = 'Manage records in Airtable bases';
    version = 1;

    private baseUrl = 'https://api.airtable.com/v0';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'airtableApi');

            if (!credentials?.apiKey) {
                return this.error('Airtable API key is required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.apiKey}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'listRecords':
                    return await this.listRecords(context, headers);
                case 'getRecord':
                    return await this.getRecord(context, headers);
                case 'createRecord':
                    return await this.createRecord(context, headers);
                case 'updateRecord':
                    return await this.updateRecord(context, headers);
                case 'deleteRecord':
                    return await this.deleteRecord(context, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Airtable operation failed: ${error.response?.data?.error?.message || error.message}`);
        }
    }

    private async listRecords(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const baseId = this.getParameter<string>(context, 'baseId');
        const tableName = this.getParameter<string>(context, 'tableName');
        const maxRecords = this.getParameter<number>(context, 'maxRecords', 100);
        const view = this.getParameter<string>(context, 'view');
        const filterFormula = this.getParameter<string>(context, 'filterFormula');

        const params: any = { maxRecords };
        if (view) params.view = view;
        if (filterFormula) params.filterByFormula = filterFormula;

        const response = await axios.get(
            `${this.baseUrl}/${baseId}/${encodeURIComponent(tableName)}`,
            { headers, params }
        );

        const records = response.data.records.map((record: any) => ({
            id: record.id,
            fields: record.fields,
            createdTime: record.createdTime
        }));

        return this.success(this.multiItemOutput(records));
    }

    private async getRecord(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const baseId = this.getParameter<string>(context, 'baseId');
        const tableName = this.getParameter<string>(context, 'tableName');
        const recordId = this.getParameter<string>(context, 'recordId');

        const response = await axios.get(
            `${this.baseUrl}/${baseId}/${encodeURIComponent(tableName)}/${recordId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            id: response.data.id,
            fields: response.data.fields,
            createdTime: response.data.createdTime
        }));
    }

    private async createRecord(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const baseId = this.getParameter<string>(context, 'baseId');
        const tableName = this.getParameter<string>(context, 'tableName');
        const fields = this.getParameter<any>(context, 'fields');

        const response = await axios.post(
            `${this.baseUrl}/${baseId}/${encodeURIComponent(tableName)}`,
            { fields },
            { headers }
        );

        return this.success(this.singleItemOutput({
            id: response.data.id,
            fields: response.data.fields,
            createdTime: response.data.createdTime
        }));
    }

    private async updateRecord(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const baseId = this.getParameter<string>(context, 'baseId');
        const tableName = this.getParameter<string>(context, 'tableName');
        const recordId = this.getParameter<string>(context, 'recordId');
        const fields = this.getParameter<any>(context, 'fields');

        const response = await axios.patch(
            `${this.baseUrl}/${baseId}/${encodeURIComponent(tableName)}/${recordId}`,
            { fields },
            { headers }
        );

        return this.success(this.singleItemOutput({
            id: response.data.id,
            fields: response.data.fields,
            updated: true
        }));
    }

    private async deleteRecord(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const baseId = this.getParameter<string>(context, 'baseId');
        const tableName = this.getParameter<string>(context, 'tableName');
        const recordId = this.getParameter<string>(context, 'recordId');

        const response = await axios.delete(
            `${this.baseUrl}/${baseId}/${encodeURIComponent(tableName)}/${recordId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            id: response.data.id,
            deleted: response.data.deleted
        }));
    }
}
