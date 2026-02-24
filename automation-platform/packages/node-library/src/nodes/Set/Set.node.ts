/**
 * Set Node - Data Transformation
 * Set, remove, or rename fields in workflow data
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export interface SetOperation {
    field: string;          // Field path
    value?: any;           // Value to set
    expression?: string;   // Expression to evaluate
    newName?: string;      // New name (for rename)
}

export interface SetNodeConfig {
    mode: 'set' | 'remove' | 'rename';
    operations: SetOperation[];
    keepOnlySet?: boolean;  // Remove all other fields
}

export class SetNode extends BaseNode {
    name = 'Set';
    type = 'set';
    description = 'Set, remove, or rename fields';
    category = 'Data';
    icon = '📝';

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
                { name: 'output', type: 'main', displayName: 'Output' }
            ],
            properties: [
                {
                    name: 'mode',
                    displayName: 'Mode',
                    type: 'select',
                    default: 'set',
                    options: [
                        { label: 'Set', value: 'set' },
                        { label: 'Remove', value: 'remove' },
                        { label: 'Rename', value: 'rename' }
                    ]
                },
                {
                    name: 'operations',
                    displayName: 'Operations',
                    type: 'collection',
                    default: [{ field: '', value: '' }]
                },
                {
                    name: 'keepOnlySet',
                    displayName: 'Keep Only Set Fields',
                    type: 'boolean',
                    default: false,
                    displayOptions: {
                        show: { mode: ['set'] }
                    }
                }
            ]
        };
    }

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const config = context.node.parameters as SetNodeConfig;
            const mode = config.mode || 'set';
            const operations = config.operations || [];
            const inputData = this.getInputData(context);

            const results: any[] = [];

            for (const item of inputData) {
                const itemData = item.json || item;
                let transformedData: any;

                switch (mode) {
                    case 'set':
                        transformedData = this.performSet(itemData, operations, config.keepOnlySet);
                        break;

                    case 'remove':
                        transformedData = this.performRemove(itemData, operations);
                        break;

                    case 'rename':
                        transformedData = this.performRename(itemData, operations);
                        break;

                    default:
                        throw new Error(`Unknown mode: ${mode}`);
                }

                results.push({ json: transformedData });
            }

            return this.success([results]);

        } catch (error: any) {
            return this.error(`Set node failed: ${error.message}`);
        }
    }

    /**
     * Set field values
     */
    private performSet(data: any, operations: SetOperation[], keepOnlySet?: boolean): any {
        const result = keepOnlySet ? {} : { ...data };

        for (const op of operations) {
            if (!op.field) continue;

            let value = op.value;

            // If expression is provided, evaluate it
            if (op.expression) {
                value = this.evaluateExpression(op.expression, data);
            }

            this.setFieldValue(result, op.field, value);
        }

        return result;
    }

    /**
     * Remove fields
     */
    private performRemove(data: any, operations: SetOperation[]): any {
        const result = { ...data };

        for (const op of operations) {
            if (!op.field) continue;
            this.removeFieldValue(result, op.field);
        }

        return result;
    }

    /**
     * Rename fields
     */
    private performRename(data: any, operations: SetOperation[]): any {
        const result = { ...data };

        for (const op of operations) {
            if (!op.field || !op.newName) continue;

            const value = this.getFieldValue(result, op.field);
            this.removeFieldValue(result, op.field);
            this.setFieldValue(result, op.newName, value);
        }

        return result;
    }

    /**
     * Set nested field value
     */
    private setFieldValue(obj: any, path: string, value: any): void {
        const parts = path.split('.');
        let current = obj;

        for (let i = 0; i < parts.length - 1; i++) {
            const part = parts[i];
            if (!current[part] || typeof current[part] !== 'object') {
                current[part] = {};
            }
            current = current[part];
        }

        current[parts[parts.length - 1]] = value;
    }

    /**
     * Get nested field value
     */
    private getFieldValue(obj: any, path: string): any {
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
     * Remove nested field
     */
    private removeFieldValue(obj: any, path: string): void {
        const parts = path.split('.');
        let current = obj;

        for (let i = 0; i < parts.length - 1; i++) {
            const part = parts[i];
            if (!current[part]) return;
            current = current[part];
        }

        delete current[parts[parts.length - 1]];
    }

    /**
     * Evaluate expression (simple version)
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

