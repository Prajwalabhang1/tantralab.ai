/**
 * AWS S3 Node - Upload, download, and manage files in S3
 * Integration with AWS S3 SDK
 */

import { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command, DeleteObjectCommand, CopyObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class AWSS3Node extends BaseNode {
    name = 'AWS S3';
    type = 'awsS3';
    description = 'Upload, download, and manage files in AWS S3';
    version = 1;

    private clients: Map<string, S3Client> = new Map();

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'aws');

            if (!credentials) {
                return this.error('AWS credentials required');
            }

            const client = this.getClient(credentials);

            switch (operation) {
                case 'uploadFile':
                    return await this.uploadFile(context, client);
                case 'downloadFile':
                    return await this.downloadFile(context, client);
                case 'listFiles':
                    return await this.listFiles(context, client);
                case 'deleteFile':
                    return await this.deleteFile(context, client);
                case 'copyFile':
                    return await this.copyFile(context, client);
                case 'getPresignedUrl':
                    return await this.getPresignedUrl(context, client);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`AWS S3 operation failed: ${error.message}`);
        }
    }

    private getClient(credentials: any): S3Client {
        const key = credentials.region || 'us-east-1';

        if (!this.clients.has(key)) {
            const client = new S3Client({
                region: credentials.region,
                credentials: {
                    accessKeyId: credentials.accessKeyId,
                    secretAccessKey: credentials.secretAccessKey
                }
            });

            this.clients.set(key, client);
        }

        return this.clients.get(key)!;
    }

    private async uploadFile(context: ExecutionContext, client: S3Client): Promise<NodeExecutionResult> {
        const bucket = this.getParameter<string>(context, 'bucket');
        const key = this.getParameter<string>(context, 'key');
        const content = this.getParameter<string>(context, 'content');
        const contentType = this.getParameter<string>(context, 'contentType', 'application/octet-stream');
        const acl = this.getParameter<string>(context, 'acl', 'private');

        const command = new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: Buffer.from(content),
            ContentType: contentType,
            ACL: acl as any
        });

        const result = await client.send(command);

        return this.success(this.singleItemOutput({
            bucket,
            key,
            etag: result.ETag,
            uploaded: true
        }));
    }

    private async downloadFile(context: ExecutionContext, client: S3Client): Promise<NodeExecutionResult> {
        const bucket = this.getParameter<string>(context, 'bucket');
        const key = this.getParameter<string>(context, 'key');

        const command = new GetObjectCommand({
            Bucket: bucket,
            Key: key
        });

        const result = await client.send(command);

        // Convert stream to buffer
        const chunks: any[] = [];
        if (result.Body) {
            for await (const chunk of result.Body as any) {
                chunks.push(chunk);
            }
        }
        const content = Buffer.concat(chunks).toString('base64');

        return this.success(this.singleItemOutput({
            bucket,
            key,
            content,
            contentType: result.ContentType,
            size: result.ContentLength
        }));
    }

    private async listFiles(context: ExecutionContext, client: S3Client): Promise<NodeExecutionResult> {
        const bucket = this.getParameter<string>(context, 'bucket');
        const prefix = this.getParameter<string>(context, 'prefix', '');
        const maxKeys = this.getParameter<number>(context, 'maxKeys', 1000);

        const command = new ListObjectsV2Command({
            Bucket: bucket,
            Prefix: prefix,
            MaxKeys: maxKeys
        });

        const result = await client.send(command);

        const files = result.Contents?.map(item => ({
            key: item.Key,
            size: item.Size,
            lastModified: item.LastModified,
            etag: item.ETag
        })) || [];

        return this.success(this.multiItemOutput(files));
    }

    private async deleteFile(context: ExecutionContext, client: S3Client): Promise<NodeExecutionResult> {
        const bucket = this.getParameter<string>(context, 'bucket');
        const key = this.getParameter<string>(context, 'key');

        const command = new DeleteObjectCommand({
            Bucket: bucket,
            Key: key
        });

        await client.send(command);

        return this.success(this.singleItemOutput({
            bucket,
            key,
            deleted: true
        }));
    }

    private async copyFile(context: ExecutionContext, client: S3Client): Promise<NodeExecutionResult> {
        const sourceBucket = this.getParameter<string>(context, 'sourceBucket');
        const sourceKey = this.getParameter<string>(context, 'sourceKey');
        const destinationBucket = this.getParameter<string>(context, 'destinationBucket');
        const destinationKey = this.getParameter<string>(context, 'destinationKey');

        const command = new CopyObjectCommand({
            CopySource: `${sourceBucket}/${sourceKey}`,
            Bucket: destinationBucket,
            Key: destinationKey
        });

        const result = await client.send(command);

        return this.success(this.singleItemOutput({
            sourceBucket,
            sourceKey,
            destinationBucket,
            destinationKey,
            copied: true
        }));
    }

    private async getPresignedUrl(context: ExecutionContext, client: S3Client): Promise<NodeExecutionResult> {
        const bucket = this.getParameter<string>(context, 'bucket');
        const key = this.getParameter<string>(context, 'key');
        const expiresIn = this.getParameter<number>(context, 'expiresIn', 3600); // Default 1 hour

        const command = new GetObjectCommand({
            Bucket: bucket,
            Key: key
        });

        const url = await getSignedUrl(client, command, { expiresIn });

        return this.success(this.singleItemOutput({
            bucket,
            key,
            url,
            expiresIn
        }));
    }

    async cleanup(): Promise<void> {
        for (const [key, client] of this.clients.entries()) {
            client.destroy();
            this.clients.delete(key);
        }
    }
}
