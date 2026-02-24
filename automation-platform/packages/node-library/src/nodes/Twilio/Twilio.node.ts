/**
 * Twilio Node - SMS and voice communication
 * Integration with Twilio API
 */

import twilio from 'twilio';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class TwilioNode extends BaseNode {
    name = 'Twilio';
    type = 'twilio';
    description = 'Send SMS and make voice calls with Twilio';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'twilioApi');

            if (!credentials?.accountSid || !credentials?.authToken) {
                return this.error('Twilio credentials are required');
            }

            const client = twilio(credentials.accountSid, credentials.authToken);

            switch (operation) {
                case 'sendSMS':
                    return await this.sendSMS(context, client);
                case 'makeCall':
                    return await this.makeCall(context, client);
                case 'listMessages':
                    return await this.listMessages(context, client);
                case 'getMessage':
                    return await this.getMessage(context, client);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Twilio operation failed: ${error.message}`);
        }
    }

    private async sendSMS(context: ExecutionContext, client: any): Promise<NodeExecutionResult> {
        const from = this.getParameter<string>(context, 'from');
        const to = this.getParameter<string>(context, 'to');
        const body = this.getParameter<string>(context, 'body');

        const message = await client.messages.create({
            from,
            to,
            body
        });

        return this.success(this.singleItemOutput({
            messageSid: message.sid,
            status: message.status,
            to: message.to,
            from: message.from,
            body: message.body,
            dateCreated: message.dateCreated
        }));
    }

    private async makeCall(context: ExecutionContext, client: any): Promise<NodeExecutionResult> {
        const from = this.getParameter<string>(context, 'from');
        const to = this.getParameter<string>(context, 'to');
        const url = this.getParameter<string>(context, 'url'); // TwiML instructions URL

        const call = await client.calls.create({
            from,
            to,
            url
        });

        return this.success(this.singleItemOutput({
            callSid: call.sid,
            status: call.status,
            to: call.to,
            from: call.from,
            dateCreated: call.dateCreated
        }));
    }

    private async listMessages(context: ExecutionContext, client: any): Promise<NodeExecutionResult> {
        const limit = this.getParameter<number>(context, 'limit', 20);
        const to = this.getParameter<string>(context, 'to');
        const from = this.getParameter<string>(context, 'from');

        const options: any = { limit };
        if (to) options.to = to;
        if (from) options.from = from;

        const messages = await client.messages.list(options);

        const items = messages.map((message: any) => ({
            messageSid: message.sid,
            status: message.status,
            to: message.to,
            from: message.from,
            body: message.body,
            dateCreated: message.dateCreated
        }));

        return this.success(this.multiItemOutput(items));
    }

    private async getMessage(context: ExecutionContext, client: any): Promise<NodeExecutionResult> {
        const messageSid = this.getParameter<string>(context, 'messageSid');

        const message = await client.messages(messageSid).fetch();

        return this.success(this.singleItemOutput({
            messageSid: message.sid,
            status: message.status,
            to: message.to,
            from: message.from,
            body: message.body,
            dateCreated: message.dateCreated,
            dateSent: message.dateSent
        }));
    }
}
