/**
 * Discord Node - Send messages, manage channels and servers
 * Integration with Discord API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class DiscordNode extends BaseNode {
    name = 'Discord';
    type = 'discord';
    description = 'Send messages and interact with Discord';
    version = 1;

    private baseUrl = 'https://discord.com/api/v10';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'discordBot');

            if (!credentials?.token) {
                return this.error('Discord bot token is required');
            }

            const headers = {
                'Authorization': `Bot ${credentials.token}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'sendMessage':
                    return await this.sendMessage(context, headers);
                case 'sendEmbed':
                    return await this.sendEmbed(context, headers);
                case 'editMessage':
                    return await this.editMessage(context, headers);
                case 'deleteMessage':
                    return await this.deleteMessage(context, headers);
                case 'addReaction':
                    return await this.addReaction(context, headers);
                case 'createChannel':
                    return await this.createChannel(context, headers);
                case 'listChannels':
                    return await this.listChannels(context, headers);
                case 'sendWebhook':
                    return await this.sendWebhook(context);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Discord operation failed: ${error.response?.data?.message || error.message}`);
        }
    }

    private async sendMessage(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const channelId = this.getParameter<string>(context, 'channelId');
        const content = this.getParameter<string>(context, 'content');
        const tts = this.getParameter<boolean>(context, 'tts', false);

        const response = await axios.post(
            `${this.baseUrl}/channels/${channelId}/messages`,
            { content, tts },
            { headers }
        );

        return this.success(this.singleItemOutput({
            messageId: response.data.id,
            channelId: response.data.channel_id,
            content: response.data.content,
            timestamp: response.data.timestamp
        }));
    }

    private async sendEmbed(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const channelId = this.getParameter<string>(context, 'channelId');
        const title = this.getParameter<string>(context, 'title');
        const description = this.getParameter<string>(context, 'description');
        const color = this.getParameter<number>(context, 'color', 0x0099ff);
        const fields = this.getParameter<any[]>(context, 'fields', []);
        const footer = this.getParameter<string>(context, 'footer');
        const imageUrl = this.getParameter<string>(context, 'imageUrl');

        const embed: any = {
            title,
            description,
            color,
            fields
        };

        if (footer) {
            embed.footer = { text: footer };
        }

        if (imageUrl) {
            embed.image = { url: imageUrl };
        }

        const response = await axios.post(
            `${this.baseUrl}/channels/${channelId}/messages`,
            { embeds: [embed] },
            { headers }
        );

        return this.success(this.singleItemOutput({
            messageId: response.data.id,
            channelId: response.data.channel_id
        }));
    }

    private async editMessage(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const channelId = this.getParameter<string>(context, 'channelId');
        const messageId = this.getParameter<string>(context, 'messageId');
        const content = this.getParameter<string>(context, 'content');

        const response = await axios.patch(
            `${this.baseUrl}/channels/${channelId}/messages/${messageId}`,
            { content },
            { headers }
        );

        return this.success(this.singleItemOutput({
            messageId: response.data.id,
            edited: true
        }));
    }

    private async deleteMessage(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const channelId = this.getParameter<string>(context, 'channelId');
        const messageId = this.getParameter<string>(context, 'messageId');

        await axios.delete(
            `${this.baseUrl}/channels/${channelId}/messages/${messageId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            messageId,
            deleted: true
        }));
    }

    private async addReaction(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const channelId = this.getParameter<string>(context, 'channelId');
        const messageId = this.getParameter<string>(context, 'messageId');
        const emoji = this.getParameter<string>(context, 'emoji');

        await axios.put(
            `${this.baseUrl}/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`,
            {},
            { headers }
        );

        return this.success(this.singleItemOutput({
            messageId,
            emoji,
            added: true
        }));
    }

    private async createChannel(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const guildId = this.getParameter<string>(context, 'guildId');
        const name = this.getParameter<string>(context, 'channelName');
        const type = this.getParameter<number>(context, 'type', 0); // 0 = text, 2 = voice

        const response = await axios.post(
            `${this.baseUrl}/guilds/${guildId}/channels`,
            { name, type },
            { headers }
        );

        return this.success(this.singleItemOutput({
            channelId: response.data.id,
            channelName: response.data.name,
            type: response.data.type
        }));
    }

    private async listChannels(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const guildId = this.getParameter<string>(context, 'guildId');

        const response = await axios.get(
            `${this.baseUrl}/guilds/${guildId}/channels`,
            { headers }
        );

        const channels = response.data.map((channel: any) => ({
            id: channel.id,
            name: channel.name,
            type: channel.type,
            position: channel.position
        }));

        return this.success(this.multiItemOutput(channels));
    }

    private async sendWebhook(context: ExecutionContext): Promise<NodeExecutionResult> {
        const webhookUrl = this.getParameter<string>(context, 'webhookUrl');
        const content = this.getParameter<string>(context, 'content');
        const username = this.getParameter<string>(context, 'username');
        const avatarUrl = this.getParameter<string>(context, 'avatarUrl');

        const payload: any = { content };

        if (username) payload.username = username;
        if (avatarUrl) payload.avatar_url = avatarUrl;

        const response = await axios.post(webhookUrl, payload);

        return this.success(this.singleItemOutput({
            sent: true,
            status: response.status
        }));
    }
}
