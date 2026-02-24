/**
 * Asana Node - Task and project management
 * Integration with Asana API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class AsanaNode extends BaseNode {
    name = 'Asana';
    type = 'asana';
    description = 'Manage tasks and projects in Asana';
    version = 1;

    private baseUrl = 'https://app.asana.com/api/1.0';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'asanaApi');

            if (!credentials?.accessToken) {
                return this.error('Asana access token is required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.accessToken}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'createTask':
                    return await this.createTask(context, headers);
                case 'updateTask':
                    return await this.updateTask(context, headers);
                case 'getTask':
                    return await this.getTask(context, headers);
                case 'listTasks':
                    return await this.listTasks(context, headers);
                case 'createProject':
                    return await this.createProject(context, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Asana operation failed: ${error.response?.data?.errors?.[0]?.message || error.message}`);
        }
    }

    private async createTask(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const workspace = this.getParameter<string>(context, 'workspace');
        const name = this.getParameter<string>(context, 'name');
        const notes = this.getParameter<string>(context, 'notes');
        const projects = this.getParameter<string[]>(context, 'projects', []);

        const response = await axios.post(
            `${this.baseUrl}/tasks`,
            {
                data: {
                    workspace,
                    name,
                    notes,
                    projects
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            taskId: response.data.data.gid,
            name: response.data.data.name,
            permalink: response.data.data.permalink_url
        }));
    }

    private async updateTask(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const taskId = this.getParameter<string>(context, 'taskId');
        const updates = this.getParameter<any>(context, 'updates');

        const response = await axios.put(
            `${this.baseUrl}/tasks/${taskId}`,
            { data: updates },
            { headers }
        );

        return this.success(this.singleItemOutput({
            taskId: response.data.data.gid,
            updated: true
        }));
    }

    private async getTask(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const taskId = this.getParameter<string>(context, 'taskId');

        const response = await axios.get(
            `${this.baseUrl}/tasks/${taskId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            taskId: response.data.data.gid,
            name: response.data.data.name,
            notes: response.data.data.notes,
            completed: response.data.data.completed,
            assignee: response.data.data.assignee
        }));
    }

    private async listTasks(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const project = this.getParameter<string>(context, 'project');
        const limit = this.getParameter<number>(context, 'limit', 50);

        const response = await axios.get(
            `${this.baseUrl}/tasks`,
            {
                headers,
                params: { project, limit }
            }
        );

        const tasks = response.data.data.map((task: any) => ({
            taskId: task.gid,
            name: task.name
        }));

        return this.success(this.multiItemOutput(tasks));
    }

    private async createProject(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const workspace = this.getParameter<string>(context, 'workspace');
        const name = this.getParameter<string>(context, 'name');
        const notes = this.getParameter<string>(context, 'notes');

        const response = await axios.post(
            `${this.baseUrl}/projects`,
            {
                data: {
                    workspace,
                    name,
                    notes
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            projectId: response.data.data.gid,
            name: response.data.data.name
        }));
    }
}
