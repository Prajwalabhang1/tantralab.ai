import { useState } from 'react'
import type { NodeParameter } from '../../../mocks/nodeDefinitions'
import { ChevronDown } from 'lucide-react'

interface SelectFieldProps {
    parameter: NodeParameter
    value: string
    onChange: (value: string) => void
    error?: string
}

export default function SelectField({ parameter, value, onChange, error }: SelectFieldProps) {
    const [isOpen, setIsOpen] = useState(false)

    const selectedOption = parameter.options?.find(opt => opt.value === value)

    return (
        <div className="mb-4">
            <label className="block text-sm font-medium text-text-primary mb-1.5">
                {parameter.displayName}
                {parameter.required && <span className="text-error ml-1">*</span>}
            </label>

            {parameter.description && (
                <p className="text-xs text-text-tertiary mb-2">{parameter.description}</p>
            )}

            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className={`w-full px-3 py-2 rounded-lg border text-sm text-left focus:outline-none focus:ring-2 transition-all flex items-center justify-between ${error
                        ? 'border-error focus:border-error focus:ring-error/20'
                        : 'border-border-default focus:border-primary focus:ring-primary/20'
                        }`}
                >
                    <span className={selectedOption ? 'text-text-primary' : 'text-text-tertiary'}>
                        {selectedOption?.label || parameter.placeholder || 'Select...'}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-text-tertiary transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                    <>
                        <div
                            className="fixed inset-0 z-10"
                            onClick={() => setIsOpen(false)}
                        />
                        <div className="absolute z-20 w-full mt-1 bg-white border border-border-default rounded-lg shadow-lg max-h-60 overflow-auto">
                            {parameter.options?.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(option.value)
                                        setIsOpen(false)
                                    }}
                                    className={`w-full px-3 py-2 text-left text-sm hover:bg-bg-hover transition-colors ${value === option.value ? 'bg-primary-light text-primary' : 'text-text-primary'
                                        }`}
                                >
                                    <div>
                                        <div className="font-medium">{option.label}</div>
                                        {option.description && (
                                            <div className="text-xs text-text-tertiary mt-0.5">{option.description}</div>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {parameter.hint && !error && (
                <p className="text-xs text-text-tertiary mt-1">{parameter.hint}</p>
            )}

            {error && (
                <p className="text-xs text-error mt-1">{error}</p>
            )}
        </div>
    )
}
