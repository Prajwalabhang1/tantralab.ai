import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { credentialService } from '../../services/credentialService'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Key, Lock, Shield, Globe, X, ExternalLink } from 'lucide-react'
import type { Credential, CredentialData, ApiKeyCredentialData, BasicAuthCredentialData, HeaderAuthCredentialData, OAuth2CredentialData } from '../../types/credential.types'

interface CredentialModalProps {
    credential?: Credential | null
    onClose: () => void
    onSuccess: () => void
}

type CredentialType = 'apiKey' | 'basic' | 'headerAuth' | 'oauth2'

const credentialTypes = [
    { value: 'apiKey', label: 'API Key', icon: Key, description: 'Simple API key authentication' },
    { value: 'basic', label: 'Basic Auth', icon: Lock, description: 'Username and password' },
    { value: 'headerAuth', label: 'Header Auth', icon: Shield, description: 'Custom header authentication' },
    { value: 'oauth2', label: 'OAuth2', icon: Globe, description: 'OAuth 2.0 flow' },
] as const

export default function CredentialModal({ credential, onClose, onSuccess }: CredentialModalProps) {
    const [name, setName] = useState(credential?.name || '')
    const [type, setType] = useState<CredentialType>(credential?.type || 'apiKey')

    // API Key fields
    const [apiKey, setApiKey] = useState('')
    const [placement, setPlacement] = useState<'header' | 'query'>('header')
    const [keyName, setKeyName] = useState('X-API-Key')

    // Basic Auth fields
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')

    // Header Auth fields
    const [headerName, setHeaderName] = useState('Authorization')
    const [headerValue, setHeaderValue] = useState('')

    // OAuth2 fields
    const [clientId, setClientId] = useState('')
    const [clientSecret, setClientSecret] = useState('')
    const [authUrl, setAuthUrl] = useState('')
    const [tokenUrl, setTokenUrl] = useState('')
    const [scopes, setScopes] = useState('')
    const [isAuthorized, setIsAuthorized] = useState(false)

    const createMutation = useMutation({
        mutationFn: (data: { name: string; type: CredentialType; data: CredentialData }) =>
            credentialService.create(data),
        onSuccess,
    })

    const updateMutation = useMutation({
        mutationFn: (data: { name?: string; data?: CredentialData }) =>
            credentialService.update(credential!.id, data),
        onSuccess,
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        let credentialData: CredentialData

        switch (type) {
            case 'apiKey':
                credentialData = {
                    type: 'apiKey',
                    apiKey,
                    placement,
                    keyName,
                } as ApiKeyCredentialData
                break
            case 'basic':
                credentialData = {
                    type: 'basic',
                    username,
                    password,
                } as BasicAuthCredentialData
                break
            case 'headerAuth':
                credentialData = {
                    type: 'headerAuth',
                    headerName,
                    headerValue,
                } as HeaderAuthCredentialData
                break
            case 'oauth2':
                credentialData = {
                    type: 'oauth2',
                    clientId,
                    clientSecret,
                    authUrl,
                    tokenUrl,
                    scopes,
                } as OAuth2CredentialData
                break
        }

        if (credential) {
            updateMutation.mutate({ name, data: credentialData })
        } else {
            createMutation.mutate({ name, type, data: credentialData })
        }
    }

    const handleOAuthAuthorize = () => {
        // TODO: Implement OAuth2 flow
        alert('OAuth2 authorization flow will be implemented')
    }

    const selectedType = credentialTypes.find(t => t.value === type)!

    return (
        <Modal isOpen onClose={onClose} title={credential ? 'Edit Credential' : 'New Credential'}>
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Credential Name */}
                <div>
                    <label className="block text-sm font-medium text-text-primary mb-2">
                        Credential Name *
                    </label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., GitHub API Key"
                        required
                        className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                    />
                </div>

                {/* Credential Type (only for new credentials) */}
                {!credential && (
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-3">
                            Authentication Type *
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            {credentialTypes.map((credType) => {
                                const Icon = credType.icon
                                return (
                                    <button
                                        key={credType.value}
                                        type="button"
                                        onClick={() => setType(credType.value)}
                                        className={`p-4 rounded-xl border-2 transition-all text-left ${type === credType.value
                                                ? 'border-primary bg-primary-light'
                                                : 'border-border-default hover:border-border-hover bg-white'
                                            }`}
                                    >
                                        <Icon className={`w-5 h-5 mb-2 ${type === credType.value ? 'text-primary' : 'text-text-tertiary'}`} />
                                        <div className="font-medium text-sm text-text-primary">{credType.label}</div>
                                        <div className="text-xs text-text-tertiary mt-1">{credType.description}</div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* Conditional Fields Based on Type */}
                <div className="space-y-4 pt-4 border-t border-border-light">
                    <div className="flex items-center gap-2 text-sm text-text-secondary mb-4">
                        <selectedType.icon className="w-4 h-4" />
                        <span className="font-medium">{selectedType.label} Configuration</span>
                    </div>

                    {/* API Key Fields */}
                    {type === 'apiKey' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    API Key *
                                </label>
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="sk_live_..."
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Placement
                                </label>
                                <select
                                    value={placement}
                                    onChange={(e) => setPlacement(e.target.value as 'header' | 'query')}
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                >
                                    <option value="header">Header</option>
                                    <option value="query">Query Parameter</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Key Name
                                </label>
                                <input
                                    type="text"
                                    value={keyName}
                                    onChange={(e) => setKeyName(e.target.value)}
                                    placeholder="X-API-Key"
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                        </>
                    )}

                    {/* Basic Auth Fields */}
                    {type === 'basic' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Username *
                                </label>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="username"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Password *
                                </label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                />
                            </div>
                        </>
                    )}

                    {/*  Header Auth Fields */}
                    {type === 'headerAuth' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Header Name *
                                </label>
                                <input
                                    type="text"
                                    value={headerName}
                                    onChange={(e) => setHeaderName(e.target.value)}
                                    placeholder="Authorization"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Header Value *
                                </label>
                                <input
                                    type="password"
                                    value={headerValue}
                                    onChange={(e) => setHeaderValue(e.target.value)}
                                    placeholder="Bearer token123..."
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                        </>
                    )}

                    {/* OAuth2 Fields */}
                    {type === 'oauth2' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Client ID *
                                </label>
                                <input
                                    type="text"
                                    value={clientId}
                                    onChange={(e) => setClientId(e.target.value)}
                                    placeholder="your-client-id"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Client Secret *
                                </label>
                                <input
                                    type="password"
                                    value={clientSecret}
                                    onChange={(e) => setClientSecret(e.target.value)}
                                    placeholder="your-client-secret"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Authorization URL *
                                </label>
                                <input
                                    type="url"
                                    value={authUrl}
                                    onChange={(e) => setAuthUrl(e.target.value)}
                                    placeholder="https://provider.com/oauth/authorize"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Token URL *
                                </label>
                                <input
                                    type="url"
                                    value={tokenUrl}
                                    onChange={(e) => setTokenUrl(e.target.value)}
                                    placeholder="https://provider.com/oauth/token"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">
                                    Scopes (optional)
                                </label>
                                <input
                                    type="text"
                                    value={scopes}
                                    onChange={(e) => setScopes(e.target.value)}
                                    placeholder="email profile repo"
                                    className="w-full px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                />
                                <p className="text-xs text-text-tertiary mt-1.5">
                                    Space-separated list of OAuth scopes
                                </p>
                            </div>

                            {/* OAuth2 Authorization Button */}
                            <div className="pt-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={handleOAuthAuthorize}
                                    disabled={!clientId || !clientSecret || !authUrl}
                                    className="w-full"
                                >
                                    <ExternalLink className="w-4 h-4 mr-2" />
                                    {isAuthorized ? 'Re-authorize' : 'Authorize with Provider'}
                                </Button>
                                {isAuthorized && (
                                    <div className="mt-2 flex items-center gap-2 text-xs text-success">
                                        <div className="w-2 h-2 rounded-full bg-success"></div>
                                        Connected successfully
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-border-light">
                    <Button type="button" variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={createMutation.isPending || updateMutation.isPending}
                    >
                        {createMutation.isPending || updateMutation.isPending
                            ? 'Saving...'
                            : credential
                                ? 'Update Credential'
                                : 'Create Credential'}
                    </Button>
                </div>
            </form>
        </Modal>
    )
}
