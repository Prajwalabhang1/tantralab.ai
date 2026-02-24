/**
 * Shopify Node - E-commerce operations
 * Integration with Shopify Admin API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class ShopifyNode extends BaseNode {
    name = 'Shopify';
    type = 'shopify';
    description = 'Manage products, orders, and customers in Shopify';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'shopifyApi');

            if (!credentials?.shopName || !credentials?.apiKey || !credentials?.password) {
                return this.error('Shopify credentials are required');
            }

            const baseUrl = `https://${credentials.apiKey}:${credentials.password}@${credentials.shopName}.myshopify.com/admin/api/2024-01`;
            const headers = { 'Content-Type': 'application/json' };

            switch (operation) {
                case 'createProduct':
                    return await this.createProduct(context, baseUrl, headers);
                case 'updateProduct':
                    return await this.updateProduct(context, baseUrl, headers);
                case 'getProduct':
                    return await this.getProduct(context, baseUrl, headers);
                case 'listOrders':
                    return await this.listOrders(context, baseUrl, headers);
                case 'getOrder':
                    return await this.getOrder(context, baseUrl, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Shopify operation failed: ${error.response?.data?.errors || error.message}`);
        }
    }

    private async createProduct(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const title = this.getParameter<string>(context, 'title');
        const body_html = this.getParameter<string>(context, 'description');
        const vendor = this.getParameter<string>(context, 'vendor');
        const product_type = this.getParameter<string>(context, 'productType');
        const price = this.getParameter<string>(context, 'price');

        const response = await axios.post(
            `${baseUrl}/products.json`,
            {
                product: {
                    title,
                    body_html,
                    vendor,
                    product_type,
                    variants: [{ price }]
                }
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            productId: response.data.product.id,
            title: response.data.product.title,
            handle: response.data.product.handle
        }));
    }

    private async updateProduct(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const productId = this.getParameter<string>(context, 'productId');
        const updates = this.getParameter<any>(context, 'updates');

        const response = await axios.put(
            `${baseUrl}/products/${productId}.json`,
            { product: updates },
            { headers }
        );

        return this.success(this.singleItemOutput({
            productId: response.data.product.id,
            updated: true
        }));
    }

    private async getProduct(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const productId = this.getParameter<string>(context, 'productId');

        const response = await axios.get(
            `${baseUrl}/products/${productId}.json`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            productId: response.data.product.id,
            title: response.data.product.title,
            vendor: response.data.product.vendor,
            variants: response.data.product.variants
        }));
    }

    private async listOrders(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const status = this.getParameter<string>(context, 'status', 'any');
        const limit = this.getParameter<number>(context, 'limit', 50);

        const response = await axios.get(
            `${baseUrl}/orders.json`,
            {
                headers,
                params: { status, limit }
            }
        );

        const orders = response.data.orders.map((order: any) => ({
            orderId: order.id,
            orderNumber: order.order_number,
            totalPrice: order.total_price,
            createdAt: order.created_at,
            customer: order.customer
        }));

        return this.success(this.multiItemOutput(orders));
    }

    private async getOrder(context: ExecutionContext, baseUrl: string, headers: any): Promise<NodeExecutionResult> {
        const orderId = this.getParameter<string>(context, 'orderId');

        const response = await axios.get(
            `${baseUrl}/orders/${orderId}.json`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            orderId: response.data.order.id,
            orderNumber: response.data.order.order_number,
            totalPrice: response.data.order.total_price,
            lineItems: response.data.order.line_items,
            customer: response.data.order.customer
        }));
    }
}
