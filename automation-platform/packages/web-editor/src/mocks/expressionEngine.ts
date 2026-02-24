// Mock expression evaluation engine
export interface ExpressionContext {
    $json: Record<string, any>
    $node: Record<string, any>
    $parameter: Record<string, any>
    $env: Record<string, string>
    $now: string
}

// Available variables for autocomplete
export const expressionVariables = [
    {
        name: '$json',
        description: 'Data from the current node execution',
        type: 'object',
        properties: [
            { name: 'id', type: 'string', description: 'Item ID' },
            { name: 'name', type: 'string', description: 'Item name' },
            { name: 'email', type: 'string', description: 'Email address' },
            { name: 'status', type: 'string', description: 'Item status' },
        ]
    },
    {
        name: '$node',
        description: 'Data from other nodes in the workflow',
        type: 'object',
        properties: []
    },
    {
        name: '$parameter',
        description: 'Current node parameters',
        type: 'object',
        properties: []
    },
    {
        name: '$env',
        description: 'Environment variables',
        type: 'object',
        properties: []
    },
    {
        name: '$now',
        description: 'Current timestamp',
        type: 'string',
        properties: []
    }
]

// Available functions for autocomplete
export const expressionFunctions = [
    // String functions
    {
        name: 'uppercase',
        category: 'String',
        signature: 'uppercase(text: string): string',
        description: 'Convert text to uppercase',
        example: '{{ $json.name.uppercase() }}'
    },
    {
        name: 'lowercase',
        category: 'String',
        signature: 'lowercase(text: string): string',
        description: 'Convert text to lowercase',
        example: '{{ $json.name.lowercase() }}'
    },
    {
        name: 'trim',
        category: 'String',
        signature: 'trim(text: string): string',
        description: 'Remove whitespace from both ends',
        example: '{{ $json.name.trim() }}'
    },
    {
        name: 'split',
        category: 'String',
        signature: 'split(text: string, separator: string): string[]',
        description: 'Split string into array',
        example: '{{ $json.tags.split(",") }}'
    },

    // Date functions
    {
        name: 'formatDate',
        category: 'Date',
        signature: 'formatDate(date: string, format: string): string',
        description: 'Format date string',
        example: '{{ $now.formatDate("YYYY-MM-DD") }}'
    },
    {
        name: 'addDays',
        category: 'Date',
        signature: 'addDays(date: string, days: number): string',
        description: 'Add days to date',
        example: '{{ $now.addDays(7) }}'
    },
    {
        name: 'diffDays',
        category: 'Date',
        signature: 'diffDays(date1: string, date2: string): number',
        description: 'Calculate days between dates',
        example: '{{ diffDays($json.startDate, $json.endDate) }}'
    },

    // Math functions
    {
        name: 'round',
        category: 'Math',
        signature: 'round(num: number, decimals?: number): number',
        description: 'Round number to decimals',
        example: '{{ $json.price.round(2) }}'
    },
    {
        name: 'floor',
        category: 'Math',
        signature: 'floor(num: number): number',
        description: 'Round down to integer',
        example: '{{ $json.value.floor() }}'
    },
    {
        name: 'ceil',
        category: 'Math',
        signature: 'ceil(num: number): number',
        description: 'Round up to integer',
        example: '{{ $json.value.ceil() }}'
    },
    {
        name: 'random',
        category: 'Math',
        signature: 'random(): number',
        description: 'Generate random number 0-1',
        example: '{{ random() }}'
    },

    // Array functions
    {
        name: 'map',
        category: 'Array',
        signature: 'map(array: any[], callback: function): any[]',
        description: 'Transform array elements',
        example: '{{ $json.items.map(item => item.id) }}'
    },
    {
        name: 'filter',
        category: 'Array',
        signature: 'filter(array: any[], callback: function): any[]',
        description: 'Filter array elements',
        example: '{{ $json.items.filter(item => item.active) }}'
    },
    {
        name: 'find',
        category: 'Array',
        signature: 'find(array: any[], callback: function): any',
        description: 'Find first matching element',
        example: '{{ $json.items.find(item => item.id === 1) }}'
    },
    {
        name: 'length',
        category: 'Array',
        signature: 'length(array: any[]): number',
        description: 'Get array length',
        example: '{{ $json.items.length() }}'
    }
]

// Mock expression evaluator (client-side for demo)
export const evaluateExpression = (expression: string, context: ExpressionContext): string => {
    try {
        // Remove {{ }} wrapper if present
        let expr = expression.trim()
        if (expr.startsWith('{{') && expr.endsWith('}}')) {
            expr = expr.slice(2, -2).trim()
        }

        // Simple variable replacements
        let result = expr

        // Replace $json variables
        result = result.replace(/\$json\.(\w+)/g, (_, key) => {
            const value = context.$json[key]
            return typeof value === 'string' ? `"${value}"` : String(value)
        })

        // Replace $now
        result = result.replace(/\$now/g, `"${context.$now}"`)

        // Replace $parameter variables
        result = result.replace(/\$parameter\.(\w+)/g, (_, key) => {
            const value = context.$parameter[key]
            return typeof value === 'string' ? `"${value}"` : String(value)
        })

        // Mock function implementations
        result = result.replace(/\.uppercase\(\)/g, '.toUpperCase()')
        result = result.replace(/\.lowercase\(\)/g, '.toLowerCase()')
        result = result.replace(/\.trim\(\)/g, '.trim()')

        // Try to evaluate safely (limited eval for demo)
        // In production, use a proper expression parser/evaluator
        const evalResult = new Function(`return ${result}`)()

        return String(evalResult)
    } catch (error) {
        return `Error: ${error instanceof Error ? error.message : 'Invalid expression'}`
    }
}

// Extract variables referenced in expression
export const extractVariables = (expression: string): string[] => {
    const matches = expression.match(/\$(?:json|node|parameter|env|now)(?:\.\w+)?/g)
    return matches ? Array.from(new Set(matches)) : []
}

// Group functions by category
export const getFunctionsByCategory = () => {
    const grouped: Record<string, typeof expressionFunctions> = {}

    expressionFunctions.forEach(fn => {
        if (!grouped[fn.category]) {
            grouped[fn.category] = []
        }
        grouped[fn.category].push(fn)
    })

    return grouped
}
