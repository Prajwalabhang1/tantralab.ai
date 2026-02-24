import { useState } from 'react'
import type { NodeParameter } from '../../../mocks/nodeDefinitions'

interface SliderFieldProps {
    parameter: NodeParameter
    value: number
    onChange: (value: number) => void
    error?: string
}

export default function SliderField({ parameter, value, onChange, error }: SliderFieldProps) {
    const min = parameter.min ?? 0
    const max = parameter.max ?? 100
    const step = parameter.typeOptions?.step ?? 1
    const unit = parameter.typeOptions?.unit || ''
    const markers = parameter.typeOptions?.markers as number[] || []

    const [isDragging, setIsDragging] = useState(false)

    // Calculate percentage for slider fill
    const percentage = ((value - min) / (max - min)) * 100

    // Generate marker positions if not provided
    const defaultMarkers = markers.length > 0 ? markers : [min, (min + max) / 2, max]

    return (
        <div className="space-y-2">
            {/* Label with Value */}
            <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-text-primary">
                    {parameter.displayName}
                    {parameter.required && <span className="text-error ml-1">*</span>}
                </label>
                <div className="flex items-center gap-2">
                    <input
                        type="number"
                        value={value}
                        onChange={(e) => onChange(Number(e.target.value))}
                        min={min}
                        max={max}
                        step={step}
                        className="w-20 px-2 py-1 text-sm text-right border border-border-default rounded focus:outline-none focus:border-primary"
                    />
                    {unit && <span className="text-sm text-text-secondary">{unit}</span>}
                </div>
            </div>

            {/* Description */}
            {parameter.description && (
                <p className="text-xs text-text-tertiary">{parameter.description}</p>
            )}

            {/* Slider Container */}
            <div className="pt-2 pb-4">
                <div className="relative">
                    {/* Track Background */}
                    <div className="h-2 bg-bg-hover rounded-full relative">
                        {/* Filled Track */}
                        <div
                            className="h-2 bg-primary rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                        />

                        {/* Slider Input (invisible but functional) */}
                        <input
                            type="range"
                            min={min}
                            max={max}
                            step={step}
                            value={value}
                            onChange={(e) => onChange(Number(e.target.value))}
                            onMouseDown={() => setIsDragging(true)}
                            onMouseUp={() => setIsDragging(false)}
                            onTouchStart={() => setIsDragging(true)}
                            onTouchEnd={() => setIsDragging(false)}
                            className="absolute top-0 left-0 w-full h-2 opacity-0 cursor-pointer z-10"
                        />

                        {/* Thumb */}
                        <div
                            className={`absolute top-1/2 -translate-y-1/2 w-5 h-5 bg-white border-2 border-primary rounded-full shadow-md transition-transform ${isDragging ? 'scale-125' : 'scale-100'
                                }`}
                            style={{ left: `calc(${percentage}% - 10px)` }}
                        />
                    </div>

                    {/* Markers */}
                    <div className="relative mt-2">
                        {defaultMarkers.map((marker, index) => {
                            const markerPercentage = ((marker - min) / (max - min)) * 100
                            return (
                                <div
                                    key={index}
                                    className="absolute -translate-x-1/2"
                                    style={{ left: `${markerPercentage}%` }}
                                >
                                    {/* Marker Tick */}
                                    <div className="w-px h-2 bg-border-default mx-auto" />
                                    {/* Marker Label */}
                                    <div className="text-xs text-text-tertiary mt-1 whitespace-nowrap">
                                        {marker}{unit}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* Min/Max Labels */}
            <div className="flex justify-between text-xs text-text-tertiary px-1">
                <span>{min}{unit}</span>
                <span>{max}{unit}</span>
            </div>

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
