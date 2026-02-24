/**
 * OneDrive Node - Microsoft cloud storage
 * Integration with Microsoft Graph API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class OneDriveNode extends BaseNode {
    name = 'OneDrive';
    type = 'onedrive';
    description = 'Upload and manage files in OneDrive';
    version = 1;

    private baseUrl = 'https://graph.microsoft.com/v1.0';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'microsoftOAuth2');

            if (!credentials?.accessToken) {
                return this.error('Microsoft OAuth2 access token is required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.accessToken}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'uploadFile':
                    return await this.uploadFile(context, headers);
                case 'downloadFile':
                    return await this.downloadFile(context, headers);
                case 'listFiles':
                    return await this.listFiles(context, headers);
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
            return this.error(`OneDrive operation failed: ${error.response?.data?.error?.message || error.message}`);
        }
    }

    private async uploadFile(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const fileName = this.getParameter<string>(context, 'fileName');
        const content = this.getParameter<string>(context, 'content');
        const path = this.getParameter<string>(context, 'path', '/');

        const uploadHeaders = { ...headers, 'Content-Type': 'text/plain' };

        const response = await axios.put(
            `${this.baseUrl}/me/drive/root:${path}/${fileName}:/content`,
            content,
            { headers: uploadHeaders }
        );

        return this.success(this.singleItemOutput({
            fileId: response.data.id,
            name: response.data.name,
            webUrl: response.data.webUrl,
            size: response.data.size
        }));
    }

    private async downloadFile(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const fileId = this.getParameter<string>(context, 'fileId');

        const response = await axios.get(
            `${this.baseUrl}/me/drive/items/${fileId}/content`,
            { headers, responseType: 'arraybuffer' }
        );

        const content = Buffer.from(response.data).toString('base64');

        return this.success(this.singleItemOutput({
            fileId,
            content
        }));
    }

    private async listFiles(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const folderId = this.getParameter<string>(context, 'folderId', 'root');

        const response = await axios.get(
            `${this.baseUrl}/me/drive/items/${folderId}/children`,
            { headers }
        );

        const files = response.data.value.map((file: any) => ({
            id: file.id,
            name: file.name,
            size: file.size,
            webUrl: file.webUrl,
            createdDateTime: file.createdDateTime,
            isFolder: !!file.folder
        }));

        return this.success(this.multiItemOutput(files));
    }

    private async createFolder(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const folderName = this.getParameter<string>(context, 'folderName');
        const parentId = this.getParameter<string>(context, 'parentId', 'root');

        const response = await axios.post(
            `${this.baseUrl}/me/drive/items/${parentId}/children`,
            {
                name: folderName,
                folder: {},
                '@microsoft.graph.conflictBehavior': 'rename'
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            folderId: response.data.id,
            name: response.data.name,
            webUrl: response.data.webUrl
        }));
    }

    private async deleteFile(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const fileId = this.getParameter<string>(context, 'fileId');

        await axios.delete(
            `${this.baseUrl}/me/drive/items/${fileId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            fileId,
            deleted: true
        }));
    }

    private async shareFile(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const fileId = this.getParameter<string>(context, 'fileId');
        const type = this.getParameter<string>(context, 'type', 'view'); // view or edit

        const response = await axios.post(
            `${this.baseUrl}/me/drive/items/${fileId}/createLink`,
            {
                type,
                scope: 'anonymous'
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            fileId,
            shareLink: response.data.link.webUrl
        }));
    }
}
