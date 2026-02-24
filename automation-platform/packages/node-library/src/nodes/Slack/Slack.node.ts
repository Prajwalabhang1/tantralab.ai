/**
 * Slack Node - Send messages, manage channels, users
 * Integration with Slack Web API
 */

import { WebClient } from '@slack/web-api';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class SlackNode extends BaseNode {
    name = 'Slack';
    type = 'slack';
    description = 'Send messages and interact with Slack';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'slackApi');

            if (!credentials?.token) {
                return this.error('Slack API token is required');
            }

            const client = new WebClient(credentials.token);

            switch (operation) {
                case 'sendMessage':
                    return await this.sendMessage(context, client);
                case 'sendDirectMessage':
                    return await this.sendDirectMessage(context, client);
                case 'createChannel':
                    return await this.createChannel(context, client);
                case 'listChannels':
                    return await this.listChannels(context, client);
                case 'listUsers':
                    return await this.listUsers(context, client);
                case 'updateMessage':
                    return await this.updateMessage(context, client);
                case 'addReaction':
                    return await this.addReaction(context, client);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Slack operation failed: ${error.message}`);
        }
    }

    private async sendMessage(context: ExecutionContext, client: WebClient): Promise<NodeExecutionResult> {
        const channel = this.getParameter<string>(context, 'channel');
        const text = this.getParameter<string>(context, 'text');
        const blocks = this.getParameter<any[]>(context, 'blocks', []);
        const attachments = this.getParameter<any[]>(context, 'attachments', []);
        const threadTs = this.getParameter<string>(context, 'threadTs');

        const result = await client.chat.postMessage({
            channel,
            text,
            blocks: blocks.length > 0 ? blocks : undefined,
            attachments: attachments.length > 0 ? attachments : undefined,
            thread_ts: threadTs
        });

        return this.success(this.singleItemOutput({
            messageId: result.ts,
            channel: result.channel,
            text,
            success: result.ok
        }));
    }

    private async sendDirectMessage(context: ExecutionContext, client: WebClient): Promise<NodeExecutionResult> {
        const userId = this.getParameter<string>(context, 'userId');
        const text = this.getParameter<string>(context, 'text');

        // Open DM channel
        const conversation = await client.conversations.open({
            users: userId
        });

        if (!conversation.channel?.id) {
            return this.error('Failed to open DM channel');
        }

        // Send message
        const result = await client.chat.postMessage({
            channel: conversation.channel.id,
            text
        });

        return this.success(this.singleItemOutput({
            messageId: result.ts,
            channel: conversation.channel.id,
            text,
            success: result.ok
        }));
    }

    private async createChannel(context: ExecutionContext, client: WebClient): Promise<NodeExecutionResult> {
        const name = this.getParameter<string>(context, 'channelName');
        const isPrivate = this.getParameter<boolean>(context, 'isPrivate', false);

        const result = await client.conversations.create({
            name,
            is_private: isPrivate
        });

        return this.success(this.singleItemOutput({
            channelId: result.channel?.id,
            channelName: result.channel?.name,
            created: result.ok
        }));
    }

    private async listChannels(context: ExecutionContext, client: WebClient): Promise<NodeExecutionResult> {
        const types = this.getParameter<string>(context, 'types', 'public_channel,private_channel');
        const limit = this.getParameter<number>(context, 'limit', 100);

        const result = await client.conversations.list({
            types,
            limit
        });

        const channels = result.channels?.map(channel => ({
            id: channel.id,
            name: channel.name,
            isPrivate: channel.is_private,
            memberCount: channel.num_members,
            topic: channel.topic?.value,
            purpose: channel.purpose?.value
        })) || [];

        return this.success(this.multiItemOutput(channels));
    }

    private async listUsers(context: ExecutionContext, client: WebClient): Promise<NodeExecutionResult> {
        const limit = this.getParameter<number>(context, 'limit', 100);

        const result = await client.users.list({
            limit
        });

        const users = result.members?.map(user => ({
            id: user.id,
            name: user.name,
            realName: user.real_name,
            email: user.profile?.email,
            isBot: user.is_bot,
            isAdmin: user.is_admin,
            timezone: user.tz
        })) || [];

        return this.success(this.multiItemOutput(users));
    }

    private async updateMessage(context: ExecutionContext, client: WebClient): Promise<NodeExecutionResult> {
        const channel = this.getParameter<string>(context, 'channel');
        const ts = this.getParameter<string>(context, 'messageTs');
        const text = this.getParameter<string>(context, 'text');

        const result = await client.chat.update({
            channel,
            ts,
            text
        });

        return this.success(this.singleItemOutput({
            messageId: result.ts,
            channel: result.channel,
            updated: result.ok
        }));
    }

    private async addReaction(context: ExecutionContext, client: WebClient): Promise<NodeExecutionResult> {
        const channel = this.getParameter<string>(context, 'channel');
        const timestamp = this.getParameter<string>(context, 'timestamp');
        const emoji = this.getParameter<string>(context, 'emoji');

        const result = await client.reactions.add({
            channel,
            timestamp,
            name: emoji.replace(/:/g, '') // Remove colons if present
        });

        return this.success(this.singleItemOutput({
            success: result.ok
        }));
    }
}
