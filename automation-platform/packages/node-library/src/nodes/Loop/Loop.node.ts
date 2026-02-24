/**
 * Loop Node - Iterate Over Items
 * Process array items one by one or in batches
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export interface LoopNodeConfig {
    itemsExpression: string;    // Path to array (e.g., "data.items" or "$input.results")
    batchSize?: number;         // Process N items at once (default: 1)
    continueOnError?: boolean;  // Continue if item processing fails
}

export class LoopNode extends BaseNode {
    name = 'Loop';
    type = 'loop';
    description = 'Iterate over array items';
    category = 'Logic';
    icon = '🔄';

    getDescriptor(): NodeDescriptor {
        return {
            type: this.type,
            displayName: this.name,
            description: this.description,
            icon: this.icon,
            category: this.category,
            inputs: [
                { name: 'input', type: 'main', displayName: 'Input' }
            ],
            outputs: [
                { name: 'loop', type: 'main', displayName: 'Loop Item' },
                { name: 'done', type: 'main', displayName: 'Done' }
            ],
            properties: [
                {
                    name: 'itemsExpression',
                    displayName: 'Items Expression',
                    type: 'string',
                    default: '$input',
                    placeholder: '$input.items',
                    description: 'Path to array to loop over'
                },
                {
                    name: 'batchSize',
                    displayName: 'Batch Size',
                    type: 'number',
                    default: 1,
                    description: 'Number of items to process at once'
                },
                {
                    name: 'continueOnError',
                    displayName: 'Continue On Error',
                    type: 'boolean',
                    default: false
                }
            ]
        };
    }

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const config = context.node.parameters as LoopNodeConfig;
            const itemsExpression = config.itemsExpression || '$input';
            const batchSize = config.batchSize || 1;
            const inputData = this.getInputData(context);

            if (inputData.length === 0) {
                return this.success([[], []]);
            }

            // Get the array to loop over
            const firstItem = inputData[0].json || inputData[0];
            const itemsArray = this.evaluateItemsExpression(itemsExpression, firstItem);

            if (!Array.isArray(itemsArray)) {
                throw new Error(`Items expression did not return an array: ${itemsExpression}`);
            }

            // NOTE: In a real implementation, the Loop node would work with the execution engine
            // to actually execute the "loop" output for each item and collect results.
            // For now, we'll just prepare the data structure.

            // Create loop items output (each item becomes one execution)
            const loopItems: any[] = [];
            for (let i = 0; i < itemsArray.length; i += batchSize) {
                const batch = itemsArray.slice(i, Math.min(i + batchSize, itemsArray.length));

                if (batchSize === 1) {
                    // Single item with $item and $index context
                    loopItems.push({
                        json: batch[0],
                        $item: batch[0],
                        $index: i
                    });
                } else {
                    // Batch of items
                    loopItems.push({
                        json: batch,
                        $items: batch,
                        $batchIndex: Math.floor(i / batchSize)
                    });
                }
            }

            // Done output contains summary
            const doneOutput = [{
                json: {
                    totalItems: itemsArray.length,
                    batches: Math.ceil(itemsArray.length / batchSize),
                    originalInput: firstItem
                }
            }];

            return this.success([
                loopItems,    // Output 0: Loop - one item per iteration
                doneOutput    // Output 1: Done - summary after all iterations
            ]);

        } catch (error: any) {
            return this.error(`Loop node failed: ${error.message}`);
        }
    }

    /**
     * Evaluate items expression to get array
     */
    private evaluateItemsExpression(expression: string, data: any): any[] {
        try {
            // Handle simple path references
            if (expression === '$input') {
                return Array.isArray(data) ? data : [data];
            }

            // Handle nested paths like "$input.items" or "data.results"
            if (expression.startsWith('$input.')) {
                const path = expression.substring(7); // Remove "$input."
                return this.getFieldValue(data, path);
            }

            // Handle plain paths
            return this.getFieldValue(data, expression);

        } catch (error: any) {
            throw new Error(`Failed to evaluate items expression: ${error.message}`);
        }
    }

    /**
     * Get nested field value
     */
    private getFieldValue(obj: any, path: string): any {
        if (!path) return obj;

        const parts = path.split('.');
        let current = obj;

        for (const part of parts) {
            if (current && typeof current === 'object') {
                current = current[part];
            } else {
                return undefined;
            }
        }

        return current;
    }
}

