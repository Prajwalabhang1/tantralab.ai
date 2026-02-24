/**
 * SendGrid Node - Email delivery service
 * Integration with SendGrid API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class SendGridNode extends BaseNode {
    name = 'SendGrid';
    type = 'sendgrid';
    description = 'Send emails via SendGrid';
    version = 1;

    private baseUrl = 'https://api.sendgrid.com/v3';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'sendgridApi');

            if (!credentials?.apiKey) {
                return this.error('SendGrid API key is required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.apiKey}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'sendEmail':
                    return await this.sendEmail(context, headers);
                case 'sendTemplate':
                    return await this.sendTemplate(context, headers);
                case 'addContact':
                    return await this.addContact(context, headers);
                case 'listContacts':
                    return await this.listContacts(context, headers);
                case 'getEmailStats':
                    return await this.getEmailStats(context, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`SendGrid operation failed: ${error.response?.data?.errors?.[0]?.message || error.message}`);
        }
    }

    private async sendEmail(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const from = this.getParameter<string>(context, 'from');
        const to = this.getParameter<string>(context, 'to');
        const subject = this.getParameter<string>(context, 'subject');
        const text = this.getParameter<string>(context, 'text');
        const html = this.getParameter<string>(context, 'html');
        const cc = this.getParameter<string>(context, 'cc');
        const bcc = this.getParameter<string>(context, 'bcc');

        const personalizations: any[] = [{
            to: [{ email: to }]
        }];

        if (cc) {
            personalizations[0].cc = [{ email: cc }];
        }

        if (bcc) {
            personalizations[0].bcc = [{ email: bcc }];
        }

        const content: any[] = [];
        if (text) content.push({ type: 'text/plain', value: text });
        if (html) content.push({ type: 'text/html', value: html });

        const response = await axios.post(
            `${this.baseUrl}/mail/send`,
            {
                personalizations,
                from: { email: from },
                subject,
                content
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            sent: true,
            statusCode: response.status,
            messageId: response.headers['x-message-id']
        }));
    }

    private async sendTemplate(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const from = this.getParameter<string>(context, 'from');
        const to = this.getParameter<string>(context, 'to');
        const templateId = this.getParameter<string>(context, 'templateId');
        const dynamicData = this.getParameter<any>(context, 'dynamicData', {});

        const response = await axios.post(
            `${this.baseUrl}/mail/send`,
            {
                personalizations: [{
                    to: [{ email: to }],
                    dynamic_template_data: dynamicData
                }],
                from: { email: from },
                template_id: templateId
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            sent: true,
            statusCode: response.status,
            templateId
        }));
    }

    private async addContact(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const email = this.getParameter<string>(context, 'email');
        const firstName = this.getParameter<string>(context, 'firstName');
        const lastName = this.getParameter<string>(context, 'lastName');
        const customFields = this.getParameter<any>(context, 'customFields', {});

        const contact: any = {
            email,
            first_name: firstName,
            last_name: lastName,
            ...customFields
        };

        const response = await axios.put(
            `${this.baseUrl}/marketing/contacts`,
            { contacts: [contact] },
            { headers }
        );

        return this.success(this.singleItemOutput({
            added: true,
            jobId: response.data.job_id
        }));
    }

    private async listContacts(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const pageSize = this.getParameter<number>(context, 'pageSize', 100);

        const response = await axios.post(
            `${this.baseUrl}/marketing/contacts/search`,
            { page_size: pageSize },
            { headers }
        );

        const contacts = response.data.result?.map((contact: any) => ({
            id: contact.id,
            email: contact.email,
            firstName: contact.first_name,
            lastName: contact.last_name,
            createdAt: contact.created_at
        })) || [];

        return this.success(this.multiItemOutput(contacts));
    }

    private async getEmailStats(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const startDate = this.getParameter<string>(context, 'startDate');
        const endDate = this.getParameter<string>(context, 'endDate');

        const response = await axios.get(
            `${this.baseUrl}/stats`,
            {
                headers,
                params: {
                    start_date: startDate,
                    end_date: endDate,
                    aggregated_by: 'day'
                }
            }
        );

        return this.success(this.multiItemOutput(response.data));
    }
}
