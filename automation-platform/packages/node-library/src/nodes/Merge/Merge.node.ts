/**
 * Merge Node - Combine Data
 * Merge or join data from multiple inputs
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export interface MergeNodeConfig {
    mode: 'append' | 'merge' | 'combine';
    mergeStrategy?: 'first' | 'last' | 'combine';  // For object merging
}

export class MergeNode extends BaseNode {
    name = 'Merge';
    type = 'merge';
    description = 'Combine data from multiple sources';
    category = 'Data';
    icon = '🔗';

    getDescriptor(): NodeDescriptor {
        return {
            type: this.type,
            displayName: this.name,
            description: this.description,
            icon: this.icon,
            category: this.category,
            inputs: [
                { name: 'input1', type: 'main', displayName: 'Input 1' },
                { name: 'input2', type: 'main', displayName: 'Input 2' }
            ],
            outputs: [
                { name: 'output', type: 'main', displayName: 'Output' }
            ],
            properties: [
                {
                    name: 'mode',
                    displayName: 'Mode',
                    type: 'select',
                    default: 'append',
                    options: [
                        { label: 'Append', value: 'append' },
                        { label: 'Merge Objects', value: 'merge' },
                        { label: 'Combine Arrays', value: 'combine' }
                    ]
                },
                {
                    name: 'mergeStrategy',
                    displayName: 'Merge Strategy',
                    type: 'select',
                    default: 'last',
                    options: [
                        { label: 'First Wins', value: 'first' },
                        { label: 'Last Wins', value: 'last' },
                        { label: 'Combine', value: 'combine' }
                    ],
                    displayOptions: {
                        show: { mode: ['merge'] }
                    }
                }
            ]
        };
    }

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const config = context.node.parameters as MergeNodeConfig;
            const mode = config.mode || 'append';

            // Get input data from all inputs
            const input1Data = context.inputData || [];
            // In a real implementation, we'd get input2Data from context.inputData[1]
            // For now, we'll work with what we have
            const input2Data: any[] = []; // TODO: Get from second input

            const results: any[] = [];

            switch (mode) {
                case 'append':
                    // Simply concatenate all items
                    results.push(...input1Data.map(item => ({ json: item.json || item })));
                    results.push(...input2Data.map(item => ({ json: item.json || item })));
                    break;

                case 'merge':
                    // Merge objects from both inputs
                    const mergeStrategy = config.mergeStrategy || 'last';
                    const merged = this.mergeObjects(
                        input1Data.map(i => i.json || i),
                        input2Data.map(i => i.json || i),
                        mergeStrategy
                    );
                    results.push({ json: merged });
                    break;

                case 'combine':
                    // Combine as nested arrays
                    results.push({
                        json: {
                            input1: input1Data.map(i => i.json || i),
                            input2: input2Data.map(i => i.json || i)
                        }
                    });
                    break;
            }

            return this.success([results]);

        } catch (error: any) {
            return this.error(`Merge node failed: ${error.message}`);
        }
    }

    /**
     * Merge objects based on strategy
     */
    private mergeObjects(objects1: any[], objects2: any[], strategy: string): any {
        const result: any = {};

        if (strategy === 'first') {
            // First input wins for conflicts
            objects1.forEach(obj => Object.assign(result, obj));
            objects2.forEach(obj => {
                Object.keys(obj).forEach(key => {
                    if (!(key in result)) {
                        result[key] = obj[key];
                    }
                });
            });
        } else if (strategy === 'last') {
            // Last input wins for conflicts
            objects1.forEach(obj => Object.assign(result, obj));
            objects2.forEach(obj => Object.assign(result, obj));
        } else {
            // Combine: keep all values as arrays
            const allObjects = [...objects1, ...objects2];
            allObjects.forEach(obj => {
                Object.keys(obj).forEach(key => {
                    if (!(key in result)) {
                        result[key] = [];
                    }
                    if (!Array.isArray(result[key])) {
                        result[key] = [result[key]];
                    }
                    result[key].push(obj[key]);
                });
            });
        }

        return result;
    }
}

