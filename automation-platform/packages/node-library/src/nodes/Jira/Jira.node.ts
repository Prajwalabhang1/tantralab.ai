/**
 * Jira Node - Project management and issue tracking
 * Integration with Jira API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class JiraNode extends BaseNode {
    name = 'Jira';
    type = 'jira';
    description = 'Manage issues and projects in Jira';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'jiraApi');

            if (!credentials?.domain || !credentials?.email || !credentials?.apiToken) {
                return this.error('Jira credentials are required');
            }

            const baseUrl = `https://${credentials.domain}.atlassian.net/rest/api/3`;
            const auth = Buffer.from(`${credentials.email}:${credentials.apiToken}`).toString('base64');
            const headers = {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'createIssue':
                    return await this.createIssue(context, baseUrl, headers);
                case 'updateIssue':
                    return await this.updateIssue(context, baseUrl, headers);
                case 'getIssue':
                    return await this.getIssue(context, baseUrl, headers);
                case 'searchIssues':
                    return await this.searchIssues(context, baseUrl, headers);
                case 'addComment':
                    return await this.addComment(context, baseUrl, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Jira operation failed: ${error.response?.data?.errorMessages?.[0] || error.message}`);
        }
    }

    private async createIssue(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const projectKey = this.getParameter<string>(context, 'projectKey');
        const summary = this.getParameter<string>(context, 'summary');
        const description = this.getParameter<string>(context, 'description');
        const issueType = this.getParameter<string>(context, 'issueType', 'Task');

        const response = await axios.post(
            `${baseUrl}/issue`,
            {
                fields: {
                    project: { key: projectKey },
                    summary,
                    description: {
                        type: 'doc',
                        version: 1,
                        content: [{
                            type: 'paragraph',
                            content: [{ type: 'text', text: description }]
                        }]
                    },
                    issuetype: { name: issueType }
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            issueId: response.data.id,
            issueKey: response.data.key,
            url: `https://${this.getParameter(context, 'domain')}.atlassian.net/browse/${response.data.key}`
        }));
    }

    private async updateIssue(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const issueKey = this.getParameter<string>(context, 'issueKey');
        const fields = this.getParameter<any>(context, 'fields');

        await axios.put(
            `${baseUrl}/issue/${issueKey}`,
            { fields },
            { headers }
        );

        return this.success(this.singleItemOutput({
            issueKey,
            updated: true
        }));
    }

    private async getIssue(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const issueKey = this.getParameter<string>(context, 'issueKey');

        const response = await axios.get(
            `${baseUrl}/issue/${issueKey}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            issueId: response.data.id,
            issueKey: response.data.key,
            summary: response.data.fields.summary,
            status: response.data.fields.status.name,
            assignee: response.data.fields.assignee?.displayName
        }));
    }

    private async searchIssues(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const jql = this.getParameter<string>(context, 'jql');
        const maxResults = this.getParameter<number>(context, 'maxResults', 50);

        const response = await axios.post(
            `${baseUrl}/search`,
            { jql, maxResults },
            { headers }
        );

        const issues = response.data.issues.map((issue: any) => ({
            issueId: issue.id,
            issueKey: issue.key,
            summary: issue.fields.summary,
            status: issue.fields.status.name
        }));

        return this.success(this.multiItemOutput(issues));
    }

    private async addComment(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const issueKey = this.getParameter<string>(context, 'issueKey');
        const comment = this.getParameter<string>(context, 'comment');

        const response = await axios.post(
            `${baseUrl}/issue/${issueKey}/comment`,
            {
                body: {
                    type: 'doc',
                    version: 1,
                    content: [{
                        type: 'paragraph',
                        content: [{ type: 'text', text: comment }]
                    }]
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            commentId: response.data.id,
            issueKey,
            added: true
        }));
    }
}
