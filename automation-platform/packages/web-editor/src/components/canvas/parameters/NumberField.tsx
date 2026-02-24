import type { NodeParameter } from '../../../mocks/nodeDefinitions'

interface NumberFieldProps {
    parameter: NodeParameter
    value: number
    onChange: (value: number) => void
    error?: string
}

export default function NumberField({ parameter, value, onChange, error }: NumberFieldProps) {
    return (
        <div className="mb-4">
            <label className="block text-sm font-medium text-text-primary mb-1.5">
                {parameter.displayName}
                {parameter.required && <span className="text-error ml-1">*</span>}
            </label>

            {parameter.description && (
                <p className="text-xs text-text-tertiary mb-2">{parameter.description}</p>
            )}

            <input
                type="number"
                value={value ?? ''}
                onChange={(e) => onChange(Number(e.target.value))}
                placeholder={parameter.placeholder}
                min={parameter.min}
                max={parameter.max}
                className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition-all ${error
                    ? 'border-error focus:border-error focus:ring-error/20'
                    : 'border-border-default focus:border-primary focus:ring-primary/20'
                    }`}
            />

            {parameter.hint && !error && (
                <p className="text-xs text-text-tertiary mt-1">{parameter.hint}</p>
            )}

            {error && (
                <p className="text-xs text-error mt-1">{error}</p>
            )}
        </div>
    )
}
