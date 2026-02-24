/**
 * Google Drive Node - Upload, download, and manage files
 * Integration with Google Drive API
 */

import { google } from 'googleapis';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class GoogleDriveNode extends BaseNode {
    name = 'Google Drive';
    type = 'googleDrive';
    description = 'Upload, download, and manage files in Google Drive';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'googleOAuth2');

            if (!credentials) {
                return this.error('Google OAuth2 credentials required');
            }

            const auth = new google.auth.OAuth2();
            auth.setCredentials({
                access_token: credentials.accessToken,
                refresh_token: credentials.refreshToken
            });

            const drive = google.drive({ version: 'v3', auth });

            switch (operation) {
                case 'uploadFile':
                    return await this.uploadFile(context, drive);
                case 'downloadFile':
                    return await this.downloadFile(context, drive);
                case 'listFiles':
                    return await this.listFiles(context, drive);
                case 'searchFiles':
                    return await this.searchFiles(context, drive);
                case 'createFolder':
                    return await this.createFolder(context, drive);
                case 'deleteFile':
                    return await this.deleteFile(context, drive);
                case 'shareFile':
                    return await this.shareFile(context, drive);
                case 'copyFile':
                    return await this.copyFile(context, drive);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Google Drive operation failed: ${error.message}`);
        }
    }

    private async uploadFile(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const name = this.getParameter<string>(context, 'fileName');
        const mimeType = this.getParameter<string>(context, 'mimeType');
        const content = this.getParameter<string>(context, 'content');
        const folderId = this.getParameter<string>(context, 'folderId');

        const fileMetadata: any = { name };
        if (folderId) {
            fileMetadata.parents = [folderId];
        }

        const media = {
            mimeType,
            body: Buffer.from(content)
        };

        const result = await drive.files.create({
            requestBody: fileMetadata,
            media,
            fields: 'id, name, mimeType, webViewLink'
        });

        return this.success(this.singleItemOutput({
            fileId: result.data.id,
            fileName: result.data.name,
            mimeType: result.data.mimeType,
            webViewLink: result.data.webViewLink
        }));
    }

    private async downloadFile(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const fileId = this.getParameter<string>(context, 'fileId');

        const result = await drive.files.get({
            fileId,
            alt: 'media'
        }, { responseType: 'stream' });

        // Convert stream to buffer
        const chunks: any[] = [];
        for await (const chunk of result.data) {
            chunks.push(chunk);
        }
        const content = Buffer.concat(chunks).toString('base64');

        return this.success(this.singleItemOutput({
            fileId,
            content
        }));
    }

    private async listFiles(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const pageSize = this.getParameter<number>(context, 'pageSize', 10);
        const folderId = this.getParameter<string>(context, 'folderId');

        const query = folderId ? `'${folderId}' in parents and trashed=false` : 'trashed=false';

        const result = await drive.files.list({
            pageSize,
            q: query,
            fields: 'files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink)'
        });

        const files = result.data.files?.map((file: any) => ({
            id: file.id,
            name: file.name,
            mimeType: file.mimeType,
            size: file.size,
            createdTime: file.createdTime,
            modifiedTime: file.modifiedTime,
            webViewLink: file.webViewLink
        })) || [];

        return this.success(this.multiItemOutput(files));
    }

    private async searchFiles(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const query = this.getParameter<string>(context, 'query');
        const pageSize = this.getParameter<number>(context, 'pageSize', 10);

        const result = await drive.files.list({
            pageSize,
            q: query,
            fields: 'files(id, name, mimeType, webViewLink)'
        });

        const files = result.data.files?.map((file: any) => ({
            id: file.id,
            name: file.name,
            mimeType: file.mimeType,
            webViewLink: file.webViewLink
        })) || [];

        return this.success(this.multiItemOutput(files));
    }

    private async createFolder(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const folderName = this.getParameter<string>(context, 'folderName');
        const parentId = this.getParameter<string>(context, 'parentId');

        const fileMetadata: any = {
            name: folderName,
            mimeType: 'application/vnd.google-apps.folder'
        };

        if (parentId) {
            fileMetadata.parents = [parentId];
        }

        const result = await drive.files.create({
            requestBody: fileMetadata,
            fields: 'id, name, webViewLink'
        });

        return this.success(this.singleItemOutput({
            folderId: result.data.id,
            folderName: result.data.name,
            webViewLink: result.data.webViewLink
        }));
    }

    private async deleteFile(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const fileId = this.getParameter<string>(context, 'fileId');

        await drive.files.delete({ fileId });

        return this.success(this.singleItemOutput({
            fileId,
            deleted: true
        }));
    }

    private async shareFile(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const fileId = this.getParameter<string>(context, 'fileId');
        const email = this.getParameter<string>(context, 'email');
        const role = this.getParameter<string>(context, 'role', 'reader'); // reader, writer, commenter

        const result = await drive.permissions.create({
            fileId,
            requestBody: {
                type: 'user',
                role,
                emailAddress: email
            },
            fields: 'id'
        });

        return this.success(this.singleItemOutput({
            fileId,
            permissionId: result.data.id,
            sharedWith: email,
            role
        }));
    }

    private async copyFile(context: ExecutionContext, drive: any): Promise<NodeExecutionResult> {
        const fileId = this.getParameter<string>(context, 'fileId');
        const newName = this.getParameter<string>(context, 'newName');

        const result = await drive.files.copy({
            fileId,
            requestBody: {
                name: newName
            },
            fields: 'id, name, webViewLink'
        });

        return this.success(this.singleItemOutput({
            fileId: result.data.id,
            fileName: result.data.name,
            webViewLink: result.data.webViewLink
        }));
    }
}
