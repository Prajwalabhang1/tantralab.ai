import { useState, useRef, useEffect } from 'react'
import { ChevronRight, Code2, Variable, Zap } from 'lucide-react'
import type { NodeParameter } from '../../../mocks/nodeDefinitions'
import {
    expressionVariables,
    expressionFunctions,
    evaluateExpression,
    extractVariables,
    getFunctionsByCategory,
    type ExpressionContext
} from '../../../mocks/expressionEngine'

interface ExpressionFieldProps {
    parameter: NodeParameter
    value: string
    onChange: (value: string) => void
    error?: string
}

export default function ExpressionField({ parameter, value, onChange, error }: ExpressionFieldProps) {
    const [showHelpers, setShowHelpers] = useState(true)
    const [activeTab, setActiveTab] = useState<'variables' | 'functions'>('variables')
    const [preview, setPreview] = useState<string>('')
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    // Mock context for evaluation
    const mockContext: ExpressionContext = {
        $json: {
            id: '123',
            name: 'John Doe',
            email: 'john@example.com',
            status: 'active',
            price: 19.99,
            tags: 'javascript,typescript,react'
        },
        $node: {},
        $parameter: {},
        $env: {},
        $now: new Date().toISOString()
    }

    // Update preview when value changes
    useEffect(() => {
        if (value) {
            const result = evaluateExpression(value, mockContext)
            setPreview(result)
        } else {
            setPreview('')
        }
    }, [value])

    const insertAtCursor = (text: string) => {
        if (!textareaRef.current) return

        const textarea = textareaRef.current
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const currentValue = value || ''

        const newValue = currentValue.substring(0, start) + text + currentValue.substring(end)
        onChange(newValue)

        // Set cursor position after inserted text
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(start + text.length, start + text.length)
        }, 0)
    }

    const functionsByCategory = getFunctionsByCategory()
    const referencedVars = extractVariables(value || '')

    return (
        <div className="mb-4">
            <label className="block text-sm font-medium text-text-primary mb-1.5">
                {parameter.displayName}
                {parameter.required && <span className="text-error ml-1">*</span>}
            </label>

            {parameter.description && (
                <p className="text-xs text-text-tertiary mb-2">{parameter.description}</p>
            )}

            <div className="grid grid-cols-2 gap-3">
                {/* Editor */}
                <div className="space-y-2">
                    <div className="relative">
                        <textarea
                            ref={textareaRef}
                            value={value || ''}
                            onChange={(e) => onChange(e.target.value)}
                            placeholder="{{ $json.fieldName }}"
                            rows={6}
                            className={`w-full px-3 py-2 rounded-lg border text-sm font-mono focus:outline-none focus:ring-2 transition-all resize-y ${error
                                ? 'border-error focus:border-error focus:ring-error/20'
                                : 'border-border-default focus:border-primary focus:ring-primary/20'
                                }`}
                        />
                        <div className="absolute top-2 right-2">
                            <button
                                onClick={() => setShowHelpers(!showHelpers)}
                                className="p-1 rounded hover:bg-bg-hover text-text-tertiary"
                                title="Toggle helpers"
                            >
                                <Code2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Preview */}
                    {preview && (
                        <div className="p-3 rounded-lg bg-bg-hover border border-border-default">
                            <div className="flex items-center gap-2 mb-1">
                                <div className="text-xs font-medium text-text-secondary">Preview:</div>
                                {referencedVars.length > 0 && (
                                    <div className="text-xs text-text-tertiary">
                                        Using: {referencedVars.join(', ')}
                                    </div>
                                )}
                            </div>
                            <div className={`text-sm font-mono ${preview.startsWith('Error:') ? 'text-error' : 'text-text-primary'}`}>
                                {preview}
                            </div>
                        </div>
                    )}

                    {error && (
                        <p className="text-xs text-error">{error}</p>
                    )}
                </div>

                {/* Helpers Panel */}
                {showHelpers && (
                    <div className="border border-border-default rounded-lg overflow-hidden">
                        {/* Tabs */}
                        <div className="flex border-b border-border-default bg-bg-hover">
                            <button
                                onClick={() => setActiveTab('variables')}
                                className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${activeTab === 'variables'
                                    ? 'bg-white text-primary border-b-2 border-primary'
                                    : 'text-text-secondary hover:text-text-primary'
                                    }`}
                            >
                                <div className="flex items-center justify-center gap-1.5">
                                    <Variable className="w-3.5 h-3.5" />
                                    Variables
                                </div>
                            </button>
                            <button
                                onClick={() => setActiveTab('functions')}
                                className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${activeTab === 'functions'
                                    ? 'bg-white text-primary border-b-2 border-primary'
                                    : 'text-text-secondary hover:text-text-primary'
                                    }`}
                            >
                                <div className="flex items-center justify-center gap-1.5">
                                    <Zap className="w-3.5 h-3.5" />
                                    Functions
                                </div>
                            </button>
                        </div>

                        {/* Content */}
                        <div className="h-64 overflow-y-auto p-2">
                            {activeTab === 'variables' && (
                                <div className="space-y-1">
                                    {expressionVariables.map((variable) => (
                                        <div key={variable.name}>
                                            <button
                                                onClick={() => insertAtCursor(`{{ ${variable.name} }}`)}
                                                className="w-full text-left px-2 py-1.5 rounded hover:bg-bg-hover transition-colors group"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="font-mono text-xs text-primary">{variable.name}</div>
                                                    <ChevronRight className="w-3 h-3 text-text-tertiary group-hover:text-primary" />
                                                </div>
                                                <div className="text-xs text-text-tertiary mt-0.5">{variable.description}</div>
                                            </button>

                                            {/* Properties */}
                                            {variable.properties.length > 0 && (
                                                <div className="ml-4 mt-1 space-y-0.5">
                                                    {variable.properties.map((prop) => (
                                                        <button
                                                            key={prop.name}
                                                            onClick={() => insertAtCursor(`{{ ${variable.name}.${prop.name} }}`)}
                                                            className="w-full text-left px-2 py-1 rounded hover:bg-primary-light/50 transition-colors text-xs"
                                                        >
                                                            <span className="font-mono text-text-secondary">.{prop.name}</span>
                                                            <span className="text-text-tertiary ml-2">({prop.type})</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {activeTab === 'functions' && (
                                <div className="space-y-3">
                                    {Object.entries(functionsByCategory).map(([category, functions]) => (
                                        <div key={category}>
                                            <div className="text-xs font-semibold text-text-secondary mb-1 px-2">
                                                {category}
                                            </div>
                                            <div className="space-y-0.5">
                                                {functions.map((fn) => (
                                                    <button
                                                        key={fn.name}
                                                        onClick={() => insertAtCursor(fn.example)}
                                                        className="w-full text-left px-2 py-1.5 rounded hover:bg-bg-hover transition-colors"
                                                    >
                                                        <div className="font-mono text-xs text-primary">{fn.name}()</div>
                                                        <div className="text-xs text-text-tertiary mt-0.5">{fn.description}</div>
                                                        <div className="font-mono text-xs text-text-secondary mt-1 opacity-60">
                                                            {fn.example}
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {parameter.hint && !error && (
                <p className="text-xs text-text-tertiary mt-1">{parameter.hint}</p>
            )}
        </div>
    )
}
