/**
 * Dropbox Node - Cloud file storage operations
 * Integration with Dropbox API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class DropboxNode extends BaseNode {
    name = 'Dropbox';
    type = 'dropbox';
    description = 'Upload, download, and manage files in Dropbox';
    version = 1;

    private apiUrl = 'https://api.dropboxapi.com/2';
    private contentUrl = 'https://content.dropboxapi.com/2';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'dropboxOAuth2');

            if (!credentials?.accessToken) {
                return this.error('Dropbox access token is required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.accessToken}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'uploadFile':
                    return await this.uploadFile(context, credentials.accessToken);
                case 'downloadFile':
                    return await this.downloadFile(context, credentials.accessToken);
                case 'listFolder':
                    return await this.listFolder(context, headers);
                case 'createFolder':
                    return await this.createFolder(context, headers);
                case 'deleteFile':
                    return await this.deleteFile(context, headers);
                case 'shareFile':
                    return await this.shareFile(context, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Dropbox operation failed: ${error.response?.data?.error_summary || error.message}`);
        }
    }

    private async uploadFile(context: ExecutionContext, accessToken: string): Promise<NodeExecutionResult> {
        const path = this.getParameter<string>(context, 'path');
        const content = this.getParameter<string>(context, 'content');
        const mode = this.getParameter<string>(context, 'mode', 'add'); // add, overwrite

        const response = await axios.post(
            `${this.contentUrl}/files/upload`,
            Buffer.from(content),
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/octet-stream',
                    'Dropbox-API-Arg': JSON.stringify({
                        path,
                        mode,
                        autorename: false
                    })
                }
            }
        );

        return this.success(this.singleItemOutput({
            id: response.data.id,
            name: response.data.name,
            path: response.data.path_display,
            size: response.data.size
        }));
    }

    private async downloadFile(context: ExecutionContext, accessToken: string): Promise<NodeExecutionResult> {
        const path = this.getParameter<string>(context, 'path');

        const response = await axios.post(
            `${this.contentUrl}/files/download`,
            null,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Dropbox-API-Arg': JSON.stringify({ path })
                },
                responseType: 'arraybuffer'
            }
        );

        const content = Buffer.from(response.data).toString('base64');

        return this.success(this.singleItemOutput({
            path,
            content,
            size: response.data.length
        }));
    }

    private async listFolder(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const path = this.getParameter<string>(context, 'path', '');
        const recursive = this.getParameter<boolean>(context, 'recursive', false);

        const response = await axios.post(
            `${this.apiUrl}/files/list_folder`,
            {
                path,
                recursive
            },
            { headers }
        );

        const files = response.data.entries.map((entry: any) => ({
            id: entry.id,
            name: entry.name,
            path: entry.path_display,
            type: entry['.tag'],
            size: entry.size,
            modifiedTime: entry.server_modified
        }));

        return this.success(this.multiItemOutput(files));
    }

    private async createFolder(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const path = this.getParameter<string>(context, 'path');

        const response = await axios.post(
            `${this.apiUrl}/files/create_folder_v2`,
            { path },
            { headers }
        );

        return this.success(this.singleItemOutput({
            id: response.data.metadata.id,
            name: response.data.metadata.name,
            path: response.data.metadata.path_display
        }));
    }

    private async deleteFile(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const path = this.getParameter<string>(context, 'path');

        const response = await axios.post(
            `${this.apiUrl}/files/delete_v2`,
            { path },
            { headers }
        );

        return this.success(this.singleItemOutput({
            path: response.data.metadata.path_display,
            deleted: true
        }));
    }

    private async shareFile(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const path = this.getParameter<string>(context, 'path');

        const response = await axios.post(
            `${this.apiUrl}/sharing/create_shared_link_with_settings`,
            { path },
            { headers }
        );

        return this.success(this.singleItemOutput({
            url: response.data.url,
            path: response.data.path_lower
        }));
    }
}
