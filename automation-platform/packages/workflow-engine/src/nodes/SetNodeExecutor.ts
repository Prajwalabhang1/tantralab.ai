/**
 * Set Node Executor
 * Transforms and sets data values
 */

import {
    INodeExecutionData,
    IWorkflowNode,
    IExecuteContext,
} from '../types/execution.types';

export class SetNodeExecutor {
    async execute(
        node: IWorkflowNode,
        inputItems: INodeExecutionData[],
        context: IExecuteContext
    ): Promise<{ data: INodeExecutionData[][] }> {
        const results: INodeExecutionData[] = [];
        const params = node.data.parameters;
        const keepOnlySet = params.keepOnlySet || false;

        // Process each input item
        for (const item of inputItems) {
            const newItem: INodeExecutionData = {
                json: keepOnlySet ? {} : { ...item.json },
                binary: item.binary,
            };

            // Apply all value assignments
            if (params.values && Array.isArray(params.values)) {
                for (const valueConfig of params.values) {
                    const name = valueConfig.name;
                    const value = this.resolveValue(valueConfig.value, item, context);

                    // Set the value (supports dot notation)
                    this.setNestedValue(newItem.json, name, value);
                }
            }

            results.push(newItem);
        }

        return { data: [results] };
    }

    /**
     * Resolve value (supports expressions)
     */
    private resolveValue(value: any, item: INodeExecutionData, context: IExecuteContext): any {
        if (typeof value === 'string' && value.startsWith('={{') && value.endsWith('}}')) {
            const expr = value.slice(3, -2).trim();
            return this.evaluateExpression(expr, item, context);
        }
        return value;
    }

    /**
     * Simple expression evaluator
     */
    private evaluateExpression(expr: string, item: INodeExecutionData, context: IExecuteContext): any {
        // $json references
        if (expr.startsWith('$json')) {
            const path = expr.substring(5).replace(/^\./, '');
            if (!path) return item.json;
            return this.getNestedValue(item.json, path);
        }

        // $node() references - get data from another node
        const nodeMatch = expr.match(/\$node\(['"](.+?)['"]\)\.json(?:\.(.+))?/);
        if (nodeMatch) {
            const nodeId = nodeMatch[1];
            const path = nodeMatch[2];
            const nodeData = context.executionData[nodeId];

            if (nodeData && nodeData.length > 0) {
                const data = nodeData[0].json;
                return path ? this.getNestedValue(data, path) : data;
            }
        }

        // Static value
        try {
            return JSON.parse(expr);
        } catch {
            return expr;
        }
    }

    /**
     * Get nested value from object
     */
    private getNestedValue(obj: any, path: string): any {
        if (!path) return obj;
        return path.split('.').reduce((current, key) => current?.[key], obj);
    }

    /**
     * Set nested value in object (creates path if needed)
     */
    private setNestedValue(obj: any, path: string, value: any): void {
        const keys = path.split('.');
        const lastKey = keys.pop()!;

        let current = obj;
        for (const key of keys) {
            if (!(key in current)) {
                current[key] = {};
            }
            current = current[key];
        }

        current[lastKey] = value;
    }
}
