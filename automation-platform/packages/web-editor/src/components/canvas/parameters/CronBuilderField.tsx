import { useState } from 'react'
import type { NodeParameter } from '../../../mocks/nodeDefinitions'

interface CronBuilderFieldProps {
    parameter: NodeParameter
    value: string
    onChange: (value: string) => void
    error?: string
}

const PRESETS = [
    { label: 'Every minute', value: '* * * * *' },
    { label: 'Every hour', value: '0 * * * *' },
    { label: 'Every day at midnight', value: '0 0 * * *' },
    { label: 'Every week (Sunday midnight)', value: '0 0 * * 0' },
    { label: 'Every month (1st at midnight)', value: '0 0 1 * *' },
    { label: 'Every weekday at 9 AM', value: '0 9 * * 1-5' },
]

const MINUTES = Array.from({ length: 60 }, (_, i) => i)
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CronBuilderField({ parameter, value, onChange, error }: CronBuilderFieldProps) {
    const [mode, setMode] = useState<'simple' | 'advanced'>('simple')

    // Parse cron expression
    const parts = (value || '* * * * *').split(' ')
    const [minute = '*', hour = '*', day = '*', month = '*', weekday = '*'] = parts

    const updateCron = (index: number, newValue: string) => {
        const newParts = [minute, hour, day, month, weekday]
        newParts[index] = newValue
        onChange(newParts.join(' '))
    }

    const humanReadable = cronToHuman(value || '* * * * *')

    return (
        <div className="space-y-3">
            {/* Label */}
            <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-text-primary">
                    {parameter.displayName}
                    {parameter.required && <span className="text-error ml-1">*</span>}
                </label>

                {/* Mode Toggle */}
                <div className="flex gap-1 bg-bg-hover rounded p-0.5">
                    <button
                        type="button"
                        onClick={() => setMode('simple')}
                        className={` px-3 py-1 text-xs font-medium rounded transition-colors ${mode === 'simple' ? 'bg-white shadow-sm' : 'text-text-secondary'
                            }`}
                    >
                        Simple
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('advanced')}
                        className={`px-3 py-1 text-xs font-medium rounded transition-colors ${mode === 'advanced' ? 'bg-white shadow-sm' : 'text-text-secondary'
                            }`}
                    >
                        Advanced
                    </button>
                </div>
            </div>

            {/* Description */}
            {parameter.description && (
                <p className="text-xs text-text-tertiary">{parameter.description}</p>
            )}

            {mode === 'simple' ? (
                <>
                    {/* Presets */}
                    <div className="grid grid-cols-2 gap-2">
                        {PRESETS.map((preset) => (
                            <button
                                key={preset.value}
                                type="button"
                                onClick={() => onChange(preset.value)}
                                className={`px-3 py-2 text-sm text-left border rounded-lg transition-colors ${value === preset.value
                                        ? 'border-primary bg-primary-light text-primary font-medium'
                                        : 'border-border-default hover:border-primary/50'
                                    }`}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>

                    {/* Visual Builder */}
                    <div className="p-4 border border-border-default rounded-lg space-y-3">
                        {/* Minute */}
                        <div>
                            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Minute</label>
                            <select
                                value={minute}
                                onChange={(e) => updateCron(0, e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary"
                            >
                                <option value="*">Every minute</option>
                                {MINUTES.filter((_, i) => i % 5 === 0).map((m) => (
                                    <option key={m} value={m}>At minute {m}</option>
                                ))}
                            </select>
                        </div>

                        {/* Hour */}
                        <div>
                            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Hour</label>
                            <select
                                value={hour}
                                onChange={(e) => updateCron(1, e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary"
                            >
                                <option value="*">Every hour</option>
                                {HOURS.map((h) => (
                                    <option key={h} value={h}>{h}:00</option>
                                ))}
                            </select>
                        </div>

                        {/* Day */}
                        <div>
                            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Day of Month</label>
                            <select
                                value={day}
                                onChange={(e) => updateCron(2, e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary"
                            >
                                <option value="*">Every day</option>
                                {DAYS.map((d) => (
                                    <option key={d} value={d}>Day {d}</option>
                                ))}
                            </select>
                        </div>

                        {/* Month */}
                        <div>
                            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Month</label>
                            <select
                                value={month}
                                onChange={(e) => updateCron(3, e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary"
                            >
                                <option value="*">Every month</option>
                                {MONTHS.map((m, i) => (
                                    <option key={m} value={i + 1}>{m}</option>
                                ))}
                            </select>
                        </div>

                        {/* Weekday */}
                        <div>
                            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Day of Week</label>
                            <select
                                value={weekday}
                                onChange={(e) => updateCron(4, e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary"
                            >
                                <option value="*">Every day</option>
                                {WEEKDAYS.map((w, i) => (
                                    <option key={w} value={i}>{w}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </>
            ) : (
                /* Advanced Mode - Raw Cron Input */
                <div className="space-y-2">
                    <input
                        type="text"
                        value={value || '* * * * *'}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="* * * * *"
                        className="w-full px-3 py-2 font-mono text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary"
                    />
                    <div className="grid grid-cols-5 gap-2 text-xs text-text-tertiary">
                        <div className="text-center">
                            <div className="font-medium">Minute</div>
                            <div>(0-59)</div>
                        </div>
                        <div className="text-center">
                            <div className="font-medium">Hour</div>
                            <div>(0-23)</div>
                        </div>
                        <div className="text-center">
                            <div className="font-medium">Day</div>
                            <div>(1-31)</div>
                        </div>
                        <div className="text-center">
                            <div className="font-medium">Month</div>
                            <div>(1-12)</div>
                        </div>
                        <div className="text-center">
                            <div className="font-medium">Weekday</div>
                            <div>(0-6)</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Human Readable Output */}
            <div className="p-3 bg-primary-light rounded-lg">
                <div className="text-xs font-medium text-primary mb-1">Schedule:</div>
                <div className="text-sm text-text-primary">{humanReadable}</div>
            </div>

            {/* Current Expression */}
            <div className="flex items-center gap-2">
                <span className="text-xs text-text-secondary">Cron:</span>
                <code className="flex-1 px-2 py-1 text-xs font-mono bg-bg-hover rounded">{value || '* * * * *'}</code>
            </div>

            {/* Error Message */}
            {error && (
                <p className="text-xs text-error">{error}</p>
            )}

            {/* Hint */}
            {parameter.hint && !error && (
                <p className="text-xs text-text-tertiary italic">{parameter.hint}</p>
            )}
        </div>
    )
}

// Helper function to convert cron to human-readable text
function cronToHuman(cron: string): string {
    const [minute, hour, day, month, weekday] = cron.split(' ')

    if (cron === '* * * * *') return 'Every minute'
    if (cron === '0 * * * *') return 'Every hour'
    if (cron === '0 0 * * *') return 'Every day at midnight'
    if (cron === '0 0 * * 0') return 'Every Sunday at midnight'
    if (cron === '0 0 1 * *') return 'Every month on the 1st at midnight'
    if (cron === '0 9 * * 1-5') return 'Every weekday at 9:00 AM'

    const parts: string[] = []

    if (minute !== '*') parts.push(`at minute ${minute}`)
    if (hour !== '*') parts.push(`at ${hour}:00`)
    if (day !== '*') parts.push(`on day ${day}`)
    if (month !== '*') parts.push(`in month ${month}`)
    if (weekday !== '*') parts.push(`on weekday ${weekday}`)

    return parts.length > 0 ? parts.join(', ') : 'Custom schedule'
}
