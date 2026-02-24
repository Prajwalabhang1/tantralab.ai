/**
 * GraphResolver Tests
 * Test suite for Kahn's algorithm implementation
 */

import { describe, it, expect } from 'vitest'
import { WorkflowGraph } from './GraphResolver'
import { WorkflowNode, NodeConnection, ConnectionType } from './types'

describe('WorkflowGraph', () => {
    describe('graph construction', () => {
        it('should build graph from nodes and connections', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 100, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'b', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)

            expect(graph.getAllNodes()).toHaveLength(2)
            expect(graph.getChildNodes('a')).toContain('b')
            expect(graph.getParentNodes('b')).toContain('a')
        })
    })

    describe('topological sort', () => {
        it('should return correct execution order for linear graph', () => {
            const nodes: WorkflowNode[] = [
                { id: '1', name: '1', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: '2', name: '2', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                { id: '3', name: '3', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: '1', targetNode: '2', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: '2', targetNode: '3', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const order = graph.getExecutionOrder()

            expect(order).toEqual(['1', '2', '3'])
        })

        it('should handle diamond dependency graph', () => {
            //     A
            //    / \
            //   B   C
            //    \ /
            //     D
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 0, y: 100 }, parameters: {} },
                { id: 'c', name: 'C', type: 'test', position: { x: 100, y: 100 }, parameters: {} },
                { id: 'd', name: 'D', type: 'test', position: { x: 50, y: 200 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'b', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'a', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'b', targetNode: 'd', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'c', targetNode: 'd', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const order = graph.getExecutionOrder()

            // A must be first, D must be last, B and C can be in any order
            expect(order[0]).toBe('a')
            expect(order[3]).toBe('d')
            expect(order).toContain('b')
            expect(order).toContain('c')
        })

        it('should detect cycles', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                { id: 'c', name: 'C', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'b', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'b', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'c', targetNode: 'a', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)

            expect(() => graph.getExecutionOrder()).toThrow(/cycle/i)
        })
    })

    describe('node relationships', () => {
        it('should correctly identify parent nodes', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                { id: 'c', name: 'C', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'b', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const parents = graph.getParentNodes('c')

            expect(parents).toHaveLength(2)
            expect(parents).toContain('a')
            expect(parents).toContain('b')
        })

        it('should correctly identify child nodes', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                { id: 'c', name: 'C', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'b', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'a', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const children = graph.getChildNodes('a')

            expect(children).toHaveLength(2)
            expect(children).toContain('b')
            expect(children).toContain('c')
        })
    })

    describe('start and end nodes', () => {
        it('should identify start nodes (no incoming edges)', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                { id: 'c', name: 'C', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'b', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const startNodes = graph.getStartNodes()

            expect(startNodes).toHaveLength(2)
            expect(startNodes).toContain('a')
            expect(startNodes).toContain('b')
        })

        it('should identify end nodes (no outgoing edges)', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                { id: 'c', name: 'C', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'b', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 },
                { sourceNode: 'a', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const endNodes = graph.getEndNodes()

            expect(endNodes).toHaveLength(2)
            expect(endNodes).toContain('b')
            expect(endNodes).toContain('c')
        })
    })

    describe('validation', () => {
        it('should detect isolated nodes', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B (isolated)', type: 'test', position: { x: 100, y: 0 }, parameters: {} },
                { id: 'c', name: 'C', type: 'test', position: { x: 200, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'c', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const validation = graph.validate()

            expect(validation.valid).toBe(false)
            expect(validation.errors.some(e => e.includes('isolated'))).toBe(true)
        })

        it('should accept valid graphs', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'A', type: 'test', position: { x: 0, y: 0 }, parameters: {} },
                { id: 'b', name: 'B', type: 'test', position: { x: 100, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = [
                { sourceNode: 'a', targetNode: 'b', connectionType: ConnectionType.MAIN, sourceOutput: 0, targetInput: 0 }
            ]

            const graph = new WorkflowGraph(nodes, connections)
            const validation = graph.validate()

            expect(validation.valid).toBe(true)
            expect(validation.errors).toHaveLength(0)
        })

        it('should allow single-node workflows', () => {
            const nodes: WorkflowNode[] = [
                { id: 'a', name: 'Single Node', type: 'test', position: { x: 0, y: 0 }, parameters: {} }
            ]

            const connections: NodeConnection[] = []

            const graph = new WorkflowGraph(nodes, connections)
            const validation = graph.validate()

            expect(validation.valid).toBe(true)
        })
    })
})
