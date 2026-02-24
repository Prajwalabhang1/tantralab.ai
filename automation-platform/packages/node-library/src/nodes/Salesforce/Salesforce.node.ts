/**
 * Salesforce Node - CRM operations
 * Integration with Salesforce API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class SalesforceNode extends BaseNode {
    name = 'Salesforce';
    type = 'salesforce';
    description = 'Manage leads, accounts, and opportunities in Salesforce';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'salesforceOAuth2');

            if (!credentials?.instanceUrl || !credentials?.accessToken) {
                return this.error('Salesforce credentials are required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.accessToken}`,
                'Content-Type': 'application/json'
            };

            const baseUrl = `${credentials.instanceUrl}/services/data/v58.0`;

            switch (operation) {
                case 'createLead':
                    return await this.createLead(context, baseUrl, headers);
                case 'updateLead':
                    return await this.updateLead(context, baseUrl, headers);
                case 'getLead':
                    return await this.getLead(context, baseUrl, headers);
                case 'queryRecords':
                    return await this.queryRecords(context, baseUrl, headers);
                case 'createAccount':
                    return await this.createAccount(context, baseUrl, headers);
                case 'createOpportunity':
                    return await this.createOpportunity(context, baseUrl, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Salesforce operation failed: ${error.response?.data?.[0]?.message || error.message}`);
        }
    }

    private async createLead(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const firstName = this.getParameter<string>(context, 'firstName');
        const lastName = this.getParameter<string>(context, 'lastName');
        const company = this.getParameter<string>(context, 'company');
        const email = this.getParameter<string>(context, 'email');

        const response = await axios.post(
            `${baseUrl}/sobjects/Lead`,
            { FirstName: firstName, LastName: lastName, Company: company, Email: email },
            { headers }
        );

        return this.success(this.singleItemOutput({
            leadId: response.data.id,
            success: response.data.success
        }));
    }

    private async updateLead(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const leadId = this.getParameter<string>(context, 'leadId');
        const updates = this.getParameter<any>(context, 'updates');

        await axios.patch(
            `${baseUrl}/sobjects/Lead/${leadId}`,
            updates,
            { headers }
        );

        return this.success(this.singleItemOutput({
            leadId,
            updated: true
        }));
    }

    private async getLead(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const leadId = this.getParameter<string>(context, 'leadId');

        const response = await axios.get(
            `${baseUrl}/sobjects/Lead/${leadId}`,
            { headers }
        );

        return this.success(this.singleItemOutput(response.data));
    }

    private async queryRecords(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const query = this.getParameter<string>(context, 'query');

        const response = await axios.get(
            `${baseUrl}/query`,
            {
                headers,
                params: { q: query }
            }
        );

        return this.success(this.multiItemOutput(response.data.records));
    }

    private async createAccount(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const name = this.getParameter<string>(context, 'name');
        const website = this.getParameter<string>(context, 'website');
        const phone = this.getParameter<string>(context, 'phone');

        const response = await axios.post(
            `${baseUrl}/sobjects/Account`,
            { Name: name, Website: website, Phone: phone },
            { headers }
        );

        return this.success(this.singleItemOutput({
            accountId: response.data.id,
            success: response.data.success
        }));
    }

    private async createOpportunity(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const name = this.getParameter<string>(context, 'name');
        const amount = this.getParameter<number>(context, 'amount');
        const closeDate = this.getParameter<string>(context, 'closeDate');
        const stageName = this.getParameter<string>(context, 'stageName');

        const response = await axios.post(
            `${baseUrl}/sobjects/Opportunity`,
            { Name: name, Amount: amount, CloseDate: closeDate, StageName: stageName },
            { headers }
        );

        return this.success(this.singleItemOutput({
            opportunityId: response.data.id,
            success: response.data.success
        }));
    }
}
