import type { NodeParameter } from '../../../mocks/nodeDefinitions'

interface StringFieldProps {
    parameter: NodeParameter
    value: string
    onChange: (value: string) => void
    error?: string
}

export default function StringField({ parameter, value, onChange, error }: StringFieldProps) {
    const isTextarea = (parameter.typeOptions?.rows || 1) > 1

    return (
        <div className="mb-4">
            <label className="block text-sm font-medium text-text-primary mb-1.5">
                {parameter.displayName}
                {parameter.required && <span className="text-error ml-1">*</span>}
            </label>

            {parameter.description && (
                <p className="text-xs text-text-tertiary mb-2">{parameter.description}</p>
            )}

            {isTextarea ? (
                <textarea
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={parameter.placeholder}
                    rows={parameter.typeOptions?.rows || 3}
                    className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition-all resize-y ${error
                        ? 'border-error focus:border-error focus:ring-error/20'
                        : 'border-border-default focus:border-primary focus:ring-primary/20'
                        }`}
                />
            ) : (
                <input
                    type={parameter.typeOptions?.password ? 'password' : 'text'}
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={parameter.placeholder}
                    className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition-all ${error
                        ? 'border-error focus:border-error focus:ring-error/20'
                        : 'border-border-default focus:border-primary focus:ring-primary/20'
                        }`}
                />
            )}

            {parameter.hint && !error && (
                <p className="text-xs text-text-tertiary mt-1">{parameter.hint}</p>
            )}

            {error && (
                <p className="text-xs text-error mt-1">{error}</p>
            )}
        </div>
    )
}
