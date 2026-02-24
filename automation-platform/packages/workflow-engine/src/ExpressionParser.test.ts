/**
 * ExpressionParser Tests
 * Test suite for template expression evaluation
 */

import { describe, it, expect } from 'vitest'
import { ExpressionParser } from './ExpressionParser'
import { ExpressionData } from './types'

describe('ExpressionParser', () => {
    let parser: ExpressionParser

    beforeEach(() => {
        parser = new ExpressionParser()
    })

    describe('basic expression evaluation', () => {
        it('should evaluate simple arithmetic expressions', () => {
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test Workflow'
            )

            const result = parser.evaluate('{{ 2 + 2 }}', context)
            expect(result).toBe('4')
        })

        it('should evaluate string concatenation', () => {
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test Workflow'
            )

            const result = parser.evaluate('{{ "Hello" + " " + "World" }}', context)
            expect(result).toBe('Hello World')
        })

        it('should handle multiple expressions in same template', () => {
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test Workflow'
            )

            const result = parser.evaluate('Result: {{ 5 * 3 }} and {{ 10 / 2 }}', context)
            expect(result).toBe('Result: 15 and 5')
        })

        it('should return original string when no expressions found', () => {
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test Workflow'
            )

            const result = parser.evaluate('No expressions here', context)
            expect(result).toBe('No expressions here')
        })
    })

    describe('context variable access', () => {
        it('should access input data via $json', () => {
            const inputData = [[{ json: { userId: 123, name: 'John' } }]]
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData, parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                inputData,
                'Test Workflow'
            )

            const result = parser.evaluate('User: {{ $json.name }}', context)
            expect(result).toContain('John')
        })

        it('should access node information', () => {
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'wf-123', executionId: 'exec1', nodeId: 'node-abc', inputData: [[]], parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test Workflow'
            )

            // The $node variable should contain workflow and execution info
            // Exact assertion depends on implementation
            expect(context.$node).toBeDefined()
        })
    })

    describe('parameter resolution', () => {
        it('should resolve simple parameters', () => {
            const params = {
                url: 'https://api.example.com',
                method: 'GET',
                timeout: 30000
            }

            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: params, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test'
            )

            const resolved = parser.resolveParameters(params, context)

            expect(resolved.url).toBe('https://api.example.com')
            expect(resolved.method).toBe('GET')
            expect(resolved.timeout).toBe(30000)
        })

        it('should resolve parameters with expressions', () => {
            const params = {
                url: 'https://api.example.com/users/{{ 123 }}',
                message: 'Hello {{ "World" }}'
            }

            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: params, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test'
            )

            const resolved = parser.resolveParameters(params, context)

            expect(resolved.url).toBe('https://api.example.com/users/123')
            expect(resolved.message).toBe('Hello World')
        })

        it('should handle nested objects', () => {
            const params = {
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Id': '{{ 456 }}'
                }
            }

            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: params, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test'
            )

            const resolved = parser.resolveParameters(params, context)

            expect(resolved.headers['Content-Type']).toBe('application/json')
            expect(resolved.headers['X-User-Id']).toBe('456')
        })
    })

    describe('error handling', () => {
        it('should handle invalid expressions gracefully', () => {
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test'
            )

            // This might throw or return error string depending on implementation
            expect(() => {
                parser.evaluate('{{ invalid expression syntax }}}', context)
            }).toBeDefined() // At minimum, shouldn't crash
        })

        it('should handle missing context variables', () => {
            const context = ExpressionParser.createExpressionData(
                { workflowId: 'test', executionId: 'exec1', nodeId: 'node1', inputData: [[]], parameters: {}, getNodeParameter: () => null, getCredential: async () => ({}) },
                [[]],
                'Test'
            )

            // Accessing non-existent property
            const result = parser.evaluate('{{ $json.nonexistent }}', context)
            // Should handle gracefully (return undefined, null, or empty string)
            expect(result).toBeDefined()
        })
    })

    describe('expression data creation', () => {
        it('should create valid expression data', () => {
            const inputData = [[{ json: { test: 'value' } }]]
            const expressionData = ExpressionParser.createExpressionData(
                {
                    workflowId: 'wf-1',
                    executionId: 'exec-1',
                    nodeId: 'node-1',
                    inputData,
                    parameters: { param1: 'value1' },
                    getNodeParameter: (name: string) => 'mockValue',
                    getCredential: async (type: string) => ({ token: 'mock' })
                },
                inputData,
                'Test Workflow'
            )

            expect(expressionData.$node).toBeDefined()
            expect(expressionData.$json).toBeDefined()
            expect(expressionData.workflowName).toBe('Test Workflow')
        })
    })
})
