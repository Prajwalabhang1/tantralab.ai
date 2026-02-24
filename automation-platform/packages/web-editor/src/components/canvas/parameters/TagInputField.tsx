import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import type { NodeParameter } from '../../../mocks/nodeDefinitions'

interface TagInputFieldProps {
    parameter: NodeParameter
    value: string[]
    onChange: (value: string[]) => void
    error?: string
}

export default function TagInputField({ parameter, value = [], onChange, error }: TagInputFieldProps) {
    const [inputValue, setInputValue] = useState('')
    const [isFocused, setIsFocused] = useState(false)

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            addTag()
        } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
            // Remove last tag when backspace is pressed with empty input
            removeTag(value.length - 1)
        }
    }

    const addTag = () => {
        const trimmed = inputValue.trim()
        if (trimmed && !value.includes(trimmed)) {
            onChange([...value, trimmed])
            setInputValue('')
        }
    }

    const removeTag = (index: number) => {
        onChange(value.filter((_, i) => i !== index))
    }

    return (
        <div className="space-y-2">
            {/* Label */}
            <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-text-primary">
                    {parameter.displayName}
                    {parameter.required && <span className="text-error ml-1">*</span>}
                </label>
            </div>

            {/* Description */}
            {parameter.description && (
                <p className="text-xs text-text-tertiary">{parameter.description}</p>
            )}

            {/* Tag Input Container */}
            <div
                className={`min-h-[42px] px-3 py-2 border rounded-lg transition-colors ${isFocused
                    ? 'border-primary ring-2 ring-primary/20'
                    : error
                        ? 'border-error'
                        : 'border-border-default hover:border-primary/50'
                    } bg-white`}
            >
                <div className="flex flex-wrap gap-2">
                    {/* Existing Tags */}
                    {value.map((tag, index) => (
                        <div
                            key={index}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary-light text-primary rounded-md text-sm font-medium group"
                        >
                            <span>{tag}</span>
                            <button
                                type="button"
                                onClick={() => removeTag(index)}
                                className="hover:bg-primary/20 rounded p-0.5 transition-colors"
                                aria-label={`Remove ${tag}`}
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    ))}

                    {/* Input Field */}
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => {
                            setIsFocused(false)
                            if (inputValue.trim()) {
                                addTag()
                            }
                        }}
                        placeholder={value.length === 0 ? (parameter.placeholder || 'Type and press Enter...') : ''}
                        className="flex-1 min-w-[120px] outline-none text-sm text-text-primary placeholder:text-text-tertiary bg-transparent"
                    />
                </div>
            </div>

            {/* Helper Text */}
            <p className="text-xs text-text-tertiary">
                Press <kbd className="px-1.5 py-0.5 bg-bg-hover rounded text-xs font-mono">Enter</kbd> or{' '}
                <kbd className="px-1.5 py-0.5 bg-bg-hover rounded text-xs font-mono">,</kbd> to add tags
            </p>

            {/* Tag Count */}
            {value.length > 0 && (
                <p className="text-xs text-text-secondary">
                    {value.length} tag{value.length !== 1 ? 's' : ''}
                </p>
            )}

            {/* Error Message */}
            {error && (
                <p className="text-xs text-error mt-1">{error}</p>
            )}

            {/* Hint */}
            {parameter.hint && !error && (
                <p className="text-xs text-text-tertiary italic">{parameter.hint}</p>
            )}
        </div>
    )
}
