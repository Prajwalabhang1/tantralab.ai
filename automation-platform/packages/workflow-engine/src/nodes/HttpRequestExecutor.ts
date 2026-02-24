/**
 * HTTP Request Node Executor
 * Real implementation of HTTP node (not mock)
 */

import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import {
    INodeExecutionData,
    IWorkflowNode,
    IExecuteContext,
} from '../types/execution.types';

export class HttpRequestExecutor {
    async execute(
        node: IWorkflowNode,
        inputItems: INodeExecutionData[],
        context: IExecuteContext
    ): Promise<{ data: INodeExecutionData[][] }> {
        const results: INodeExecutionData[] = [];
        const params = node.data.parameters;

        // Process each input item
        for (let i = 0; i < inputItems.length; i++) {
            const item = inputItems[i];

            try {
                // Build request configuration
                const config: AxiosRequestConfig = {
                    method: this.resolveParameter(params.method, item, 'GET'),
                    url: this.resolveParameter(params.url, item),
                    headers: this.buildHeaders(params, item),
                    timeout: params.timeout || 30000,
                };

                // Add request body for POST/PUT/PATCH
                if (['POST', 'PUT', 'PATCH'].includes(config.method!.toUpperCase())) {
                    config.data = this.buildRequestBody(params, item);
                }

                // Add query parameters
                if (params.queryParameters) {
                    config.params = this.buildQueryParams(params.queryParameters, item);
                }

                // Apply authentication from credentials
                if (context.credentials) {
                    this.applyAuthentication(config, context.credentials);
                }

                // Make HTTP request
                const response = await axios(config);

                // Store response data
                results.push({
                    json: this.formatResponse(response, params.responseFormat),
                    binary: response.headers['content-type']?.includes('application/octet-stream')
                        ? { data: { data: response.data, mimeType: response.headers['content-type'] } }
                        : undefined,
                });
            } catch (error: any) {
                // Handle errors based on continueOnFail setting
                if (params.continueOnFail) {
                    results.push({
                        json: {
                            error: error.message,
                            statusCode: error.response?.status,
                            statusText: error.response?.statusText,
                        },
                    });
                } else {
                    throw new Error(`HTTP Request failed: ${error.message}`);
                }
            }
        }

        return { data: [results] };
    }

    /**
     * Resolve parameter value (supports expressions)
     */
    private resolveParameter(value: any, item: INodeExecutionData, defaultValue?: any): any {
        if (typeof value === 'string' && value.startsWith('={{') && value.endsWith('}}')) {
            // Simple expression evaluation (will be enhanced with real expression engine)
            const expr = value.slice(3, -2).trim();
            return this.evaluateExpression(expr, item);
        }
        return value || defaultValue;
    }

    /**
     * Simple expression evaluator (placeholder)
     */
    private evaluateExpression(expr: string, item: INodeExecutionData): any {
        // Replace $json with item data
        if (expr.startsWith('$json.')) {
            const path = expr.substring(6);
            return this.getNestedValue(item.json, path);
        }
        return expr;
    }

    /**
     * Get nested value from object using dot notation
     */
    private getNestedValue(obj: any, path: string): any {
        return path.split('.').reduce((current, key) => current?.[key], obj);
    }

    /**
     * Build HTTP headers
     */
    private buildHeaders(params: any, item: INodeExecutionData): Record<string, string> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
        };

        if (params.headers) {
            params.headers.forEach((header: any) => {
                headers[header.name] = this.resolveParameter(header.value, item);
            });
        }

        return headers;
    }

    /**
     * Build request body
     */
    private buildRequestBody(params: any, item: INodeExecutionData): any {
        const bodyType = params.bodyContentType || 'json';

        switch (bodyType) {
            case 'json':
                if (params.jsonBody) {
                    return this.resolveParameter(params.jsonBody, item);
                }
                return params.sendBody ? item.json : {};

            case 'raw':
                return this.resolveParameter(params.rawBody, item, '');

            case 'form':
                const formData: Record<string, any> = {};
                if (params.formParameters) {
                    params.formParameters.forEach((param: any) => {
                        formData[param.name] = this.resolveParameter(param.value, item);
                    });
                }
                return formData;

            default:
                return item.json;
        }
    }

    /**
     * Build query parameters
     */
    private buildQueryParams(queryParams: any[], item: INodeExecutionData): Record<string, string> {
        const params: Record<string, string> = {};

        queryParams.forEach((param: any) => {
            params[param.name] = this.resolveParameter(param.value, item);
        });

        return params;
    }

    /**
     * Apply authentication to request
     */
    private applyAuthentication(config: AxiosRequestConfig, credentials: Record<string, any>): void {
        const authType = credentials.type;

        switch (authType) {
            case 'basic':
                config.auth = {
                    username: credentials.username,
                    password: credentials.password,
                };
                break;

            case 'bearer':
            case 'oauth2':
                config.headers = {
                    ...config.headers,
                    Authorization: `Bearer ${credentials.accessToken || credentials.token}`,
                };
                break;

            case 'apiKey':
                if (credentials.placement === 'header') {
                    config.headers = {
                        ...config.headers,
                        [credentials.keyName]: credentials.value,
                    };
                } else if (credentials.placement === 'query') {
                    config.params = {
                        ...config.params,
                        [credentials.keyName]: credentials.value,
                    };
                }
                break;

            case 'headerAuth':
                config.headers = {
                    ...config.headers,
                    [credentials.name]: credentials.value,
                };
                break;
        }
    }

    /**
     * Format response based on settings
     */
    private formatResponse(response: AxiosResponse, format: string = 'json'): any {
        switch (format) {
            case 'json':
                return response.data;

            case 'full':
                return {
                    body: response.data,
                    headers: response.headers,
                    statusCode: response.status,
                    statusMessage: response.statusText,
                };

            case 'string':
                return { data: String(response.data) };

            default:
                return response.data;
        }
    }
}
