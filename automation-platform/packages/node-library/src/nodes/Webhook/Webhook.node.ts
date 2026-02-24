/**
 * Webhook Node - Receive HTTP webhooks
 * Trigger workflows via HTTP endpoints
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class WebhookNode extends BaseNode {
    name = 'Webhook';
    type = 'webhook';
    description = 'Receive HTTP webhooks as triggers';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            // Get parameters
            const path = this.getParameter<string>(context, 'path', '/webhook');
            const method = this.getParameter<string>(context, 'method', 'POST');
            const responseData = this.getParameter<any>(context, 'responseData', { received: true });

            // In a real implementation, this would:
            // 1. Register the webhook endpoint with Express
            // 2. Store webhook configuration in database
            // 3. Return webhook URL to user

            // For now, we'll simulate receiving webhook data
            const webhookData = {
                path,
                method,
                headers: {},
                body: context.inputData || {},
                query: {},
                timestamp: new Date().toISOString(),
            };

            return this.success(this.singleItemOutput(webhookData));

        } catch (error: any) {
            return this.error(`Webhook execution failed: ${error.message}`);
        }
    }

    /**
     * Get webhook URL (would be implemented with actual server)
     */
    getWebhookUrl(workflowId: string, nodeId: string): string {
        return `/api/webhooks/${workflowId}/${nodeId}`;
    }
}
