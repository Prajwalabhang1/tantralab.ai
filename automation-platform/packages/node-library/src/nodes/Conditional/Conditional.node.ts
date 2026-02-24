/**
 * Conditional Node - If/Then logic for workflows
 * Routes data based on conditions
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class ConditionalNode extends BaseNode {
    name = 'If';
    type = 'conditional';
    description = 'Route workflow based on conditions';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            // Get parameters
            const field = this.getParameter<string>(context, 'field');
            const operator = this.getParameter<string>(context, 'operator', 'equals');
            const value = this.getParameter<any>(context, 'value');

            // Get input data
            const inputData = this.getInputData(context);

            // Evaluate condition for each item
            const results: any[] = [];

            for (const item of inputData) {
                const itemData = item.json || item;
                const fieldValue = this.getFieldValue(itemData, field);
                const matches = this.evaluateCondition(fieldValue, operator, value);

                if (matches) {
                    results.push(item);
                }
            }

            return this.success([results.map(r => ({ json: r }))]);

        } catch (error: any) {
            return this.error(`Conditional evaluation failed: ${error.message}`);
        }
    }

    private getFieldValue(data: any, field: string): any {
        const parts = field.split('.');
        let value = data;

        for (const part of parts) {
            if (value && typeof value === 'object') {
                value = value[part];
            } else {
                return undefined;
            }
        }

        return value;
    }

    private evaluateCondition(fieldValue: any, operator: string, compareValue: any): boolean {
        switch (operator) {
            case 'equals':
                return fieldValue === compareValue;

            case 'notEquals':
                return fieldValue !== compareValue;

            case 'contains':
                return String(fieldValue).includes(String(compareValue));

            case 'greaterThan':
                return Number(fieldValue) > Number(compareValue);

            case 'lessThan':
                return Number(fieldValue) < Number(compareValue);

            case 'greaterOrEqual':
                return Number(fieldValue) >= Number(compareValue);

            case 'lessOrEqual':
                return Number(fieldValue) <= Number(compareValue);

            default:
                throw new Error(`Unknown operator: ${operator}`);
        }
    }
}
