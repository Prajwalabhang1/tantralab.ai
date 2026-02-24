import { useState } from 'react'
import { X, Settings, FileText, Info } from 'lucide-react'
import type { NodeDefinition, NodeParameter } from '../../mocks/nodeDefinitions'
import { getNodeDefinition } from '../../mocks/nodeDefinitions'
import StringField from './parameters/StringField'
import NumberField from './parameters/NumberField'
import BooleanField from './parameters/BooleanField'
import SelectField from './parameters/SelectField'
import ExpressionField from './parameters/ExpressionField'
import ColorPickerField from './parameters/ColorPickerField'
import TagInputField from './parameters/TagInputField'
import SliderField from './parameters/SliderField'
import CronBuilderField from './parameters/CronBuilderField'
import Button from '../ui/Button'

interface NodeConfigPanelProps {
    nodeId: string
    nodeType: string
    onClose: () => void
    onSave: (nodeId: string, parameterValues: Record<string, any>) => void
}

export default function NodeConfigPanel({ nodeId, nodeType, onClose, onSave }: NodeConfigPanelProps) {
    const [activeTab, setActiveTab] = useState<'parameters' | 'settings' | 'notes'>('parameters')
    const [parameterValues, setParameterValues] = useState<Record<string, any>>({})
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [hasChanges, setHasChanges] = useState(false)

    const nodeDefinition = getNodeDefinition(nodeType)

    if (!nodeDefinition) {
        return (
            <div className="w-96 h-full bg-white border-l border-border-default p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-text-primary">Node Not Found</h2>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-lg hover:bg-bg-hover text-text-tertiary hover:text-text-primary transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <p className="text-text-secondary">Unable to load configuration for this node type.</p>
            </div>
        )
    }

    // Check which fields should be visible based on display options
    const shouldShowField = (parameter: NodeParameter): boolean => {
        if (!parameter.displayOptions) return true

        // Check show conditions
        if (parameter.displayOptions.show) {
            for (const [fieldName, values] of Object.entries(parameter.displayOptions.show)) {
                const currentValue = parameterValues[fieldName]
                if (!values.includes(currentValue)) {
                    return false
                }
            }
        }

        // Check hide conditions
        if (parameter.displayOptions.hide) {
            for (const [fieldName, values] of Object.entries(parameter.displayOptions.hide)) {
                const currentValue = parameterValues[fieldName]
                if (values.includes(currentValue)) {
                    return false
                }
            }
        }

        return true
    }

    const validateField = (parameter: NodeParameter, value: any): string | undefined => {
        if (parameter.required && (value === undefined || value === null || value === '')) {
            return `${parameter.displayName} is required`
        }

        if (parameter.type === 'number') {
            if (parameter.min !== undefined && value < parameter.min) {
                return `Value must be at least ${parameter.min}`
            }
            if (parameter.max !== undefined && value > parameter.max) {
                return `Value must be at most ${parameter.max}`
            }
        }

        return undefined
    }

    const handleValueChange = (parameterName: string, value: any) => {
        setParameterValues(prev => ({ ...prev, [parameterName]: value }))
        setHasChanges(true)

        // Clear error for this field
        setErrors(prev => {
            const newErrors = { ...prev }
            delete newErrors[parameterName]
            return newErrors
        })
    }

    const handleSave = () => {
        // Validate all required fields
        const newErrors: Record<string, string> = {}

        nodeDefinition.properties.forEach(parameter => {
            if (shouldShowField(parameter)) {
                const error = validateField(parameter, parameterValues[parameter.name])
                if (error) {
                    newErrors[parameter.name] = error
                }
            }
        })

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }

        onSave(nodeId, parameterValues)
        setHasChanges(false)
    }

    const handleCancel = () => {
        if (hasChanges) {
            if (confirm('You have unsaved changes. Are you sure you want to discard them?')) {
                onClose()
            }
        } else {
            onClose()
        }
    }

    const renderField = (parameter: NodeParameter) => {
        const value = parameterValues[parameter.name] ?? parameter.default
        const error = errors[parameter.name]

        switch (parameter.type) {
            case 'string':
                return (
                    <StringField
                        key={parameter.name}
                        parameter={parameter}
                        value={value}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'number':
                return (
                    <NumberField
                        key={parameter.name}
                        parameter={parameter}
                        value={value}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'boolean':
                return (
                    <BooleanField
                        key={parameter.name}
                        parameter={parameter}
                        value={value ?? false}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                    />
                )

            case 'select':
                return (
                    <SelectField
                        key={parameter.name}
                        parameter={parameter}
                        value={value}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'expression':
                return (
                    <ExpressionField
                        key={parameter.name}
                        parameter={parameter}
                        value={value}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'color-picker':
                return (
                    <ColorPickerField
                        key={parameter.name}
                        parameter={parameter}
                        value={value}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'tag-input':
                return (
                    <TagInputField
                        key={parameter.name}
                        parameter={parameter}
                        value={value || []}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'slider':
                return (
                    <SliderField
                        key={parameter.name}
                        parameter={parameter}
                        value={value || parameter.default || parameter.min || 0}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'cron-builder':
                return (
                    <CronBuilderField
                        key={parameter.name}
                        parameter={parameter}
                        value={value}
                        onChange={(val) => handleValueChange(parameter.name, val)}
                        error={error}
                    />
                )

            case 'json':
            case 'code':
                return (
                    <div key={parameter.name} className="mb-4">
                        <label className="block text-sm font-medium text-text-primary mb-1.5">
                            {parameter.displayName}
                            {parameter.required && <span className="text-error ml-1">*</span>}
                        </label>
                        {parameter.description && (
                            <p className="text-xs text-text-tertiary mb-2">{parameter.description}</p>
                        )}
                        <textarea
                            value={value || ''}
                            onChange={(e) => handleValueChange(parameter.name, e.target.value)}
                            placeholder={parameter.placeholder}
                            rows={parameter.typeOptions?.rows || 6}
                            className="w-full px-3 py-2 rounded-lg border border-border-default text-sm font-mono focus:outline-none focus:ring-2 focus:border-primary focus:ring-primary/20 transition-all resize-y"
                        />
                        <p className="text-xs text-text-tertiary mt-1">Monaco editor integration coming soon</p>
                    </div>
                )

            default:
                return null
        }
    }

    return (
        <div className="w-96 h-full bg-white border-l border-border-default flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-default">
                <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-semibold text-text-primary truncate">
                        {nodeDefinition.displayName}
                    </h2>
                    <p className="text-xs text-text-tertiary truncate">{nodeDefinition.description}</p>
                </div>
                <button
                    onClick={handleCancel}
                    className="ml-4 p-1 rounded-lg hover:bg-bg-hover text-text-tertiary hover:text-text-primary transition-colors flex-shrink-0"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border-default px-6">
                <button
                    onClick={() => setActiveTab('parameters')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'parameters'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-text-secondary hover:text-text-primary'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        <Settings className="w-4 h-4" />
                        Parameters
                    </div>
                </button>
                <button
                    onClick={() => setActiveTab('settings')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'settings'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-text-secondary hover:text-text-primary'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        <Info className="w-4 h-4" />
                        Settings
                    </div>
                </button>
                <button
                    onClick={() => setActiveTab('notes')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'notes'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-text-secondary hover:text-text-primary'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Notes
                    </div>
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
                {activeTab === 'parameters' && (
                    <div>
                        {nodeDefinition.properties
                            .filter(shouldShowField)
                            .map((parameter) => renderField(parameter))}
                    </div>
                )}

                {activeTab === 'settings' && (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-text-primary mb-1.5">
                                Node Name
                            </label>
                            <input
                                type="text"
                                defaultValue={nodeDefinition.defaults.name}
                                className="w-full px-3 py-2 rounded-lg border border-border-default text-sm focus:outline-none focus:ring-2 focus:border-primary focus:ring-primary/20 transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-primary mb-1.5">
                                Node Color
                            </label>
                            <input
                                type="color"
                                defaultValue={nodeDefinition.defaults.color}
                                className="w-full h-10 rounded-lg border border-border-default cursor-pointer"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-primary mb-1.5">
                                Always Output Data
                            </label>
                            <p className="text-xs text-text-tertiary mb-2">
                                Output empty results even when there's no data
                            </p>
                            <BooleanField
                                parameter={{
                                    name: 'alwaysOutputData',
                                    displayName: '',
                                    type: 'boolean',
                                    default: false,
                                }}
                                value={false}
                                onChange={() => { }}
                            />
                        </div>
                    </div>
                )}

                {activeTab === 'notes' && (
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1.5">
                            Add notes to this node
                        </label>
                        <p className="text-xs text-text-tertiary mb-2">
                            These notes are only visible to you and help document your workflow
                        </p>
                        <textarea
                            placeholder="Enter notes here..."
                            rows={10}
                            className="w-full px-3 py-2 rounded-lg border border-border-default text-sm focus:outline-none focus:ring-2 focus:border-primary focus:ring-primary/20 transition-all resize-y"
                        />
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-default">
                <Button variant="tertiary" onClick={handleCancel}>
                    Cancel
                </Button>
                <Button onClick={handleSave} disabled={!hasChanges}>
                    Save
                </Button>
            </div>
        </div>
    )
}
