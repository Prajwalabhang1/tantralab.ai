// Mock node parameter definitions
export interface NodeParameter {
    name: string
    displayName: string
    type: 'string' | 'number' | 'select' | 'multiSelect' | 'boolean' | 'date' | 'color' | 'file' | 'code' | 'json' | 'expression' | 'color-picker' | 'tag-input' | 'slider' | 'cron-builder'
    required?: boolean
    default?: any
    options?: Array<{ value: string; label: string; description?: string }>
    description?: string
    placeholder?: string
    hint?: string
    min?: number
    max?: number
    rows?: number
    displayOptions?: {
        show?: Record<string, any[]>
        hide?: Record<string, any[]>
    }
    typeOptions?: {
        multipleValues?: boolean
        password?: boolean
        editor?: 'code' | 'json' | 'html' | 'markdown'
        rows?: number
        step?: number  // For slider
        unit?: string  // For slider (e.g., 'ms', 'KB')
        markers?: number[]  // For slider custom markers
    }
}

export interface NodeDefinition {
    name: string
    displayName: string
    group: string[]
    version: number
    description: string
    defaults: {
        name: string
        color: string
    }
    inputs: string[]
    outputs: string[]
    properties: NodeParameter[]
}

// Example: HTTP Request Node Definition
export const httpRequestNode: NodeDefinition = {
    name: 'httpRequest',
    displayName: 'HTTP Request',
    group: ['transform'],
    version: 1,
    description: 'Makes an HTTP request and returns the response data',
    defaults: {
        name: 'HTTP Request',
        color: '#0066FF',
    },
    inputs: ['main'],
    outputs: ['main'],
    properties: [
        {
            name: 'method',
            displayName: 'Method',
            type: 'select',
            required: true,
            default: 'GET',
            options: [
                { value: 'GET', label: 'GET', description: 'Retrieve data from server' },
                { value: 'POST', label: 'POST', description: 'Send data to server' },
                { value: 'PUT', label: 'PUT', description: 'Update existing data' },
                { value: 'PATCH', label: 'PATCH', description: 'Partially update data' },
                { value: 'DELETE', label: 'DELETE', description: 'Delete data' },
                { value: 'HEAD', label: 'HEAD', description: 'Get headers only' },
            ],
            description: 'The HTTP method to use',
        },
        {
            name: 'url',
            displayName: 'URL',
            type: 'string',
            required: true,
            default: '',
            placeholder: 'https://api.example.com/endpoint',
            description: 'The URL to make the request to',
        },
        {
            name: 'authentication',
            displayName: 'Authentication',
            type: 'select',
            default: 'none',
            options: [
                { value: 'none', label: 'None' },
                { value: 'basicAuth', label: 'Basic Auth' },
                { value: 'bearerToken', label: 'Bearer Token' },
                { value: 'oauth2', label: 'OAuth2' },
            ],
            description: 'Authentication method to use',
        },
        {
            name: 'sendBody',
            displayName: 'Send Body',
            type: 'boolean',
            default: false,
            displayOptions: {
                show: {
                    method: ['POST', 'PUT', 'PATCH'],
                },
            },
            description: 'Whether to send a request body',
        },
        {
            name: 'bodyContentType',
            displayName: 'Body Content Type',
            type: 'select',
            default: 'json',
            options: [
                { value: 'json', label: 'JSON' },
                { value: 'form', label: 'Form Data' },
                { value: 'raw', label: 'Raw' },
            ],
            displayOptions: {
                show: {
                    sendBody: [true],
                },
            },
            description: 'Content type of the body',
        },
        {
            name: 'jsonBody',
            displayName: 'JSON Body',
            type: 'json',
            default: '{}',
            displayOptions: {
                show: {
                    sendBody: [true],
                    bodyContentType: ['json'],
                },
            },
            description: 'The JSON data to send',
            typeOptions: {
                editor: 'json',
                rows: 10,
            },
        },
        {
            name: 'timeout',
            displayName: 'Timeout (ms)',
            type: 'number',
            default: 10000,
            min: 0,
            max: 300000,
            description: 'Maximum time to wait for response',
        },
        {
            name: 'followRedirects',
            displayName: 'Follow Redirects',
            type: 'boolean',
            default: true,
            description: 'Whether to follow HTTP redirects',
        },
    ],
}

// Example: Set Variable Node
export const setVariableNode: NodeDefinition = {
    name: 'set',
    displayName: 'Set',
    group: ['transform'],
    version: 1,
    description: 'Set field values on items',
    defaults: {
        name: 'Set',
        color: '#0033AA',
    },
    inputs: ['main'],
    outputs: ['main'],
    properties: [
        {
            name: 'mode',
            displayName: 'Mode',
            type: 'select',
            default: 'manual',
            options: [
                { value: 'manual', label: 'Manual Mapping' },
                { value: 'expression', label: 'Expression' },
            ],
            description: 'How to set the values',
        },
        {
            name: 'fields',
            displayName: 'Fields to Set',
            type: 'string',
            default: '',
            placeholder: 'field1, field2',
            hint: 'Comma-separated list of fields',
            displayOptions: {
                show: {
                    mode: ['manual'],
                },
            },
        },
        {
            name: 'expression',
            displayName: 'Expression',
            type: 'expression',
            default: '{{ $json }}',
            displayOptions: {
                show: {
                    mode: ['expression'],
                },
            },
            description: 'Expression to evaluate',
        },
    ],
}

// Demo Node with Advanced Parameters
export const advancedDemoNode: NodeDefinition = {
    name: 'advancedDemo',
    displayName: 'Advanced Parameters Demo',
    group: ['transform'],
    version: 1,
    description: 'Showcases new advanced parameter types',
    defaults: {
        name: 'Advanced Demo',
        color: '#9B59B6',
    },
    inputs: ['main'],
    outputs: ['main'],
    properties: [
        {
            name: 'brandColor',
            displayName: 'Brand Color',
            type: 'color-picker',
            default: '#0066FF',
            description: 'Select your brand color from preset palettes or use custom hex',
            hint: 'Used for theming and customization',
        },
        {
            name: 'tags',
            displayName: 'Tags',
            type: 'tag-input',
            default: ['automation', 'workflow'],
            description: 'Add tags for categorization and filtering',
            placeholder: 'Type and press Enter to add tags',
        },
        {
            name: 'timeout',
            displayName: 'Request Timeout',
            type: 'slider',
            default: 5000,
            min: 1000,
            max: 30000,
            description: 'Maximum time to wait for response',
            typeOptions: {
                step: 1000,
                unit: 'ms',
                markers: [1000, 5000, 10000, 30000],
            },
        },
        {
            name: 'schedule',
            displayName: 'Cron Schedule',
            type: 'cron-builder',
            default: '0 9 * * 1-5',
            description: 'Configure when this workflow should run',
            hint: 'Use simple mode for common schedules or advanced for custom cron expressions',
        },
    ],
}

// Phase 5: Logic Nodes

// IF Node - Conditional Branching
export const ifNode: NodeDefinition = {
    name: 'if',
    displayName: 'IF',
    group: ['logic'],
    version: 1,
    description: 'Route workflow based on conditions (true/false outputs)',
    defaults: {
        name: 'IF',
        color: '#FF6B6B',
    },
    inputs: ['main'],
    outputs: ['true', 'false'],
    properties: [
        {
            name: 'mode',
            displayName: 'Mode',
            type: 'select',
            default: 'rules',
            required: true,
            options: [
                { value: 'rules', label: 'Rules', description: 'Use simple condition rules' },
                { value: 'expression', label: 'Expression', description: 'Use JavaScript expression' },
            ],
            description: 'How to evaluate the condition',
        },
        {
            name: 'field',
            displayName: 'Field',
            type: 'string',
            default: 'status',
            placeholder: 'data.status',
            displayOptions: {
                show: { mode: ['rules'] },
            },
            description: 'Field path to check (e.g., status, data.user.name)',
        },
        {
            name: 'operator',
            displayName: 'Operator',
            type: 'select',
            default: 'equals',
            options: [
                { value: 'equals', label: '= Equals' },
                { value: 'notEquals', label: '≠ Not Equals' },
                { value: 'greaterThan', label: '> Greater Than' },
                { value: 'lessThan', label: '< Less Than' },
                { value: 'greaterOrEqual', label: '≥ Greater or Equal' },
                { value: 'lessOrEqual', label: '≤ Less or Equal' },
                { value: 'contains', label: '⊃ Contains' },
                { value: 'startsWith', label: '^ Starts With' },
                { value: 'endsWith', label: '$ Ends With' },
                { value: 'exists', label: '✓ Exists' },
            ],
            displayOptions: {
                show: { mode: ['rules'] },
            },
            description: 'Comparison operator',
        },
        {
            name: 'value',
            displayName: 'Value',
            type: 'string',
            default: '',
            placeholder: 'active',
            displayOptions: {
                show: { mode: ['rules'] },
            },
            description: 'Value to compare against',
        },
        {
            name: 'expression',
            displayName: 'Expression',
            type: 'code',
            default: '$input.status === "active"',
            placeholder: '$input.status === "active" && $input.count > 10',
            displayOptions: {
                show: { mode: ['expression'] },
            },
            description: 'JavaScript expression (return true/false)',
            typeOptions: {
                rows: 4,
            },
        },
    ],
}

// Set Node - Data Transformation
export const setNode: NodeDefinition = {
    name: 'set',
    displayName: 'Set',
    group: ['data'],
    version: 2,
    description: 'Set, remove, or rename fields in your data',
    defaults: {
        name: 'Set',
        color: '#4ECDC4',
    },
    inputs: ['main'],
    outputs: ['main'],
    properties: [
        {
            name: 'mode',
            displayName: 'Mode',
            type: 'select',
            default: 'set',
            required: true,
            options: [
                { value: 'set', label: 'Set Fields', description: 'Add or update fields' },
                { value: 'remove', label: 'Remove Fields', description: 'Delete specific fields' },
                { value: 'rename', label: 'Rename Fields', description: 'Change field names' },
            ],
            description: 'What operation to perform',
        },
        {
            name: 'field',
            displayName: 'Field Name',
            type: 'string',
            default: '',
            placeholder: 'newField',
            displayOptions: {
                show: { mode: ['set', 'remove'] },
            },
            description: 'Name of the field to set/remove',
        },
        {
            name: 'value',
            displayName: 'Value',
            type: 'expression',
            default: '',
            placeholder: '$input.price * 1.1',
            displayOptions: {
                show: { mode: ['set'] },
            },
            description: 'Value to set (or expression)',
        },
        {
            name: 'oldName',
            displayName: 'Current Field Name',
            type: 'string',
            default: '',
            placeholder: 'oldFieldName',
            displayOptions: {
                show: { mode: ['rename'] },
            },
            description: 'Current field name to rename',
        },
        {
            name: 'newName',
            displayName: 'New Field Name',
            type: 'string',
            default: '',
            placeholder: 'newFieldName',
            displayOptions: {
                show: { mode: ['rename'] },
            },
            description: 'New name for the field',
        },
        {
            name: 'keepOnlySet',
            displayName: 'Keep Only Set Fields',
            type: 'boolean',
            default: false,
            displayOptions: {
                show: { mode: ['set'] },
            },
            description: 'Remove all other fields not being set',
        },
    ],
}

// Loop Node - Iteration
export const loopNode: NodeDefinition = {
    name: 'loop',
    displayName: 'Loop Over Items',
    group: ['logic'],
    version: 1,
    description: 'Iterate over array items one by one or in batches',
    defaults: {
        name: 'Loop',
        color: '#FFA726',
    },
    inputs: ['main'],
    outputs: ['loop', 'done'],
    properties: [
        {
            name: 'itemsExpression',
            displayName: 'Array to Loop Over',
            type: 'expression',
            default: '$input',
            required: true,
            placeholder: '$input.items',
            description: 'Expression that returns an array',
            hint: 'Use $input to access the input data',
        },
        {
            name: 'batchSize',
            displayName: 'Batch Size',
            type: 'number',
            default: 1,
            min: 1,
            max: 1000,
            description: 'Number of items to process at once',
        },
        {
            name: 'continueOnError',
            displayName: 'Continue on Error',
            type: 'boolean',
            default: false,
            description: 'Continue processing remaining items if one fails',
        },
    ],
}

// Code Node - JavaScript Execution
export const codeNode: NodeDefinition = {
    name: 'code',
    displayName: 'Code',
    group: ['transform'],
    version: 1,
    description: 'Execute custom JavaScript code for data transformation',
    defaults: {
        name: 'Code',
        color: '#9C27B0',
    },
    inputs: ['main'],
    outputs: ['main'],
    properties: [
        {
            name: 'code',
            displayName: 'JavaScript Code',
            type: 'code',
            required: true,
            default: '// Access input via $input\n// Return transformed data\n\nreturn $input;',
            description: 'JavaScript code to execute',
            hint: 'Available: $input, now(), randomInt(), uuid()',
            typeOptions: {
                rows: 10,
            },
        },
        {
            name: 'timeout',
            displayName: 'Timeout (ms)',
            type: 'number',
            default: 3000,
            min: 100,
            max: 30000,
            description: 'Maximum execution time',
        },
    ],
}

// Switch Node - Multi-way Branching
export const switchNode: NodeDefinition = {
    name: 'switch',
    displayName: 'Switch',
    group: ['logic'],
    version: 1,
    description: 'Route to multiple outputs based on value matching',
    defaults: {
        name: 'Switch',
        color: '#EC407A',
    },
    inputs: ['main'],
    outputs: ['0', '1', '2', 'default'],
    properties: [
        {
            name: 'mode',
            displayName: 'Mode',
            type: 'select',
            default: 'field',
            options: [
                { value: 'field', label: 'Field Value', description: 'Match field value' },
                { value: 'expression', label: 'Expression', description: 'Use JavaScript expression' },
            ],
            description: 'How to determine the switch value',
        },
        {
            name: 'field',
            displayName: 'Field to Switch On',
            type: 'string',
            default: 'status',
            placeholder: 'status',
            displayOptions: {
                show: { mode: ['field'] },
            },
            description: 'Field path to check',
        },
        {
            name: 'expression',
            displayName: 'Expression',
            type: 'expression',
            default: '$input.type',
            displayOptions: {
                show: { mode: ['expression'] },
            },
            description: 'JavaScript expression to evaluate',
        },
        {
            name: 'output0Value',
            displayName: 'Output 0 Value',
            type: 'string',
            default: '',
            placeholder: 'pending',
            description: 'Value that routes to Output 0',
        },
        {
            name: 'output1Value',
            displayName: 'Output 1 Value',
            type: 'string',
            default: '',
            placeholder: 'approved',
            description: 'Value that routes to Output 1',
        },
        {
            name: 'output2Value',
            displayName: 'Output 2 Value',
            type: 'string',
            default: '',
            placeholder: 'rejected',
            description: 'Value that routes to Output 2',
        },
    ],
}

// Merge Node - Data Combination
export const mergeNode: NodeDefinition = {
    name: 'merge',
    displayName: 'Merge',
    group: ['data'],
    version: 1,
    description: 'Combine data from multiple inputs',
    defaults: {
        name: 'Merge',
        color: '#26C6DA',
    },
    inputs: ['main', 'main'],
    outputs: ['main'],
    properties: [
        {
            name: 'mode',
            displayName: 'Mode',
            type: 'select',
            default: 'append',
            required: true,
            options: [
                { value: 'append', label: 'Append', description: 'Concatenate arrays' },
                { value: 'merge', label: 'Merge Objects', description: 'Combine object properties' },
                { value: 'combine', label: 'Combine', description: 'Keep both as nested structure' },
            ],
            description: 'How to combine the data',
        },
        {
            name: 'mergeStrategy',
            displayName: 'Merge Strategy',
            type: 'select',
            default: 'last',
            options: [
                { value: 'first', label: 'First Wins', description: 'Keep first input value on conflict' },
                { value: 'last', label: 'Last Wins', description: 'Keep last input value on conflict' },
                { value: 'combine', label: 'Combine All', description: 'Keep all values as array' },
            ],
            displayOptions: {
                show: { mode: ['merge'] },
            },
            description: 'How to resolve conflicts',
        },
    ],
}

// Registry of all node definitions
export const nodeDefinitions: Record<string, NodeDefinition> = {
    httpRequest: httpRequestNode,
    set: setNode,
    advancedDemo: advancedDemoNode,
    // Phase 5: Logic Nodes
    if: ifNode,
    loop: loopNode,
    code: codeNode,
    switch: switchNode,
    merge: mergeNode,
}

export const getNodeDefinition = (nodeType: string): NodeDefinition | undefined => {
    return nodeDefinitions[nodeType]
}
