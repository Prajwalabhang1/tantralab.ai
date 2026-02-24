/**
 * Stripe Node - Payment processing operations
 * Integration with Stripe API
 */

import Stripe from 'stripe';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class StripeNode extends BaseNode {
    name = 'Stripe';
    type = 'stripe';
    description = 'Process payments and manage customers with Stripe';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'stripeApi');

            if (!credentials?.apiKey) {
                return this.error('Stripe API key is required');
            }

            const stripe = new Stripe(credentials.apiKey, {
                apiVersion: '2023-10-16'
            });

            switch (operation) {
                case 'createCustomer':
                    return await this.createCustomer(context, stripe);
                case 'getCustomer':
                    return await this.getCustomer(context, stripe);
                case 'createPaymentIntent':
                    return await this.createPaymentIntent(context, stripe);
                case 'createCharge':
                    return await this.createCharge(context, stripe);
                case 'createSubscription':
                    return await this.createSubscription(context, stripe);
                case 'listCharges':
                    return await this.listCharges(context, stripe);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Stripe operation failed: ${error.message}`);
        }
    }

    private async createCustomer(context: ExecutionContext, stripe: Stripe): Promise<NodeExecutionResult> {
        const email = this.getParameter<string>(context, 'email');
        const name = this.getParameter<string>(context, 'name');
        const description = this.getParameter<string>(context, 'description');

        const customer = await stripe.customers.create({
            email,
            name,
            description
        });

        return this.success(this.singleItemOutput({
            customerId: customer.id,
            email: customer.email,
            created: customer.created
        }));
    }

    private async getCustomer(context: ExecutionContext, stripe: Stripe): Promise<NodeExecutionResult> {
        const customerId = this.getParameter<string>(context, 'customerId');

        const customer = await stripe.customers.retrieve(customerId);

        return this.success(this.singleItemOutput({
            customerId: customer.id,
            email: (customer as any).email,
            name: (customer as any).name,
            created: customer.created
        }));
    }

    private async createPaymentIntent(context: ExecutionContext, stripe: Stripe): Promise<NodeExecutionResult> {
        const amount = this.getParameter<number>(context, 'amount');
        const currency = this.getParameter<string>(context, 'currency', 'usd');
        const customerId = this.getParameter<string>(context, 'customerId');

        const paymentIntent = await stripe.paymentIntents.create({
            amount,
            currency,
            customer: customerId
        });

        return this.success(this.singleItemOutput({
            paymentIntentId: paymentIntent.id,
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            status: paymentIntent.status,
            clientSecret: paymentIntent.client_secret
        }));
    }

    private async createCharge(context: ExecutionContext, stripe: Stripe): Promise<NodeExecutionResult> {
        const amount = this.getParameter<number>(context, 'amount');
        const currency = this.getParameter<string>(context, 'currency', 'usd');
        const source = this.getParameter<string>(context, 'source');
        const description = this.getParameter<string>(context, 'description');

        const charge = await stripe.charges.create({
            amount,
            currency,
            source,
            description
        });

        return this.success(this.singleItemOutput({
            chargeId: charge.id,
            amount: charge.amount,
            currency: charge.currency,
            status: charge.status,
            paid: charge.paid
        }));
    }

    private async createSubscription(context: ExecutionContext, stripe: Stripe): Promise<NodeExecutionResult> {
        const customerId = this.getParameter<string>(context, 'customerId');
        const priceId = this.getParameter<string>(context, 'priceId');

        const subscription = await stripe.subscriptions.create({
            customer: customerId,
            items: [{ price: priceId }]
        });

        return this.success(this.singleItemOutput({
            subscriptionId: subscription.id,
            status: subscription.status,
            currentPeriodEnd: subscription.current_period_end
        }));
    }

    private async listCharges(context: ExecutionContext, stripe: Stripe): Promise<NodeExecutionResult> {
        const limit = this.getParameter<number>(context, 'limit', 10);
        const customerId = this.getParameter<string>(context, 'customerId');

        const params: any = { limit };
        if (customerId) params.customer = customerId;

        const charges = await stripe.charges.list(params);

        const items = charges.data.map(charge => ({
            chargeId: charge.id,
            amount: charge.amount,
            currency: charge.currency,
            status: charge.status,
            paid: charge.paid,
            created: charge.created
        }));

        return this.success(this.multiItemOutput(items));
    }
}
