import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Button from '../ui/Button'
import { Bell, Monitor, Save, Loader2, Mail, MessageSquare, Zap } from 'lucide-react'
import { toast } from 'sonner'

interface Preferences {
    notifications: {
        email: boolean
        inApp: boolean
        workflowSuccess: boolean
        workflowError: boolean
    }
    ui: {
        density: 'comfortable' | 'compact' | 'spacious'
        dateFormat: 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD'
        timeFormat: '12h' | '24h'
    }
    workflow: {
        autoSave: boolean
        autoSaveInterval: number
        confirmDelete: boolean
    }
}

// Mock initial data
const mockPreferences: Preferences = {
    notifications: {
        email: true,
        inApp: true,
        workflowSuccess: false,
        workflowError: true,
    },
    ui: {
        density: 'comfortable',
        dateFormat: 'MM/DD/YYYY',
        timeFormat: '12h',
    },
    workflow: {
        autoSave: true,
        autoSaveInterval: 2000,
        confirmDelete: true,
    },
}

export default function PreferencesSection() {
    const queryClient = useQueryClient()

    // TODO: Replace with actual API call
    const { data: preferences = mockPreferences } = useQuery({
        queryKey: ['user-preferences'],
        queryFn: async () => {
            await new Promise(resolve => setTimeout(resolve, 300))
            return mockPreferences
        },
    })

    const [formData, setFormData] = useState<Preferences>(preferences)

    const updatePreferencesMutation = useMutation({
        mutationFn: async (data: Preferences) => {
            // TODO: Implement actual API call
            await new Promise(resolve => setTimeout(resolve, 1000))
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['user-preferences'] })
            toast.success('Preferences updated successfully')
        },
        onError: () => {
            toast.error('Failed to update preferences')
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        updatePreferencesMutation.mutate(formData)
    }

    const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
        <button
            type="button"
            onClick={onChange}
            className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${checked ? 'bg-primary' : 'bg-border-medium'}
            `}
        >
            <span
                className={`
                    inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                    ${checked ? 'translate-x-6' : 'translate-x-1'}
                `}
            />
        </button>
    )

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            {/* Notifications */}
            <div>
                <div className="flex items-center gap-2 mb-4">
                    <Bell className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold text-text-primary">Notifications</h3>
                </div>
                <div className="space-y-4 ml-7">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-text-primary">Email Notifications</p>
                            <p className="text-sm text-text-secondary">Receive email alerts for important events</p>
                        </div>
                        <ToggleSwitch
                            checked={formData.notifications.email}
                            onChange={() =>
                                setFormData({
                                    ...formData,
                                    notifications: { ...formData.notifications, email: !formData.notifications.email },
                                })
                            }
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-text-primary">In-App Notifications</p>
                            <p className="text-sm text-text-secondary">Show notifications within the application</p>
                        </div>
                        <ToggleSwitch
                            checked={formData.notifications.inApp}
                            onChange={() =>
                                setFormData({
                                    ...formData,
                                    notifications: { ...formData.notifications, inApp: !formData.notifications.inApp },
                                })
                            }
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-text-primary">Workflow Success</p>
                            <p className="text-sm text-text-secondary">Notify when workflows complete successfully</p>
                        </div>
                        <ToggleSwitch
                            checked={formData.notifications.workflowSuccess}
                            onChange={() =>
                                setFormData({
                                    ...formData,
                                    notifications: {
                                        ...formData.notifications,
                                        workflowSuccess: !formData.notifications.workflowSuccess,
                                    },
                                })
                            }
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-text-primary">Workflow Errors</p>
                            <p className="text-sm text-text-secondary">Notify when workflows encounter errors</p>
                        </div>
                        <ToggleSwitch
                            checked={formData.notifications.workflowError}
                            onChange={() =>
                                setFormData({
                                    ...formData,
                                    notifications: {
                                        ...formData.notifications,
                                        workflowError: !formData.notifications.workflowError,
                                    },
                                })
                            }
                        />
                    </div>
                </div>
            </div>

            {/* UI Preferences */}
            <div className="pt-6 border-t border-border-light">
                <div className="flex items-center gap-2 mb-4">
                    <Monitor className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold text-text-primary">Appearance</h3>
                </div>
                <div className="space-y-4 ml-7">
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-2">UI Density</label>
                        <div className="flex gap-2">
                            {(['compact', 'comfortable', 'spacious'] as const).map((density) => (
                                <button
                                    key={density}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, ui: { ...formData.ui, density } })}
                                    className={`
                                        px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize
                                        ${formData.ui.density === density
                                            ? 'bg-primary text-white'
                                            : 'bg-white border border-border-default text-text-secondary hover:bg-bg-hover'
                                        }
                                    `}
                                >
                                    {density}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-text-primary mb-2">Date Format</label>
                            <select
                                value={formData.ui.dateFormat}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        ui: { ...formData.ui, dateFormat: e.target.value as any },
                                    })
                                }
                                className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                            >
                                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-text-primary mb-2">Time Format</label>
                            <select
                                value={formData.ui.timeFormat}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        ui: { ...formData.ui, timeFormat: e.target.value as any },
                                    })
                                }
                                className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                            >
                                <option value="12h">12-hour</option>
                                <option value="24h">24-hour</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {/* Workflow Preferences */}
            <div className="pt-6 border-t border-border-light">
                <div className="flex items-center gap-2 mb-4">
                    <Zap className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold text-text-primary">Workflow Defaults</h3>
                </div>
                <div className="space-y-4 ml-7">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-text-primary">Auto-Save</p>
                            <p className="text-sm text-text-secondary">Automatically save workflow changes</p>
                        </div>
                        <ToggleSwitch
                            checked={formData.workflow.autoSave}
                            onChange={() =>
                                setFormData({
                                    ...formData,
                                    workflow: { ...formData.workflow, autoSave: !formData.workflow.autoSave },
                                })
                            }
                        />
                    </div>

                    {formData.workflow.autoSave && (
                        <div>
                            <label className="block text-sm font-medium text-text-primary mb-2">
                                Auto-Save Interval (seconds)
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="60"
                                value={formData.workflow.autoSaveInterval / 1000}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        workflow: {
                                            ...formData.workflow,
                                            autoSaveInterval: parseInt(e.target.value) * 1000,
                                        },
                                    })
                                }
                                className="w-32 px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                            />
                        </div>
                    )}

                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-text-primary">Confirm Delete</p>
                            <p className="text-sm text-text-secondary">Show confirmation before deleting items</p>
                        </div>
                        <ToggleSwitch
                            checked={formData.workflow.confirmDelete}
                            onChange={() =>
                                setFormData({
                                    ...formData,
                                    workflow: {
                                        ...formData.workflow,
                                        confirmDelete: !formData.workflow.confirmDelete,
                                    },
                                })
                            }
                        />
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className="pt-6 border-t border-border-light">
                <Button type="submit" disabled={updatePreferencesMutation.isPending}>
                    {updatePreferencesMutation.isPending ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4 mr-2" />
                            Save Preferences
                        </>
                    )}
                </Button>
            </div>
        </form>
    )
}
