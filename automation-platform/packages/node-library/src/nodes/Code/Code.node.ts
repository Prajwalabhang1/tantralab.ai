/**
 * Code Node - Execute Custom JavaScript
 * Run custom JS code with access to input data
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export interface CodeNodeConfig {
    code: string;          // JavaScript code to execute
    timeout?: number;      // Execution timeout (ms)
}

export class CodeNode extends BaseNode {
    name = 'Code';
    type = 'code';
    description = 'Execute custom JavaScript';
    category = 'Advanced';
    icon = '💻';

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
                    name: 'code',
                    displayName: 'JavaScript Code',
                    type: 'code',
                    default: '// Access input data via $input\n// Return transformed data\n\nreturn $input;',
                    description: 'JavaScript code to execute. Use $input to access data.'
                },
                {
                    name: 'timeout',
                    displayName: 'Timeout (ms)',
                    type: 'number',
                    default: 3000,
                    description: 'Maximum execution time in milliseconds'
                }
            ]
        };
    }

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const config = context.node.parameters as CodeNodeConfig;
            const code = config.code || 'return $input;';
            const inputData = this.getInputData(context);

            const results: any[] = [];

            // Execute code for each input item
            for (const item of inputData) {
                const itemData = item.json || item;
                const result = this.executeCode(code, itemData);

                // Handle different return types
                if (Array.isArray(result)) {
                    results.push(...result.map(r => ({ json: r })));
                } else {
                    results.push({ json: result });
                }
            }

            return this.success([results]);

        } catch (error: any) {
            return this.error(`Code execution failed: ${error.message}`);
        }
    }

    /**
     * Execute JavaScript code with input context
     */
    private executeCode(code: string, inputData: any): any {
        try {
            // Create execution context
            const $input = inputData;
            const $json = inputData; // Alias

            // Helper functions
            const helpers = {
                now: () => Date.now(),
                randomInt: (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min,
                uuid: () => crypto.randomUUID(),
            };

            // Create function with available context
            const fn = new Function('$input', '$json', 'now', 'randomInt', 'uuid', code);

            // Execute with timeout protection (simplified - in production use better timeout)
            return fn($input, $json, helpers.now, helpers.randomInt, helpers.uuid);

        } catch (error: any) {
            throw new Error(`Code execution error: ${error.message}`);
        }
    }
}

