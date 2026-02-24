/**
 * Telegram Node - Send messages and manage bot
 * Integration with Telegram Bot API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class TelegramNode extends BaseNode {
    name = 'Telegram';
    type = 'telegram';
    description = 'Send messages via Telegram bot';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'telegramBot');

            if (!credentials?.botToken) {
                return this.error('Telegram bot token is required');
            }

            const baseUrl = `https://api.telegram.org/bot${credentials.botToken}`;

            switch (operation) {
                case 'sendMessage':
                    return await this.sendMessage(context, baseUrl);
                case 'sendPhoto':
                    return await this.sendPhoto(context, baseUrl);
                case 'sendDocument':
                    return await this.sendDocument(context, baseUrl);
                case 'editMessage':
                    return await this.editMessage(context, baseUrl);
                case 'deleteMessage':
                    return await this.deleteMessage(context, baseUrl);
                case 'getUpdates':
                    return await this.getUpdates(context, baseUrl);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Telegram operation failed: ${error.response?.data?.description || error.message}`);
        }
    }

    private async sendMessage(context: ExecutionContext, baseUrl: string): Promise<NodeExecutionResult> {
        const chatId = this.getParameter<string>(context, 'chatId');
        const text = this.getParameter<string>(context, 'text');
        const parseMode = this.getParameter<string>(context, 'parseMode', 'Markdown');
        const disablePreview = this.getParameter<boolean>(context, 'disablePreview', false);

        const response = await axios.post(`${baseUrl}/sendMessage`, {
            chat_id: chatId,
            text,
            parse_mode: parseMode,
            disable_web_page_preview: disablePreview
        });

        return this.success(this.singleItemOutput({
            messageId: response.data.result.message_id,
            chatId: response.data.result.chat.id,
            text: response.data.result.text,
            date: response.data.result.date
        }));
    }

    private async sendPhoto(context: ExecutionContext, baseUrl: string): Promise<NodeExecutionResult> {
        const chatId = this.getParameter<string>(context, 'chatId');
        const photo = this.getParameter<string>(context, 'photo'); // URL or file_id
        const caption = this.getParameter<string>(context, 'caption');

        const response = await axios.post(`${baseUrl}/sendPhoto`, {
            chat_id: chatId,
            photo,
            caption
        });

        return this.success(this.singleItemOutput({
            messageId: response.data.result.message_id,
            chatId: response.data.result.chat.id
        }));
    }

    private async sendDocument(context: ExecutionContext, baseUrl: string): Promise<NodeExecutionResult> {
        const chatId = this.getParameter<string>(context, 'chatId');
        const document = this.getParameter<string>(context, 'document'); // URL or file_id
        const caption = this.getParameter<string>(context, 'caption');

        const response = await axios.post(`${baseUrl}/sendDocument`, {
            chat_id: chatId,
            document,
            caption
        });

        return this.success(this.singleItemOutput({
            messageId: response.data.result.message_id,
            chatId: response.data.result.chat.id
        }));
    }

    private async editMessage(context: ExecutionContext, baseUrl: string): Promise<NodeExecutionResult> {
        const chatId = this.getParameter<string>(context, 'chatId');
        const messageId = this.getParameter<number>(context, 'messageId');
        const text = this.getParameter<string>(context, 'text');

        const response = await axios.post(`${baseUrl}/editMessageText`, {
            chat_id: chatId,
            message_id: messageId,
            text
        });

        return this.success(this.singleItemOutput({
            messageId: response.data.result.message_id,
            edited: true
        }));
    }

    private async deleteMessage(context: ExecutionContext, baseUrl: string): Promise<NodeExecutionResult> {
        const chatId = this.getParameter<string>(context, 'chatId');
        const messageId = this.getParameter<number>(context, 'messageId');

        await axios.post(`${baseUrl}/deleteMessage`, {
            chat_id: chatId,
            message_id: messageId
        });

        return this.success(this.singleItemOutput({
            messageId,
            deleted: true
        }));
    }

    private async getUpdates(context: ExecutionContext, baseUrl: string): Promise<NodeExecutionResult> {
        const limit = this.getParameter<number>(context, 'limit', 100);
        const offset = this.getParameter<number>(context, 'offset', 0);

        const response = await axios.get(`${baseUrl}/getUpdates`, {
            params: { limit, offset }
        });

        const updates = response.data.result?.map((update: any) => ({
            updateId: update.update_id,
            message: update.message,
            editedMessage: update.edited_message,
            callbackQuery: update.callback_query
        })) || [];

        return this.success(this.multiItemOutput(updates));
    }
}
