/**
 * Gmail Node - Send emails, read inbox, manage labels
 * Integration with Gmail API
 */

import { google } from 'googleapis';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class GmailNode extends BaseNode {
    name = 'Gmail';
    type = 'gmail';
    description = 'Send and manage emails with Gmail';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'googleOAuth2');

            if (!credentials) {
                return this.error('Google OAuth2 credentials required');
            }

            const auth = new google.auth.OAuth2();
            auth.setCredentials({
                access_token: credentials.accessToken,
                refresh_token: credentials.refreshToken
            });

            const gmail = google.gmail({ version: 'v1', auth });

            switch (operation) {
                case 'sendEmail':
                    return await this.sendEmail(context, gmail);
                case 'getEmail':
                    return await this.getEmail(context, gmail);
                case 'listEmails':
                    return await this.listEmails(context, gmail);
                case 'searchEmails':
                    return await this.searchEmails(context, gmail);
                case 'createLabel':
                    return await this.createLabel(context, gmail);
                case 'addLabel':
                    return await this.addLabel(context, gmail);
                case 'markAsRead':
                    return await this.markAsRead(context, gmail);
                case 'deleteEmail':
                    return await this.deleteEmail(context, gmail);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Gmail operation failed: ${error.message}`);
        }
    }

    private async sendEmail(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const to = this.getParameter<string>(context, 'to');
        const subject = this.getParameter<string>(context, 'subject');
        const body = this.getParameter<string>(context, 'body');
        const cc = this.getParameter<string>(context, 'cc', '');
        const bcc = this.getParameter<string>(context, 'bcc', '');
        const attachments = this.getParameter<any[]>(context, 'attachments', []);

        // Create email message
        const message = [
            `To: ${to}`,
            cc ? `Cc: ${cc}` : '',
            bcc ? `Bcc: ${bcc}` : '',
            `Subject: ${subject}`,
            '',
            body
        ].filter(Boolean).join('\n');

        // Encode to base64
        const encodedMessage = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

        const result = await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: encodedMessage
            }
        });

        return this.success(this.singleItemOutput({
            messageId: result.data.id,
            threadId: result.data.threadId,
            sent: true
        }));
    }

    private async getEmail(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const messageId = this.getParameter<string>(context, 'messageId');

        const result = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'full'
        });

        const message = result.data;
        const headers = message.payload.headers;

        const email = {
            id: message.id,
            threadId: message.threadId,
            subject: headers.find((h: any) => h.name === 'Subject')?.value,
            from: headers.find((h: any) => h.name === 'From')?.value,
            to: headers.find((h: any) => h.name === 'To')?.value,
            date: headers.find((h: any) => h.name === 'Date')?.value,
            body: this.extractEmailBody(message.payload),
            labelIds: message.labelIds
        };

        return this.success(this.singleItemOutput(email));
    }

    private async listEmails(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const maxResults = this.getParameter<number>(context, 'maxResults', 10);
        const labelIds = this.getParameter<string[]>(context, 'labelIds', ['INBOX']);

        const result = await gmail.users.messages.list({
            userId: 'me',
            maxResults,
            labelIds
        });

        const messages = result.data.messages || [];

        // Get full details for each message
        const emails = await Promise.all(
            messages.map(async (msg: any) => {
                const details = await gmail.users.messages.get({
                    userId: 'me',
                    id: msg.id,
                    format: 'metadata',
                    metadataHeaders: ['Subject', 'From', 'Date']
                });

                const headers = details.data.payload.headers;
                return {
                    id: msg.id,
                    threadId: msg.threadId,
                    subject: headers.find((h: any) => h.name === 'Subject')?.value,
                    from: headers.find((h: any) => h.name === 'From')?.value,
                    date: headers.find((h: any) => h.name === 'Date')?.value
                };
            })
        );

        return this.success(this.multiItemOutput(emails));
    }

    private async searchEmails(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const query = this.getParameter<string>(context, 'query');
        const maxResults = this.getParameter<number>(context, 'maxResults', 10);

        const result = await gmail.users.messages.list({
            userId: 'me',
            q: query,
            maxResults
        });

        const messages = result.data.messages || [];
        const emails = messages.map((msg: any) => ({
            id: msg.id,
            threadId: msg.threadId
        }));

        return this.success(this.multiItemOutput(emails));
    }

    private async createLabel(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const name = this.getParameter<string>(context, 'labelName');

        const result = await gmail.users.labels.create({
            userId: 'me',
            requestBody: {
                name,
                labelListVisibility: 'labelShow',
                messageListVisibility: 'show'
            }
        });

        return this.success(this.singleItemOutput({
            labelId: result.data.id,
            name: result.data.name
        }));
    }

    private async addLabel(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const messageId = this.getParameter<string>(context, 'messageId');
        const labelIds = this.getParameter<string[]>(context, 'labelIds');

        const result = await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: {
                addLabelIds: labelIds
            }
        });

        return this.success(this.singleItemOutput({
            messageId: result.data.id,
            labelsAdded: labelIds
        }));
    }

    private async markAsRead(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const messageId = this.getParameter<string>(context, 'messageId');

        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: {
                removeLabelIds: ['UNREAD']
            }
        });

        return this.success(this.singleItemOutput({
            messageId,
            markedAsRead: true
        }));
    }

    private async deleteEmail(context: ExecutionContext, gmail: any): Promise<NodeExecutionResult> {
        const messageId = this.getParameter<string>(context, 'messageId');

        await gmail.users.messages.delete({
            userId: 'me',
            id: messageId
        });

        return this.success(this.singleItemOutput({
            messageId,
            deleted: true
        }));
    }

    private extractEmailBody(payload: any): string {
        if (payload.body?.data) {
            return Buffer.from(payload.body.data, 'base64').toString();
        }

        if (payload.parts) {
            for (const part of payload.parts) {
                if (part.mimeType === 'text/plain' && part.body?.data) {
                    return Buffer.from(part.body.data, 'base64').toString();
                }
            }
        }

        return '';
    }
}
