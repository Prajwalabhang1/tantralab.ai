/**
 * NodeRunner Tests
 * Test suite for node execution with timeout protection
 */

import { describe, it, expect, vi } from 'vitest'
import { NodeRunner, INodeExecutor, NodeExecutionContext } from './NodeRunner'
import { NodeExecutionResult, ExecutionContext } from '@automation/workflow-engine'

// Mock node executor for testing
class MockNodeExecutor implements INodeExecutor {
    constructor(private behavior: 'success' | 'error' | 'timeout' | 'slow' = 'success') { }

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        if (this.behavior === 'timeout') {
            // Simulate timeout by waiting longer than allowed
            await new Promise(resolve => setTimeout(resolve, 35000))
        }

        if (this.behavior === 'slow') {
            // Simulate slow execution but within timeout
            await new Promise(resolve => setTimeout(resolve, 100))
        }

        if (this.behavior === 'error') {
            throw new Error('Mock execution error')
        }

        return {
            success: true,
            outputData: [[{ json: { result: 'success' } }]]
        }
    }
}

describe('NodeRunner', () => {
    describe('basic execution', () => {
        it('should execute node successfully', async () => {
            const runner = new NodeRunner(30000)
            const executor = new MockNodeExecutor('success')
            const context = new NodeExecutionContext(
                'workflow-1',
                'exec-1',
                'node-1',
                [[]],
                {}
            )

            const result = await runner.executeNode(executor, context)

            expect(result.success).toBe(true)
            expect(result.executionTime).toBeDefined()
            expect(result.executionTime).toBeGreaterThan(0)
        })

        it('should include execution time', async () => {
            const runner = new NodeRunner(30000)
            const executor = new MockNodeExecutor('slow')
            const context = new NodeExecutionContext(
                'workflow-1',
                'exec-1',
                'node-1',
                [[]],
                {}
            )

            const result = await runner.executeNode(executor, context)

            expect(result.executionTime).toBeGreaterThanOrEqual(100)
        })
    })

    describe('error handling', () => {
        it('should handle node execution errors', async () => {
            const runner = new NodeRunner(30000)
            const executor = new MockNodeExecutor('error')
            const context = new NodeExecutionContext(
                'workflow-1',
                'exec-1',
                'node-1',
                [[]],
                {}
            )

            const result = await runner.executeNode(executor, context)

            expect(result.success).toBe(false)
            expect(result.error).toBe('Mock execution error')
            expect(result.outputData).toEqual([[]])
        })

        it('should handle timeout', async () => {
            const runner = new NodeRunner(1000) // 1 second timeout
            const executor = new MockNodeExecutor('timeout')
            const context = new NodeExecutionContext(
                'workflow-1',
                'exec-1',
                'node-1',
                [[]],
                {}
            )

            const result = await runner.executeNode(executor, context)

            expect(result.success).toBe(false)
            expect(result.error).toContain('timeout')
        })
    })

    describe('timeout configuration', () => {
        it('should use default timeout', () => {
            const runner = new NodeRunner()
            expect(runner.getTimeout()).toBe(30000)
        })

        it('should use custom timeout', () => {
            const runner = new NodeRunner(60000)
            expect(runner.getTimeout()).toBe(60000)
        })

        it('should allow timeout modification', () => {
            const runner = new NodeRunner(30000)
            runner.setTimeout(45000)
            expect(runner.getTimeout()).toBe(45000)
        })
    })
})

describe('NodeExecutionContext', () => {
    it('should provide access to workflow data', () => {
        const context = new NodeExecutionContext(
            'workflow-123',
            'exec-456',
            'node-789',
            [[]],
            { param1: 'value1' }
        )

        expect(context.workflowId).toBe('workflow-123')
        expect(context.executionId).toBe('exec-456')
        expect(context.nodeId).toBe('node-789')
    })

    it('should get node parameters', () => {
        const context = new NodeExecutionContext(
            'wf', 'exec', 'node',
            [[]],
            { url: 'https://example.com', method: 'GET' }
        )

        expect(context.getNodeParameter('url')).toBe('https://example.com')
        expect(context.getNodeParameter('method')).toBe('GET')
    })

    it('should use default values for missing parameters', () => {
        const context = new NodeExecutionContext(
            'wf', 'exec', 'node',
            [[]],
            {}
        )

        expect(context.getNodeParameter('missing', 'default')).toBe('default')
    })

    it('should throw for required missing parameters', () => {
        const context = new NodeExecutionContext(
            'wf', 'exec', 'node',
            [[]],
            {}
        )

        expect(() => {
            context.getNodeParameter('required')
        }).toThrow()
    })

    it('should get input data', () => {
        const inputData = [[
            { json: { id: 1 } },
            { json: { id: 2 } }
        ]]
        const context = new NodeExecutionContext(
            'wf', 'exec', 'node',
            inputData,
            {}
        )

        const data = context.getInputData(0)
        expect(data).toHaveLength(2)
        expect(data[0].json.id).toBe(1)
    })

    it('should get single input item', () => {
        const inputData = [[
            { json: { userId: 123 } }
        ]]
        const context = new NodeExecutionContext(
            'wf', 'exec', 'node',
            inputData,
            {}
        )

        const item = context.getInputItem(0, 0)
        expect(item.json.userId).toBe(123)
    })

    it('should get JSON from input item', () => {
        const inputData = [[
            { json: { name: 'Test', value: 42 } }
        ]]
        const context = new NodeExecutionContext(
            'wf', 'exec', 'node',
            inputData,
            {}
        )

        const json = context.getInputJson(0, 0)
        expect(json.name).toBe('Test')
        expect(json.value).toBe(42)
    })

    it('should handle empty input data', () => {
        const context = new NodeExecutionContext(
            'wf', 'exec', 'node',
            [[]],
            {}
        )

        const data = context.getInputData(0)
        expect(data).toEqual([])
    })
})
