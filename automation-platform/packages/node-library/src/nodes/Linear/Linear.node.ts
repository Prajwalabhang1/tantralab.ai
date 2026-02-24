/**
 * Linear Node - Issue tracking and project management
 * Integration with Linear GraphQL API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class LinearNode extends BaseNode {
    name = 'Linear';
    type = 'linear';
    description = 'Manage issues and projects in Linear';
    version = 1;

    private baseUrl = 'https://api.linear.app/graphql';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'linearApi');

            if (!credentials?.apiKey) {
                return this.error('Linear API key is required');
            }

            const headers = {
                'Authorization': credentials.apiKey,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'createIssue':
                    return await this.createIssue(context, headers);
                case 'updateIssue':
                    return await this.updateIssue(context, headers);
                case 'getIssue':
                    return await this.getIssue(context, headers);
                case 'listIssues':
                    return await this.listIssues(context, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Linear operation failed: ${error.response?.data?.errors?.[0]?.message || error.message}`);
        }
    }

    private async createIssue(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const teamId = this.getParameter<string>(context, 'teamId');
        const title = this.getParameter<string>(context, 'title');
        const description = this.getParameter<string>(context, 'description');
        const priority = this.getParameter<number>(context, 'priority', 0);

        const query = `
            mutation IssueCreate($input: IssueCreateInput!) {
                issueCreate(input: $input) {
                    success
                    issue {
                        id
                        title
                        url
                    }
                }
            }
        `;

        const response = await axios.post(
            this.baseUrl,
            {
                query,
                variables: {
                    input: { teamId, title, description, priority }
                }
            },
            { headers }
        );

        const issue = response.data.data.issueCreate.issue;

        return this.success(this.singleItemOutput({
            issueId: issue.id,
            title: issue.title,
            url: issue.url
        }));
    }

    private async updateIssue(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const issueId = this.getParameter<string>(context, 'issueId');
        const updates = this.getParameter<any>(context, 'updates');

        const query = `
            mutation IssueUpdate($id: String!, $input: IssueUpdateInput!) {
                issueUpdate(id: $id, input: $input) {
                    success
                }
            }
        `;

        await axios.post(
            this.baseUrl,
            {
                query,
                variables: { id: issueId, input: updates }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            issueId,
            updated: true
        }));
    }

    private async getIssue(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const issueId = this.getParameter<string>(context, 'issueId');

        const query = `
            query Issue($id: String!) {
                issue(id: $id) {
                    id
                    title
                    description
                    priority
                    state { name }
                    assignee { name }
                }
            }
        `;

        const response = await axios.post(
            this.baseUrl,
            {
                query,
                variables: { id: issueId }
            },
            { headers }
        );

        return this.success(this.singleItemOutput(response.data.data.issue));
    }

    private async listIssues(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const teamId = this.getParameter<string>(context, 'teamId');
        const first = this.getParameter<number>(context, 'first', 50);

        const query = `
            query Issues($teamId: String!, $first: Int!) {
                issues(filter: { team: { id: { eq: $teamId } } }, first: $first) {
                    nodes {
                        id
                        title
                        priority
                        state { name }
                    }
                }
            }
        `;

        const response = await axios.post(
            this.baseUrl,
            {
                query,
                variables: { teamId, first }
            },
            { headers }
        );

        return this.success(this.multiItemOutput(response.data.data.issues.nodes));
    }
}
