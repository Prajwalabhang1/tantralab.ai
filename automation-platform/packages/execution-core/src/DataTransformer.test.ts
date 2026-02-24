/**
 * DataTransformer Tests
 * Test suite for data transformation utilities
 */

import { describe, it, expect } from 'vitest'
import { DataTransformer } from './DataTransformer'
import { NodeExecutionData } from '@automation/workflow-engine'

describe('DataTransformer', () => {
    let transformer: DataTransformer

    beforeEach(() => {
        transformer = new DataTransformer()
    })

    describe('array operations', () => {
        it('should map data', () => {
            const data: NodeExecutionData[] = [
                { json: { value: 1 } },
                { json: { value: 2 } },
                { json: { value: 3 } }
            ]

            const result = transformer.map(data, (item) => ({
                json: { doubled: item.json.value * 2 }
            }))

            expect(result).toHaveLength(3)
            expect(result[0].json.doubled).toBe(2)
            expect(result[1].json.doubled).toBe(4)
            expect(result[2].json.doubled).toBe(6)
        })

        it('should filter data', () => {
            const data: NodeExecutionData[] = [
                { json: { age: 15 } },
                { json: { age: 25 } },
                { json: { age: 35 } }
            ]

            const result = transformer.filter(data, (item) => item.json.age >= 18)

            expect(result).toHaveLength(2)
            expect(result[0].json.age).toBe(25)
            expect(result[1].json.age).toBe(35)
        })

        it('should sort data', () => {
            const data: NodeExecutionData[] = [
                { json: { name: 'Charlie', score: 85 } },
                { json: { name: 'Alice', score: 95 } },
                { json: { name: 'Bob', score: 90 } }
            ]

            const result = transformer.sort(data, (a, b) => b.json.score - a.json.score)

            expect(result[0].json.name).toBe('Alice')
            expect(result[1].json.name).toBe('Bob')
            expect(result[2].json.name).toBe('Charlie')
        })

        it('should reduce data', () => {
            const data: NodeExecutionData[] = [
                { json: { amount: 10 } },
                { json: { amount: 20 } },
                { json: { amount: 30 } }
            ]

            const result = transformer.reduce(
                data,
                (acc, item) => acc + item.json.amount,
                0
            )

            expect(result).toBe(60)
        })

        it('should get unique values', () => {
            const data: NodeExecutionData[] = [
                { json: { category: 'A' } },
                { json: { category: 'B' } },
                { json: { category: 'A' } },
                { json: { category: 'C' } },
                { json: { category: 'B' } }
            ]

            const result = transformer.unique(data, (item) => item.json.category)

            expect(result).toHaveLength(3)
        })
    })

    describe('data grouping', () => {
        it('should group by key', () => {
            const data: NodeExecutionData[] = [
                { json: { department: 'Sales', employee: 'John' } },
                { json: { department: 'IT', employee: 'Jane' } },
                { json: { department: 'Sales', employee: 'Bob' } },
                { json: { department: 'IT', employee: 'Alice' } }
            ]

            const result = transformer.groupBy(data, (item) => item.json.department)

            expect(result.size).toBe(2)
            expect(result.get('Sales')).toHaveLength(2)
            expect(result.get('IT')).toHaveLength(2)
        })

        it('should chunk data', () => {
            const data: NodeExecutionData[] = [
                { json: { id: 1 } },
                { json: { id: 2 } },
                { json: { id: 3 } },
                { json: { id: 4 } },
                { json: { id: 5 } }
            ]

            const result = transformer.chunk(data, 2)

            expect(result).toHaveLength(3)
            expect(result[0]).toHaveLength(2)
            expect(result[1]).toHaveLength(2)
            expect(result[2]).toHaveLength(1)
        })
    })

    describe('data extraction', () => {
        it('should pluck specific field', () => {
            const data: NodeExecutionData[] = [
                { json: { name: 'John', age: 30 } },
                { json: { name: 'Jane', age: 25 } }
            ]

            const result = transformer.pluck(data, 'name')

            expect(result).toEqual(['John', 'Jane'])
        })

        it('should flatten nested arrays', () => {
            const data: NodeExecutionData[] = [
                { json: { items: [1, 2] } },
                { json: { items: [3, 4] } }
            ]

            const result = transformer.flatten(data, (item) => item.json.items)

            expect(result).toEqual([1, 2, 3, 4])
        })
    })

    describe('data aggregation', () => {
        it('should calculate sum', () => {
            const data: NodeExecutionData[] = [
                { json: { price: 10 } },
                { json: { price: 20 } },
                { json: { price: 30 } }
            ]

            const result = transformer.sum(data, (item) => item.json.price)

            expect(result).toBe(60)
        })

        it('should calculate average', () => {
            const data: NodeExecutionData[] = [
                { json: { score: 80 } },
                { json: { score: 90 } },
                { json: { score: 70 } }
            ]

            const result = transformer.average(data, (item) => item.json.score)

            expect(result).toBe(80)
        })

        it('should find min value', () => {
            const data: NodeExecutionData[] = [
                { json: { value: 50 } },
                { json: { value: 20 } },
                { json: { value: 80 } }
            ]

            const result = transformer.min(data, (item) => item.json.value)

            expect(result).toBe(20)
        })

        it('should find max value', () => {
            const data: NodeExecutionData[] = [
                { json: { value: 50 } },
                { json: { value: 20 } },
                { json: { value: 80 } }
            ]

            const result = transformer.max(data, (item) => item.json.value)

            expect(result).toBe(80)
        })
    })

    describe('edge cases', () => {
        it('should handle empty arrays', () => {
            const empty: NodeExecutionData[] = []

            expect(transformer.map(empty, (item) => item)).toEqual([])
            expect(transformer.filter(empty, () => true)).toEqual([])
            expect(transformer.sum(empty, () => 0)).toBe(0)
            expect(transformer.average(empty, () => 0)).toBe(0)
        })

        it('should handle single item', () => {
            const single: NodeExecutionData[] = [{ json: { value: 42 } }]

            expect(transformer.map(single, (item) => item)).toHaveLength(1)
            expect(transformer.sum(single, (item) => item.json.value)).toBe(42)
            expect(transformer.average(single, (item) => item.json.value)).toBe(42)
        })
    })
})
