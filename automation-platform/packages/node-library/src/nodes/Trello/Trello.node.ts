/**
 * Trello Node - Board and card management
 * Integration with Trello API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class TrelloNode extends BaseNode {
    name = 'Trello';
    type = 'trello';
    description = 'Manage boards, lists, and cards in Trello';
    version = 1;

    private baseUrl = 'https://api.trello.com/1';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'trelloApi');

            if (!credentials?.apiKey || !credentials?.apiToken) {
                return this.error('Trello API key and token are required');
            }

            const auth = `key=${credentials.apiKey}&token=${credentials.apiToken}`;

            switch (operation) {
                case 'createCard':
                    return await this.createCard(context, auth);
                case 'updateCard':
                    return await this.updateCard(context, auth);
                case 'getCard':
                    return await this.getCard(context, auth);
                case 'listCards':
                    return await this.listCards(context, auth);
                case 'createList':
                    return await this.createList(context, auth);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Trello operation failed: ${error.response?.data || error.message}`);
        }
    }

    private async createCard(context: ExecutionContext, auth: string): Promise<NodeExecutionResult> {
        const listId = this.getParameter<string>(context, 'listId');
        const name = this.getParameter<string>(context, 'name');
        const desc = this.getParameter<string>(context, 'description');
        const labels = this.getParameter<string>(context, 'labels');

        const response = await axios.post(
            `${this.baseUrl}/cards?${auth}`,
            { idList: listId, name, desc, idLabels: labels }
        );

        return this.success(this.singleItemOutput({
            cardId: response.data.id,
            name: response.data.name,
            url: response.data.url
        }));
    }

    private async updateCard(context: ExecutionContext, auth: string): Promise<NodeExecutionResult> {
        const cardId = this.getParameter<string>(context, 'cardId');
        const name = this.getParameter<string>(context, 'name');
        const desc = this.getParameter<string>(context, 'description');

        const response = await axios.put(
            `${this.baseUrl}/cards/${cardId}?${auth}`,
            { name, desc }
        );

        return this.success(this.singleItemOutput({
            cardId: response.data.id,
            updated: true
        }));
    }

    private async getCard(context: ExecutionContext, auth: string): Promise<NodeExecutionResult> {
        const cardId = this.getParameter<string>(context, 'cardId');

        const response = await axios.get(
            `${this.baseUrl}/cards/${cardId}?${auth}`
        );

        return this.success(this.singleItemOutput({
            cardId: response.data.id,
            name: response.data.name,
            description: response.data.desc,
            url: response.data.url,
            labels: response.data.labels
        }));
    }

    private async listCards(context: ExecutionContext, auth: string): Promise<NodeExecutionResult> {
        const listId = this.getParameter<string>(context, 'listId');

        const response = await axios.get(
            `${this.baseUrl}/lists/${listId}/cards?${auth}`
        );

        const cards = response.data.map((card: any) => ({
            cardId: card.id,
            name: card.name,
            description: card.desc,
            url: card.url
        }));

        return this.success(this.multiItemOutput(cards));
    }

    private async createList(context: ExecutionContext, auth: string): Promise<NodeExecutionResult> {
        const boardId = this.getParameter<string>(context, 'boardId');
        const name = this.getParameter<string>(context, 'name');

        const response = await axios.post(
            `${this.baseUrl}/lists?${auth}`,
            { idBoard: boardId, name }
        );

        return this.success(this.singleItemOutput({
            listId: response.data.id,
            name: response.data.name
        }));
    }
}
