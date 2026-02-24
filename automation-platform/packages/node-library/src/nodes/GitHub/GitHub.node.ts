/**
 * GitHub Node - Repository and issue management
 * Integration with GitHub API
 */

import { Octokit } from '@octokit/rest';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class GitHubNode extends BaseNode {
    name = 'GitHub';
    type = 'github';
    description = 'Manage repositories, issues, and pull requests on GitHub';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'githubOAuth2');

            if (!credentials?.accessToken) {
                return this.error('GitHub access token is required');
            }

            const octokit = new Octokit({ auth: credentials.accessToken });

            switch (operation) {
                case 'createIssue':
                    return await this.createIssue(context, octokit);
                case 'getIssue':
                    return await this.getIssue(context, octokit);
                case 'listIssues':
                    return await this.listIssues(context, octokit);
                case 'createPullRequest':
                    return await this.createPullRequest(context, octokit);
                case 'listRepositories':
                    return await this.listRepositories(context, octokit);
                case 'createRepository':
                    return await this.createRepository(context, octokit);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`GitHub operation failed: ${error.message}`);
        }
    }

    private async createIssue(context: ExecutionContext, octokit: Octokit): Promise<NodeExecutionResult> {
        const owner = this.getParameter<string>(context, 'owner');
        const repo = this.getParameter<string>(context, 'repo');
        const title = this.getParameter<string>(context, 'title');
        const body = this.getParameter<string>(context, 'body');
        const labels = this.getParameter<string[]>(context, 'labels', []);

        const response = await octokit.issues.create({
            owner,
            repo,
            title,
            body,
            labels
        });

        return this.success(this.singleItemOutput({
            issueNumber: response.data.number,
            url: response.data.html_url,
            state: response.data.state
        }));
    }

    private async getIssue(context: ExecutionContext, octokit: Octokit): Promise<NodeExecutionResult> {
        const owner = this.getParameter<string>(context, 'owner');
        const repo = this.getParameter<string>(context, 'repo');
        const issueNumber = this.getParameter<number>(context, 'issueNumber');

        const response = await octokit.issues.get({
            owner,
            repo,
            issue_number: issueNumber
        });

        return this.success(this.singleItemOutput({
            issueNumber: response.data.number,
            title: response.data.title,
            body: response.data.body,
            state: response.data.state,
            labels: response.data.labels,
            createdAt: response.data.created_at
        }));
    }

    private async listIssues(context: ExecutionContext, octokit: Octokit): Promise<NodeExecutionResult> {
        const owner = this.getParameter<string>(context, 'owner');
        const repo = this.getParameter<string>(context, 'repo');
        const state = this.getParameter<string>(context, 'state', 'open');
        const perPage = this.getParameter<number>(context, 'perPage', 30);

        const response = await octokit.issues.listForRepo({
            owner,
            repo,
            state: state as any,
            per_page: perPage
        });

        const issues = response.data.map(issue => ({
            issueNumber: issue.number,
            title: issue.title,
            state: issue.state,
            labels: issue.labels,
            createdAt: issue.created_at
        }));

        return this.success(this.multiItemOutput(issues));
    }

    private async createPullRequest(context: ExecutionContext, octokit: Octokit): Promise<NodeExecutionResult> {
        const owner = this.getParameter<string>(context, 'owner');
        const repo = this.getParameter<string>(context, 'repo');
        const title = this.getParameter<string>(context, 'title');
        const head = this.getParameter<string>(context, 'head'); // branch
        const base = this.getParameter<string>(context, 'base'); // target branch
        const body = this.getParameter<string>(context, 'body');

        const response = await octokit.pulls.create({
            owner,
            repo,
            title,
            head,
            base,
            body
        });

        return this.success(this.singleItemOutput({
            prNumber: response.data.number,
            url: response.data.html_url,
            state: response.data.state
        }));
    }

    private async listRepositories(context: ExecutionContext, octokit: Octokit): Promise<NodeExecutionResult> {
        const perPage = this.getParameter<number>(context, 'perPage', 30);

        const response = await octokit.repos.listForAuthenticatedUser({
            per_page: perPage,
            sort: 'updated'
        });

        const repos = response.data.map(repo => ({
            id: repo.id,
            name: repo.name,
            fullName: repo.full_name,
            private: repo.private,
            url: repo.html_url,
            language: repo.language,
            stars: repo.stargazers_count
        }));

        return this.success(this.multiItemOutput(repos));
    }

    private async createRepository(context: ExecutionContext, octokit: Octokit): Promise<NodeExecutionResult> {
        const name = this.getParameter<string>(context, 'name');
        const description = this.getParameter<string>(context, 'description');
        const isPrivate = this.getParameter<boolean>(context, 'private', false);

        const response = await octokit.repos.createForAuthenticatedUser({
            name,
            description,
            private: isPrivate
        });

        return this.success(this.singleItemOutput({
            id: response.data.id,
            name: response.data.name,
            url: response.data.html_url,
            private: response.data.private
        }));
    }
}
