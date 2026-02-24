/**
 * Data Mapper Node - Transform and manipulate data
 * Set, merge, filter, and map data
 */

import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class DataMapperNode extends BaseNode {
    name = 'Set';
    type = 'dataMapper';
    description = 'Transform and set data fields';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            // Get parameters
            const operation = this.getParameter<string>(context, 'operation', 'set');
            const fields = this.getParameter<Record<string, any>>(context, 'fields', {});

            // Get input data
            const inputData = this.getInputData(context);

            // Process based on operation
            let results: any[];

            switch (operation) {
                case 'set':
                    results = inputData.map((item: any) => ({
                        json: { ...fields },
                    }));
                    break;

                case 'merge':
                    results = inputData.map((item: any) => ({
                        json: { ...(item.json || item), ...fields },
                    }));
                    break;

                case 'keep':
                    const keysToKeep = Object.keys(fields);
                    results = inputData.map((item: any) => {
                        const data = item.json || item;
                        const filtered: any = {};
                        keysToKeep.forEach(key => {
                            if (key in data) {
                                filtered[key] = data[key];
                            }
                        });
                        return { json: filtered };
                    });
                    break;

                case 'remove':
                    const keysToRemove = Object.keys(fields);
                    results = inputData.map((item: any) => {
                        const data = { ...(item.json || item) };
                        keysToRemove.forEach(key => delete data[key]);
                        return { json: data };
                    });
                    break;

                default:
                    return this.error(`Unknown operation: ${operation}`);
            }

            return this.success([results]);

        } catch (error: any) {
            return this.error(`Data mapping failed: ${error.message}`);
        }
    }
}
