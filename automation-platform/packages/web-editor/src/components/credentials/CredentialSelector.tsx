import { useQuery } from '@tanstack/react-query'
import { credentialService } from '../../services/credentialService'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Plus, Search, Key, Lock, Shield, Globe, Trash2, Edit2, ChevronDown } from 'lucide-react'
import type { Credential } from '../../types/credential.types'

interface CredentialSelectorProps {
    value?: string | null
    onChange: (credentialId: string | null) => void
    allowedTypes?: Array<'apiKey' | 'basic' | 'headerAuth' | 'oauth2'>
    label?: string
}

export default function CredentialSelector({
    value,
    onChange,
    allowedTypes = ['apiKey', 'basic', 'headerAuth', 'oauth2'],
    label = 'Authentication',
}: CredentialSelectorProps) {
    const { data: credentials, isLoading } = useQuery({
        queryKey: ['credentials'],
        queryFn: credentialService.getAll,
    })

    const filteredCredentials = credentials?.filter(
        (cred: Credential) => allowedTypes.includes(cred.type)
    ) || []

    const credentialIcons = {
        apiKey: Key,
        basic: Lock,
        headerAuth: Shield,
        oauth2: Globe,
    }

    const selectedCredential = filteredCredentials.find((c: Credential) => c.id === value)

    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-text-primary">
                {label}
            </label>

            <div className="flex gap-2">
                <div className="flex-1">
                    <select
                        value={value || ''}
                        onChange={(e) => onChange(e.target.value || null)}
                        className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                    >
                        <option value="">None (No authentication)</option>
                        {filteredCredentials.map((credential: Credential) => {
                            const Icon = credentialIcons[credential.type]
                            return (
                                <option key={credential.id} value={credential.id}>
                                    {credential.name} ({credential.type})
                                </option>
                            )
                        })}
                    </select>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        // TODO: Open credential modal
                        alert('Create new credential modal will open here')
                    }}
                    className="px-3 py-2.5 rounded-lg border border-border-default bg-white hover:bg-bg-hover transition-all text-text-secondary hover:text-primary"
                    title="Create new credential"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </div>

            {selectedCredential && (
                <div className="flex items-center gap-2 text-xs text-text-tertiary">
                    {(() => {
                        const Icon = credentialIcons[selectedCredential.type]
                        return <Icon className="w-3 h-3" />
                    })()}
                    Using {selectedCredential.type} credential
                </div>
            )}
        </div>
    )
}
