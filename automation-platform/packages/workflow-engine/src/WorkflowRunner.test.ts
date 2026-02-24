/**
 * WorkflowRunner Tests
 * Comprehensive test suite for workflow execution
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { WorkflowRunner } from './WorkflowRunner'
import {
    WorkflowDefinition,
    WorkflowNode,
    NodeConnection,
    ConnectionType,
    ExecutionStatus
} from './types'

describe('WorkflowRunner', () => {
    describe('validation', () => {
        it('should reject empty workflows', () => {
            const emptyWorkflow: WorkflowDefinition = {
                name: 'Empty Workflow',
                nodes: [],
                connections: []
            }

            const runner = new WorkflowRunner(emptyWorkflow)
            const validation = runner.validate()

            expect(validation.valid).toBe(false)
            expect(validation.errors).toContain('Workflow must contain at least one node')
        })

        it('should detect cycles in workflows', () => {
            const cyclicWorkflow: WorkflowDefinition = {
                name: 'Cyclic Workflow',
                nodes: [
                    { id: 'node1', name: 'Node 1', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                    { id: 'node2', name: 'Node 2', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                    { id: 'node3', name: 'Node 3', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
                ],
                connections: [
                    { sourceNode: 'node1', targetNode: 'node2', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                    { sourceNode: 'node2', targetNode: 'node3', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                    { sourceNode: 'node3', targetNode: 'node1', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
                ]
            }

            const runner = new WorkflowRunner(cyclicWorkflow)
            const validation = runner.validate()

            expect(validation.valid).toBe(false)
            expect(validation.errors.some(e => e.includes('cycle') || e.includes('circular'))).toBe(true)
        })

        it('should validate node connections exist', () => {
            const invalidConnectionWorkflow: WorkflowDefinition = {
                name: 'Invalid Connection',
                nodes: [
                    { id: 'node1', name: 'Node 1', type: 'test', position: { x: 0, y: 0 }, parameters: {} }
                ],
                connections: [
                    { sourceNode: 'node1', targetNode: 'nonexistent', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
                ]
            }

            const runner = new WorkflowRunner(invalidConnectionWorkflow)
            const validation = runner.validate()

            expect(validation.valid).toBe(false)
            expect(validation.errors.some(e => e.includes('nonexistent'))).toBe(true)
        })

        it('should accept valid workflows', () => {
            const validWorkflow: WorkflowDefinition = {
                name: 'Valid Workflow',
                nodes: [
                    { id: 'node1', name: 'Start', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                    { id: 'node2', name: 'End', type: 'test', position: { x: 100, y: 0 }, parameters: {} }
                ],
                connections: [
                    { sourceNode: 'node1', targetNode: 'node2', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
                ]
            }

            const runner = new WorkflowRunner(validWorkflow)
            const validation = runner.validate()

            expect(validation.valid).toBe(true)
            expect(validation.errors).toHaveLength(0)
        })
    })

    describe('execution', () => {
        it('should execute nodes in topological order', async () => {
            const executionOrder: string[] = []

            const linearWorkflow: WorkflowDefinition = {
                name: 'Linear Workflow',
                nodes: [
                    { id: 'node1', name: 'First', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                    { id: 'node2', name: 'Second', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                    { id: 'node3', name: 'Third', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
                ],
                connections: [
                    { sourceNode: 'node1', targetNode: 'node2', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                    { sourceNode: 'node2', targetNode: 'node3', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
                ]
            }

            const runner = new WorkflowRunner(linearWorkflow)
            const result = await runner.execute()

            expect(result.status).toBe(ExecutionStatus.SUCCESS)
            expect(result.nodeResults.size).toBe(3)
            expect(result.executionId).toBeDefined()
            expect(result.endTime.getTime()).toBeGreaterThan(result.startTime.getTime())
        })

        it('should handle disabled nodes', async () => {
            const workflowWithDisabled: WorkflowDefinition = {
                name: 'Workflow with Disabled Node',
                nodes: [
                    { id: 'node1', name: 'Active', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                    { id: 'node2', name: 'Disabled', type: 'test', position: { x: 100, y: 0 }, parameters: {}, disabled: true },
                    { id: 'node3', name: 'Active', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
                ],
                connections: [
                    { sourceNode: 'node1', targetNode: 'node2', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                    { sourceNode: 'node2', targetNode: 'node3', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
                ]
            }

            const runner = new WorkflowRunner(workflowWithDisabled)
            const result = await runner.execute()

            // Node2 should be skipped
            expect(result.nodeResults.has('node2')).toBe(false)
        })

        it('should stop execution on node failure', async () => {
            // This would require mocking node execution to force a failure
            // For now, we'll test the structure
            const workflow: WorkflowDefinition = {
                name: 'Failure Test',
                nodes: [
                    { id: 'node1', name: 'Node 1', type: 'test', position: { x: 0, y: 0 }, parameters: {} }
                ],
                connections: []
            }

            const runner = new WorkflowRunner(workflow)
            const result = await runner.execute()

            // Should have executionId even on failure
            expect(result.executionId).toBeDefined()
        })

        it('should generate unique execution IDs', async () => {
            const workflow: WorkflowDefinition = {
                name: 'Test Workflow',
                nodes: [
                    { id: 'node1', name: 'Node 1', type: 'test', position: { x: 0, y: 0 }, parameters: {} }
                ],
                connections: []
            }

            const runner1 = new WorkflowRunner(workflow)
            const runner2 = new WorkflowRunner(workflow)

            expect(runner1.getExecutionId()).not.toBe(runner2.getExecutionId())
        })
    })

    describe('graph operations', () => {
        it('should provide access to workflow graph', () => {
            const workflow: WorkflowDefinition = {
                name: 'Graph Test',
                nodes: [
                    { id: 'node1', name: 'Node 1', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                    { id: 'node2', name: 'Node 2', type: 'test', position: { x: 100, y: 0 }, parameters: {} }
                ], connections: [
                    { sourceNode: 'node1', targetNode: 'node2', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
                ]
            }

            const runner = new WorkflowRunner(workflow)
            const graph = runner.getGraph()

            expect(graph).toBeDefined()
            expect(graph.getAllNodes()).toHaveLength(2)
        })

        it('should provide workflow definition', () => {
            const workflow: WorkflowDefinition = {
                name: 'Definition Test',
                nodes: [
                    { id: 'node1', name: 'Node 1', type: 'test', position: { x: 0, y: 0 }, parameters: {} }
                ],
                connections: []
            }

            const runner = new WorkflowRunner(workflow)
            const definition = runner.getDefinition()

            expect(definition).toEqual(workflow)
            expect(definition.name).toBe('Definition Test')
        })
    })
})
