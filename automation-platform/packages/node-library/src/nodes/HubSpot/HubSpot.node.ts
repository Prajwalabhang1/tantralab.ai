/**
 * HubSpot Node - CRM operations
 * Integration with HubSpot API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class HubSpotNode extends BaseNode {
    name = 'HubSpot';
    type = 'hubspot';
    description = 'Manage contacts, companies, and deals in HubSpot';
    version = 1;

    private baseUrl = 'https://api.hubapi.com';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'hubspotApi');

            if (!credentials?.apiKey) {
                return this.error('HubSpot API key is required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.apiKey}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'createContact':
                    return await this.createContact(context, headers);
                case 'updateContact':
                    return await this.updateContact(context, headers);
                case 'getContact':
                    return await this.getContact(context, headers);
                case 'searchContacts':
                    return await this.searchContacts(context, headers);
                case 'createDeal':
                    return await this.createDeal(context, headers);
                case 'updateDeal':
                    return await this.updateDeal(context, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`HubSpot operation failed: ${error.response?.data?.message || error.message}`);
        }
    }

    private async createContact(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const email = this.getParameter<string>(context, 'email');
        const firstName = this.getParameter<string>(context, 'firstName');
        const lastName = this.getParameter<string>(context, 'lastName');
        const company = this.getParameter<string>(context, 'company');

        const response = await axios.post(
            `${this.baseUrl}/crm/v3/objects/contacts`,
            {
                properties: {
                    email,
                    firstname: firstName,
                    lastname: lastName,
                    company
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            contactId: response.data.id,
            email: response.data.properties.email,
            createdAt: response.data.createdAt
        }));
    }

    private async updateContact(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const contactId = this.getParameter<string>(context, 'contactId');
        const properties = this.getParameter<any>(context, 'properties');

        const response = await axios.patch(
            `${this.baseUrl}/crm/v3/objects/contacts/${contactId}`,
            { properties },
            { headers }
        );

        return this.success(this.singleItemOutput({
            contactId: response.data.id,
            updated: true
        }));
    }

    private async getContact(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const contactId = this.getParameter<string>(context, 'contactId');

        const response = await axios.get(
            `${this.baseUrl}/crm/v3/objects/contacts/${contactId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            contactId: response.data.id,
            properties: response.data.properties,
            createdAt: response.data.createdAt
        }));
    }

    private async searchContacts(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const filterProperty = this.getParameter<string>(context, 'filterProperty');
        const filterValue = this.getParameter<string>(context, 'filterValue');

        const response = await axios.post(
            `${this.baseUrl}/crm/v3/objects/contacts/search`,
            {
                filterGroups: [{
                    filters: [{
                        propertyName: filterProperty,
                        operator: 'EQ',
                        value: filterValue
                    }]
                }]
            },
            { headers }
        );

        const contacts = response.data.results.map((contact: any) => ({
            contactId: contact.id,
            properties: contact.properties
        }));

        return this.success(this.multiItemOutput(contacts));
    }

    private async createDeal(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const dealName = this.getParameter<string>(context, 'dealName');
        const amount = this.getParameter<number>(context, 'amount');
        const stage = this.getParameter<string>(context, 'stage');

        const response = await axios.post(
            `${this.baseUrl}/crm/v3/objects/deals`,
            {
                properties: {
                    dealname: dealName,
                    amount: amount.toString(),
                    dealstage: stage
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            dealId: response.data.id,
            dealName: response.data.properties.dealname,
            createdAt: response.data.createdAt
        }));
    }

    private async updateDeal(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const dealId = this.getParameter<string>(context, 'dealId');
        const properties = this.getParameter<any>(context, 'properties');

        const response = await axios.patch(
            `${this.baseUrl}/crm/v3/objects/deals/${dealId}`,
            { properties },
            { headers }
        );

        return this.success(this.singleItemOutput({
            dealId: response.data.id,
            updated: true
        }));
    }
}
