import type { NodeParameter } from '../../../mocks/nodeDefinitions'

interface BooleanFieldProps {
    parameter: NodeParameter
    value: boolean
    onChange: (value: boolean) => void
}

export default function BooleanField({ parameter, value, onChange }: BooleanFieldProps) {
    return (
        <div className="mb-4">
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-text-primary mb-0.5">
                        {parameter.displayName}
                    </label>
                    {parameter.description && (
                        <p className="text-xs text-text-tertiary">{parameter.description}</p>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => onChange(!value)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${value ? 'bg-primary' : 'bg-border-medium'
                        }`}
                >
                    <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${value ? 'translate-x-6' : 'translate-x-1'
                            }`}
                    />
                </button>
            </div>

            {parameter.hint && (
                <p className="text-xs text-text-tertiary mt-1">{parameter.hint}</p>
            )}
        </div>
    )
}
