import { useState } from 'react'
import type { NodeParameter } from '../../../mocks/nodeDefinitions'

interface ColorPickerFieldProps {
    parameter: NodeParameter
    value: string
    onChange: (value: string) => void
    error?: string
}

const COLOR_PALETTES = {
    basic: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#000000', '#FFFFFF'],
    brand: ['#0066FF', '#00CC88', '#FF6B35', '#F7B731', '#5F27CD', '#00D2D3', '#2C3E50', '#ECF0F1'],
    pastel: ['#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF', '#C9BAFF', '#FFBAF3', '#D4A5A5'],
    vibrant: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2']
}

export default function ColorPickerField({ parameter, value, onChange, error }: ColorPickerFieldProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [selectedPalette, setSelectedPalette] = useState<keyof typeof COLOR_PALETTES>('brand')
    const [customColor, setCustomColor] = useState(value || '#0066FF')

    const handleColorSelect = (color: string) => {
        setCustomColor(color)
        onChange(color)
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

            {/* Current Color Display */}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-3 px-4 py-2 border border-border-default rounded-lg hover:border-primary transition-colors"
                >
                    <div
                        className="w-8 h-8 rounded border-2 border-white shadow-sm"
                        style={{ backgroundColor: customColor }}
                    />
                    <span className="text-sm font-mono text-text-primary">{customColor.toUpperCase()}</span>
                </button>

                {/* HTML Color Input (hidden but functional) */}
                <input
                    type="color"
                    value={customColor}
                    onChange={(e) => handleColorSelect(e.target.value)}
                    className="w-10 h-10 border-none cursor-pointer rounded"
                />
            </div>

            {/* Expanded Palette Picker */}
            {isOpen && (
                <div className="p-4 border border-border-default rounded-lg bg-bg-primary space-y-4">
                    {/* Palette Tabs */}
                    <div className="flex gap-2">
                        {Object.keys(COLOR_PALETTES).map((palette) => (
                            <button
                                key={palette}
                                type="button"
                                onClick={() => setSelectedPalette(palette as keyof typeof COLOR_PALETTES)}
                                className={`px-3 py-1.5 text-xs font-medium rounded capitalize transition-colors ${selectedPalette === palette
                                        ? 'bg-primary text-white'
                                        : 'bg-bg-hover text-text-secondary hover:bg-bg-secondary'
                                    }`}
                            >
                                {palette}
                            </button>
                        ))}
                    </div>

                    {/* Color Grid */}
                    <div className="grid grid-cols-8 gap-2">
                        {COLOR_PALETTES[selectedPalette].map((color) => (
                            <button
                                key={color}
                                type="button"
                                onClick={() => handleColorSelect(color)}
                                className={`w-10 h-10 rounded border-2 transition-all hover:scale-110 ${customColor === color ? 'border-primary ring-2 ring-primary/30' : 'border-white'
                                    }`}
                                style={{ backgroundColor: color }}
                                title={color}
                            />
                        ))}
                    </div>

                    {/* Custom Hex Input */}
                    <div className="flex items-center gap-2 pt-2 border-t border-border-default">
                        <label className="text-xs text-text-secondary">Custom:</label>
                        <input
                            type="text"
                            value={customColor}
                            onChange={(e) => {
                                const val = e.target.value
                                if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                                    setCustomColor(val)
                                    if (val.length === 7) {
                                        onChange(val)
                                    }
                                }
                            }}
                            placeholder="#RRGGBB"
                            className="flex-1 px-3 py-1.5 text-xs font-mono border border-border-default rounded focus:outline-none focus:border-primary"
                            maxLength={7}
                        />
                    </div>
                </div>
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
