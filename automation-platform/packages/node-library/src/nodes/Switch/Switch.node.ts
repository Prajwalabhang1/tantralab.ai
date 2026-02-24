/**
 * Switch Node - Multi-way Branching
 * Route workflow based on value matching
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export interface SwitchRule {
    value: any;        // Value to match
    output: number;    // Output index to route to
}

export interface SwitchNodeConfig {
    expression: string;      // What to switch on (field path or expression)
    rules: SwitchRule[];     // Matching rules
    mode: 'field' | 'expression';
}

export class SwitchNode extends BaseNode {
    name = 'Switch';
    type = 'switch';
    description = 'Route based on value matching';
    category = 'Logic';
    icon = '🔀';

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
                { name: '0', type: 'main', displayName: 'Output 0' },
                { name: '1', type: 'main', displayName: 'Output 1' },
                { name: '2', type: 'main', displayName: 'Output 2' },
                { name: 'default', type: 'main', displayName: 'Default' }
            ],
            properties: [
                {
                    name: 'mode',
                    displayName: 'Mode',
                    type: 'select',
                    default: 'field',
                    options: [
                        { label: 'Field', value: 'field' },
                        { label: 'Expression', value: 'expression' }
                    ]
                },
                {
                    name: 'expression',
                    displayName: 'Field/Expression',
                    type: 'string',
                    default: 'status',
                    placeholder: 'status or $input.type'
                },
                {
                    name: 'rules',
                    displayName: 'Rules',
                    type: 'collection',
                    default: [
                        { value: 'active', output: 0 },
                        { value: 'inactive', output: 1 }
                    ]
                }
            ]
        };
    }

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const config = context.node.parameters as SwitchNodeConfig;
            const expression = config.expression || 'status';
            const rules = config.rules || [];
            const mode = config.mode || 'field';
            const inputData = this.getInputData(context);

            // Initialize output arrays (0, 1, 2, default)
            const outputs: any[][] = [[], [], [], []];

            for (const item of inputData) {
                const itemData = item.json || item;

                // Evaluate the switch expression
                let switchValue: any;
                if (mode === 'expression') {
                    switchValue = this.evaluateExpression(expression, itemData);
                } else {
                    switchValue = this.getFieldValue(itemData, expression);
                }

                // Find matching rule
                let routedToOutput = false;
                for (const rule of rules) {
                    if (this.valuesMatch(switchValue, rule.value)) {
                        const outputIndex = Math.min(rule.output, 2); // Max 3 numbered outputs
                        outputs[outputIndex].push({ json: itemData });
                        routedToOutput = true;
                        break;
                    }
                }

                // If no rule matched, route to default (output 3)
                if (!routedToOutput) {
                    outputs[3].push({ json: itemData });
                }
            }

            return this.success(outputs);

        } catch (error: any) {
            return this.error(`Switch node failed: ${error.message}`);
        }
    }

    /**
     * Check if two values match
     */
    private valuesMatch(value1: any, value2: any): boolean {
        // Handle loose equality for numbers/strings
        return value1 == value2;
    }

    /**
     * Get field value from data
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

    /**
     * Evaluate expression
     */
    private evaluateExpression(expression: string, data: any): any {
        try {
            const $input = data;
            const fn = new Function('$input', `return ${expression}`);
            return fn($input);
        } catch (error: any) {
            throw new Error(`Expression evaluation failed: ${error.message}`);
        }
    }
}

