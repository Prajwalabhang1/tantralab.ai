/**
 * Data Transformer - Handles data transformation between nodes
 * 100% original implementation
 */

import { NodeExecutionData } from '@automation/workflow-engine';

/**
 * Transform options for data mapping
 */
export interface TransformOptions {
    mode?: 'merge' | 'append' | 'replace';
    fieldMapping?: Record<string, string>;
}

/**
 * Data Transformer for node outputs
 */
export class DataTransformer {
    /**
     * Transforms data from one format to another
     */
    transform(
        inputData: NodeExecutionData[],
        transformFn: (item: NodeExecutionData) => NodeExecutionData
    ): NodeExecutionData[] {
        return inputData.map(transformFn);
    }

    /**
     * Maps fields from input data to new field names
     */
    mapFields(
        inputData: NodeExecutionData[],
        fieldMapping: Record<string, string>
    ): NodeExecutionData[] {
        return inputData.map((item) => {
            const mappedJson: Record<string, any> = {};

            for (const [sourceField, targetField] of Object.entries(fieldMapping)) {
                if (sourceField in item.json) {
                    mappedJson[targetField] = item.json[sourceField];
                }
            }

            return {
                json: mappedJson,
                binary: item.binary,
                metadata: item.metadata,
            };
        });
    }

    /**
     * Filters data items based on a condition
     */
    filter(
        inputData: NodeExecutionData[],
        filterFn: (item: NodeExecutionData) => boolean
    ): NodeExecutionData[] {
        return inputData.filter(filterFn);
    }

    /**
     * Merges multiple input arrays into one
     */
    merge(inputArrays: NodeExecutionData[][]): NodeExecutionData[] {
        return inputArrays.flat();
    }

    /**
     * Sets values in the data
     */
    setValue(
        inputData: NodeExecutionData[],
        key: string,
        value: any
    ): NodeExecutionData[] {
        return inputData.map((item) => ({
            json: {
                ...item.json,
                [key]: value,
            },
            binary: item.binary,
            metadata: item.metadata,
        }));
    }

    /**
     * Removes fields from data
     */
    removeFields(
        inputData: NodeExecutionData[],
        fieldsToRemove: string[]
    ): NodeExecutionData[] {
        return inputData.map((item) => {
            const newJson = { ...item.json };
            for (const field of fieldsToRemove) {
                delete newJson[field];
            }

            return {
                json: newJson,
                binary: item.binary,
                metadata: item.metadata,
            };
        });
    }

    /**
     * Sorts data by a field
     */
    sort(
        inputData: NodeExecutionData[],
        sortField: string,
        order: 'asc' | 'desc' = 'asc'
    ): NodeExecutionData[] {
        return [...inputData].sort((a, b) => {
            const aValue = a.json[sortField];
            const bValue = b.json[sortField];

            if (aValue === bValue) return 0;

            const comparison = aValue < bValue ? -1 : 1;
            return order === 'asc' ? comparison : -comparison;
        });
    }

    /**
     * Groups data by a field
     */
    groupBy(
        inputData: NodeExecutionData[],
        groupField: string
    ): Record<string, NodeExecutionData[]> {
        const groups: Record<string, NodeExecutionData[]> = {};

        for (const item of inputData) {
            const groupValue = String(item.json[groupField] || 'undefined');

            if (!groups[groupValue]) {
                groups[groupValue] = [];
            }

            groups[groupValue].push(item);
        }

        return groups;
    }

    /**
     * Limits the number of items
     */
    limit(inputData: NodeExecutionData[], maxItems: number): NodeExecutionData[] {
        return inputData.slice(0, maxItems);
    }

    /**
     * Skips a number of items
     */
    skip(inputData: NodeExecutionData[], skipCount: number): NodeExecutionData[] {
        return inputData.slice(skipCount);
    }

    /**
     * Creates a single output item from input
     */
    createOutputItem(json: Record<string, any>, binary?: Record<string, any>): NodeExecutionData {
        return {
            json,
            binary,
            metadata: {
                timestamp: new Date().toISOString(),
            },
        };
    }

    /**
     * Validates data structure
     */
    validate(
        inputData: NodeExecutionData[],
        requiredFields: string[]
    ): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        for (let i = 0; i < inputData.length; i++) {
            const item = inputData[i];

            for (const field of requiredFields) {
                if (!(field in item.json)) {
                    errors.push(`Item ${i}: Missing required field '${field}'`);
                }
            }
        }

        return {
            valid: errors.length === 0,
            errors,
        };
    }
}
