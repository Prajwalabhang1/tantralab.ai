/**
 * Notion Node - Manage pages, databases, and blocks
 * Integration with Notion API
 */

import { Client } from '@notionhq/client';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class NotionNode extends BaseNode {
    name = 'Notion';
    type = 'notion';
    description = 'Manage Notion pages and databases';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'notionApi');

            if (!credentials?.apiKey) {
                return this.error('Notion API key is required');
            }

            const notion = new Client({ auth: credentials.apiKey });

            switch (operation) {
                case 'createPage':
                    return await this.createPage(context, notion);
                case 'updatePage':
                    return await this.updatePage(context, notion);
                case 'getPage':
                    return await this.getPage(context, notion);
                case 'queryDatabase':
                    return await this.queryDatabase(context, notion);
                case 'createDatabase':
                    return await this.createDatabase(context, notion);
                case 'appendBlock':
                    return await this.appendBlock(context, notion);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Notion operation failed: ${error.message}`);
        }
    }

    private async createPage(context: ExecutionContext, notion: Client): Promise<NodeExecutionResult> {
        const parentId = this.getParameter<string>(context, 'parentId');
        const title = this.getParameter<string>(context, 'title');
        const content = this.getParameter<string>(context, 'content');

        const response = await notion.pages.create({
            parent: {
                type: 'page_id',
                page_id: parentId
            },
            properties: {
                title: {
                    title: [{ text: { content: title } }]
                }
            },
            children: content ? [{
                object: 'block',
                type: 'paragraph',
                paragraph: {
                    rich_text: [{ text: { content } }]
                }
            }] : []
        });

        return this.success(this.singleItemOutput({
            pageId: response.id,
            url: (response as any).url,
            created: true
        }));
    }

    private async updatePage(context: ExecutionContext, notion: Client): Promise<NodeExecutionResult> {
        const pageId = this.getParameter<string>(context, 'pageId');
        const title = this.getParameter<string>(context, 'title');
        const properties = this.getParameter<any>(context, 'properties', {});

        if (title) {
            properties.title = {
                title: [{ text: { content: title } }]
            };
        }

        const response = await notion.pages.update({
            page_id: pageId,
            properties
        });

        return this.success(this.singleItemOutput({
            pageId: response.id,
            updated: true
        }));
    }

    private async getPage(context: ExecutionContext, notion: Client): Promise<NodeExecutionResult> {
        const pageId = this.getParameter<string>(context, 'pageId');

        const response = await notion.pages.retrieve({ page_id: pageId });

        return this.success(this.singleItemOutput({
            pageId: response.id,
            properties: response.properties,
            createdTime: response.created_time,
            lastEditedTime: response.last_edited_time
        }));
    }

    private async queryDatabase(context: ExecutionContext, notion: Client): Promise<NodeExecutionResult> {
        const databaseId = this.getParameter<string>(context, 'databaseId');
        const filter = this.getParameter<any>(context, 'filter');
        const sorts = this.getParameter<any[]>(context, 'sorts', []);
        const pageSize = this.getParameter<number>(context, 'pageSize', 100);

        const query: any = {
            database_id: databaseId,
            page_size: pageSize
        };

        if (filter) query.filter = filter;
        if (sorts.length > 0) query.sorts = sorts;

        const response = await notion.databases.query(query);

        const results = response.results.map((page: any) => ({
            pageId: page.id,
            properties: page.properties,
            createdTime: page.created_time,
            lastEditedTime: page.last_edited_time
        }));

        return this.success(this.multiItemOutput(results));
    }

    private async createDatabase(context: ExecutionContext, notion: Client): Promise<NodeExecutionResult> {
        const parentId = this.getParameter<string>(context, 'parentId');
        const title = this.getParameter<string>(context, 'title');
        const properties = this.getParameter<any>(context, 'properties');

        const response = await notion.databases.create({
            parent: {
                type: 'page_id',
                page_id: parentId
            },
            title: [{ text: { content: title } }],
            properties
        });

        return this.success(this.singleItemOutput({
            databaseId: response.id,
            url: (response as any).url,
            created: true
        }));
    }

    private async appendBlock(context: ExecutionContext, notion: Client): Promise<NodeExecutionResult> {
        const pageId = this.getParameter<string>(context, 'pageId');
        const content = this.getParameter<string>(context, 'content');
        const type = this.getParameter<string>(context, 'type', 'paragraph');

        const block: any = {
            object: 'block',
            type,
            [type]: {
                rich_text: [{ text: { content } }]
            }
        };

        const response = await notion.blocks.children.append({
            block_id: pageId,
            children: [block]
        });

        return this.success(this.singleItemOutput({
            blockId: (response.results[0] as any).id,
            appended: true
        }));
    }
}
