/**
 * IF Node - Enhanced Conditional Logic
 * Routes workflow based on conditional evaluation
 * Supports multiple conditions, expressions, and true/false outputs
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export interface IfCondition {
    field: string;           // Field path (e.g., "data.status")
    operator: 'equals' | 'notEquals' | 'greaterThan' | 'lessThan' | 'greaterOrEqual' | 'lessOrEqual' | 'contains' | 'notContains' | 'startsWith' | 'endsWith' | 'exists' | 'notExists';
    value: any;             // Comparison value
    combineWith?: 'AND' | 'OR';  // How to combine with next condition
}

export interface IfNodeConfig {
    conditions: IfCondition[];
    mode: 'rules' | 'expression';  // Simple rules or JS expression
    expression?: string;           // JS expression (if mode is 'expression')
}

export class IfNode extends BaseNode {
    name = 'IF';
    type = 'if';
    description = 'Route workflow based on conditions';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const config = context.node.parameters as IfNodeConfig;
            const mode = config.mode || 'rules';
            const inputData = this.getInputData(context);

            const trueItems: any[] = [];
            const falseItems: any[] = [];

            // Process each input item
            for (const item of inputData) {
                const itemData = item.json || item;
                let conditionMet = false;

                if (mode === 'expression' && config.expression) {
                    // Evaluate JavaScript expression
                    conditionMet = this.evaluateExpression(config.expression, itemData);
                } else if (mode === 'rules' && config.conditions) {
                    // Evaluate rule-based conditions
                    conditionMet = this.evaluateConditions(config.conditions, itemData);
                }

                // Route to appropriate output
                if (conditionMet) {
                    trueItems.push(item);
                } else {
                    falseItems.push(item);
                }
            }

            // Return results for both outputs
            return this.success([
                trueItems.map(item => ({ json: item.json || item })),   // Output 0: True
                falseItems.map(item => ({ json: item.json || item }))   // Output 1: False
            ]);

        } catch (error: any) {
            return this.error(`IF node failed: ${error.message}`);
        }
    }

    /**
     * Evaluate multiple conditions with AND/OR logic
     */
    private evaluateConditions(conditions: IfCondition[], data: any): boolean {
        if (!conditions || conditions.length === 0) {
            return true;
        }

        let result = this.evaluateSingleCondition(conditions[0], data);

        for (let i = 1; i < conditions.length; i++) {
            const condition = conditions[i];
            const conditionResult = this.evaluateSingleCondition(condition, data);
            const prevCombine = conditions[i - 1].combineWith || 'AND';

            if (prevCombine === 'AND') {
                result = result && conditionResult;
            } else if (prevCombine === 'OR') {
                result = result || conditionResult;
            }
        }

        return result;
    }

    /**
     * Evaluate a single condition
     */
    private evaluateSingleCondition(condition: IfCondition, data: any): boolean {
        const fieldValue = this.getFieldValue(data, condition.field);
        const compareValue = condition.value;
        const operator = condition.operator;

        switch (operator) {
            case 'equals':
                return fieldValue == compareValue;  // Loose equality

            case 'notEquals':
                return fieldValue != compareValue;

            case 'greaterThan':
                return Number(fieldValue) > Number(compareValue);

            case 'lessThan':
                return Number(fieldValue) < Number(compareValue);

            case 'greaterOrEqual':
                return Number(fieldValue) >= Number(compareValue);

            case 'lessOrEqual':
                return Number(fieldValue) <= Number(compareValue);

            case 'contains':
                return String(fieldValue || '').includes(String(compareValue));

            case 'notContains':
                return !String(fieldValue || '').includes(String(compareValue));

            case 'startsWith':
                return String(fieldValue || '').startsWith(String(compareValue));

            case 'endsWith':
                return String(fieldValue || '').endsWith(String(compareValue));

            case 'exists':
                return fieldValue !== undefined && fieldValue !== null;

            case 'notExists':
                return fieldValue === undefined || fieldValue === null;

            default:
                throw new Error(`Unknown operator: ${operator}`);
        }
    }

    /**
     * Get nested field value from object
     */
    private getFieldValue(data: any, field: string): any {
        if (!field) return data;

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

    /**
     * Evaluate JavaScript expression (simple, no vm2 for now)
     */
    private evaluateExpression(expression: string, data: any): boolean {
        try {
            // Create context with $input reference
            const $input = data;

            // Simple eval (in production, use a safer alternative like expr-eval)
            // For now, just wrap in Function constructor
            const fn = new Function('$input', `return ${expression}`);
            return Boolean(fn($input));
        } catch (error: any) {
            throw new Error(`Expression evaluation failed: ${error.message}`);
        }
    }
}
