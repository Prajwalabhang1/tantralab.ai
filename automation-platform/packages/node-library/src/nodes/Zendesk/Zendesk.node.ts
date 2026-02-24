/**
 * Zendesk Node - Customer support operations
 * Integration with Zendesk API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class ZendeskNode extends BaseNode {
    name = 'Zendesk';
    type = 'zendesk';
    description = 'Manage tickets and users in Zendesk';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'zendeskApi');

            if (!credentials?.subdomain || !credentials?.email || !credentials?.apiToken) {
                return this.error('Zendesk credentials are required');
            }

            const baseUrl = `https://${credentials.subdomain}.zendesk.com/api/v2`;
            const auth = Buffer.from(`${credentials.email}/token:${credentials.apiToken}`).toString('base64');
            const headers = {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'createTicket':
                    return await this.createTicket(context, baseUrl, headers);
                case 'updateTicket':
                    return await this.updateTicket(context, baseUrl, headers);
                case 'getTicket':
                    return await this.getTicket(context, baseUrl, headers);
                case 'listTickets':
                    return await this.listTickets(context, baseUrl, headers);
                case 'addComment':
                    return await this.addComment(context, baseUrl, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Zendesk operation failed: ${error.response?.data?.error || error.message}`);
        }
    }

    private async createTicket(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const subject = this.getParameter<string>(context, 'subject');
        const description = this.getParameter<string>(context, 'description');
        const priority = this.getParameter<string>(context, 'priority', 'normal');
        const requesterEmail = this.getParameter<string>(context, 'requesterEmail');

        const response = await axios.post(
            `${baseUrl}/tickets.json`,
            {
                ticket: {
                    subject,
                    comment: { body: description },
                    priority,
                    requester: { email: requesterEmail }
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            ticketId: response.data.ticket.id,
            url: response.data.ticket.url,
            status: response.data.ticket.status
        }));
    }

    private async updateTicket(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const ticketId = this.getParameter<string>(context, 'ticketId');
        const updates = this.getParameter<any>(context, 'updates');

        const response = await axios.put(
            `${baseUrl}/tickets/${ticketId}.json`,
            { ticket: updates },
            { headers }
        );

        return this.success(this.singleItemOutput({
            ticketId: response.data.ticket.id,
            updated: true
        }));
    }

    private async getTicket(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const ticketId = this.getParameter<string>(context, 'ticketId');

        const response = await axios.get(
            `${baseUrl}/tickets/${ticketId}.json`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            ticketId: response.data.ticket.id,
            subject: response.data.ticket.subject,
            description: response.data.ticket.description,
            status: response.data.ticket.status,
            priority: response.data.ticket.priority
        }));
    }

    private async listTickets(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const perPage = this.getParameter<number>(context, 'perPage', 100);

        const response = await axios.get(
            `${baseUrl}/tickets.json`,
            {
                headers,
                params: { per_page: perPage }
            }
        );

        const tickets = response.data.tickets.map((ticket: any) => ({
            ticketId: ticket.id,
            subject: ticket.subject,
            status: ticket.status,
            priority: ticket.priority
        }));

        return this.success(this.multiItemOutput(tickets));
    }

    private async addComment(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const ticketId = this.getParameter<string>(context, 'ticketId');
        const comment = this.getParameter<string>(context, 'comment');
        const isPublic = this.getParameter<boolean>(context, 'public', true);

        const response = await axios.put(
            `${baseUrl}/tickets/${ticketId}.json`,
            {
                ticket: {
                    comment: {
                        body: comment,
                        public: isPublic
                    }
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            ticketId: response.data.ticket.id,
            commentAdded: true
        }));
    }
}
