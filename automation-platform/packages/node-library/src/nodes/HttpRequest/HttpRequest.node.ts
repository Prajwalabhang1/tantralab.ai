/**
 * HTTP Request Node - Make HTTP API calls
 * Production-grade implementation with axios
 */

import axios, { AxiosRequestConfig, Method } from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class HttpRequestNode extends BaseNode {
    name = 'HTTP Request';
    type = 'httpRequest';
    description = 'Make HTTP requests to external APIs';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            // Get parameters
            const url = this.getParameter<string>(context, 'url');
            const method = this.getParameter<Method>(context, 'method', 'GET');
            const headers = this.getParameter<Record<string, string>>(context, 'headers', {});
            const body = this.getParameter<any>(context, 'body');
            const timeout = this.getParameter<number>(context, 'timeout', 30000);

            // Validate URL
            if (!url) {
                return this.error('URL parameter is required');
            }

            // Build request config
            const config: AxiosRequestConfig = {
                method,
                url,
                headers,
                timeout,
            };

            // Add body for POST/PUT/PATCH requests
            if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) && body) {
                config.data = body;
            }

            // Make request
            const response = await axios(config);

            // Return response data
            return this.success(this.singleItemOutput({
                statusCode: response.status,
                headers: response.headers,
                body: response.data,
            }));

        } catch (error: any) {
            if (error.response) {
                // Server responded with error status
                return this.error(
                    `HTTP ${error.response.status}: ${error.response.statusText}`,
                );
            } else if (error.request) {
                // Request made but no response
                return this.error('No response from server - check network connection');
            } else {
                // Other error
                return this.error(`Request failed: ${error.message}`);
            }
        }
    }
}
