import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Input from '../ui/Input'
import Button from '../ui/Button'
import { User, Mail, Lock, Save, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface UserProfile {
    name: string
    email: string
    timezone: string
    language: string
}

// Mock initial data
const mockProfile: UserProfile = {
    name: 'John Doe',
    email: 'john@example.com',
    timezone: 'America/New_York',
    language: 'en',
}

export default function AccountSection() {
    const [isEditingPassword, setIsEditingPassword] = useState(false)
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    })
    const queryClient = useQueryClient()

    // TODO: Replace with actual API calls
    const { data: profile = mockProfile } = useQuery({
        queryKey: ['user-profile'],
        queryFn: async () => {
            await new Promise(resolve => setTimeout(resolve, 300))
            return mockProfile
        },
    })

    const [formData, setFormData] = useState<UserProfile>(profile)

    const updateProfileMutation = useMutation({
        mutationFn: async (data: UserProfile) => {
            // TODO: Implement actual API call
            await new Promise(resolve => setTimeout(resolve, 1000))
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['user-profile'] })
            toast.success('Profile updated successfully')
        },
        onError: () => {
            toast.error('Failed to update profile')
        },
    })

    const changePasswordMutation = useMutation({
        mutationFn: async (data: typeof passwordData) => {
            // TODO: Implement actual API call
            await new Promise(resolve => setTimeout(resolve, 1000))
            if (data.newPassword !== data.confirmPassword) {
                throw new Error('Passwords do not match')
            }
            return data
        },
        onSuccess: () => {
            setIsEditingPassword(false)
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
            toast.success('Password changed successfully')
        },
        onError: (error: any) => {
            toast.error(error.message || 'Failed to change password')
        },
    })

    const handleProfileSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        updateProfileMutation.mutate(formData)
    }

    const handlePasswordSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('Passwords do not match')
            return
        }

        if (passwordData.newPassword.length < 8) {
            toast.error('Password must be at least 8 characters')
            return
        }

        changePasswordMutation.mutate(passwordData)
    }

    return (
        <div className="space-y-6">
            {/* Profile Information */}
            <form onSubmit={handleProfileSubmit} className="space-y-4">
                <h3 className="text-lg font-semibold text-text-primary mb-4">Profile Information</h3>

                <Input
                    label="Full Name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    leftIcon={<User className="w-4 h-4" />}
                    required
                    fullWidth
                />

                <Input
                    label="Email Address"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    leftIcon={<Mail className="w-4 h-4" />}
                    required
                    fullWidth
                    helpText="Your primary email for notifications"
                />

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-2">
                            Timezone
                        </label>
                        <select
                            value={formData.timezone}
                            onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                            className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                        >
                            <option value="America/New_York">Eastern Time (ET)</option>
                            <option value="America/Chicago">Central Time (CT)</option>
                            <option value="America/Denver">Mountain Time (MT)</option>
                            <option value="America/Los_Angeles">Pacific Time (PT)</option>
                            <option value="Europe/London">London (GMT)</option>
                            <option value="Asia/Kolkata">India (IST)</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-2">
                            Language
                        </label>
                        <select
                            value={formData.language}
                            onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                            className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                        >
                            <option value="en">English</option>
                            <option value="es">Spanish</option>
                            <option value="fr">French</option>
                            <option value="de">German</option>
                        </select>
                    </div>
                </div>

                <Button
                    type="submit"
                    disabled={updateProfileMutation.isPending}
                    className="mt-4"
                >
                    {updateProfileMutation.isPending ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4 mr-2" />
                            Save Profile
                        </>
                    )}
                </Button>
            </form>

            {/* Password Change */}
            <div className="pt-6 border-t border-border-light">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-text-primary">Password</h3>
                    {!isEditingPassword && (
                        <Button
                            variant="tertiary"
                            size="sm"
                            onClick={() => setIsEditingPassword(true)}
                        >
                            Change Password
                        </Button>
                    )}
                </div>

                {isEditingPassword ? (
                    <form onSubmit={handlePasswordSubmit} className="space-y-4">
                        <Input
                            label="Current Password"
                            type="password"
                            value={passwordData.currentPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                            leftIcon={<Lock className="w-4 h-4" />}
                            required
                            fullWidth
                        />

                        <Input
                            label="New Password"
                            type="password"
                            value={passwordData.newPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                            leftIcon={<Lock className="w-4 h-4" />}
                            required
                            fullWidth
                            helpText="Must be at least 8 characters"
                        />

                        <Input
                            label="Confirm New Password"
                            type="password"
                            value={passwordData.confirmPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                            leftIcon={<Lock className="w-4 h-4" />}
                            required
                            fullWidth
                            error={
                                passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword
                                    ? 'Passwords do not match'
                                    : undefined
                            }
                        />

                        <div className="flex gap-3">
                            <Button
                                type="submit"
                                disabled={changePasswordMutation.isPending}
                            >
                                {changePasswordMutation.isPending ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Changing...
                                    </>
                                ) : (
                                    'Change Password'
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="tertiary"
                                onClick={() => {
                                    setIsEditingPassword(false)
                                    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
                                }}
                            >
                                Cancel
                            </Button>
                        </div>
                    </form>
                ) : (
                    <p className="text-sm text-text-secondary">
                        ••••••••••••
                    </p>
                )}
            </div>
        </div>
    )
}
