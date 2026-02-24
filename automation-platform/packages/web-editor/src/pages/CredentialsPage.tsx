import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { credentialService } from '../services/credentialService'
import Layout from '../components/layout/Layout'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import CredentialModal from '../components/credentials/CredentialModal'
import { Plus, Search, Key, Lock, Shield, Globe, Trash2, Edit2, ChevronDown } from 'lucide-react'
import type { Credential } from '../types/credential.types'

type CredentialTypeFilter = 'all' | 'apiKey' | 'basic' | 'headerAuth' | 'oauth2'

const credentialIcons = {
    apiKey: Key,
    basic: Lock,
    headerAuth: Shield,
    oauth2: Globe,
}

const credentialLabels = {
    apiKey: 'API Key',
    basic: 'Basic Auth',
    headerAuth: 'Header Auth',
    oauth2: 'OAuth2',
}

export default function CredentialsPage() {
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [selectedCredential, setSelectedCredential] = useState<Credential | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [typeFilter, setTypeFilter] = useState<CredentialTypeFilter>('all')
    const queryClient = useQueryClient()

    const { data: credentials, isLoading } = useQuery({
        queryKey: ['credentials'],
        queryFn: credentialService.getAll,
    })

    const deleteMutation = useMutation({
        mutationFn: credentialService.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['credentials'] })
        },
    })

    const handleEdit = (credential: Credential) => {
        setSelectedCredential(credential)
        setIsModalOpen(true)
    }

    const handleDelete = (id: string, name: string) => {
        if (confirm(`Delete credential "${name}"? This action cannot be undone.`)) {
            deleteMutation.mutate(id)
        }
    }

    const filteredCredentials = credentials
        ?.filter((cred) => {
            const matchesSearch = cred.name.toLowerCase().includes(searchQuery.toLowerCase())
            const matchesType = typeFilter === 'all' || cred.type === typeFilter
            return matchesSearch && matchesType
        })

    if (isLoading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-screen">
                    <div className="text-center">
                        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                        <p className="text-sm text-text-secondary">Loading credentials...</p>
                    </div>
                </div>
            </Layout>
        )
    }

    return (
        <Layout>
            <div className="max-w-7xl mx-auto px-6 py-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-text-primary mb-1">Credentials</h1>
                            <p className="text-text-secondary">
                                {credentials?.length || 0} credential{credentials?.length !== 1 ? 's' : ''} total
                                {typeFilter !== 'all' && ` · ${filteredCredentials?.length} ${credentialLabels[typeFilter]}`}
                            </p>
                        </div>
                        <Button
                            onClick={() => {
                                setSelectedCredential(null)
                                setIsModalOpen(true)
                            }}
                            size="md"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            New Credential
                        </Button>
                    </div>

                    {/* Filters */}
                    <div className="flex gap-4 items-center">
                        {/* Search */}
                        <div className="relative w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search credentials..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-text-tertiary"
                            />
                        </div>

                        {/* Type Filter */}
                        <button
                            onClick={() => {
                                const filters: CredentialTypeFilter[] = ['all', 'apiKey', 'basic', 'headerAuth', 'oauth2']
                                const currentIndex = filters.indexOf(typeFilter)
                                setTypeFilter(filters[(currentIndex + 1) % filters.length])
                            }}
                            className="px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm font-medium text-text-primary hover:bg-bg-hover transition-all flex items-center gap-2 whitespace-nowrap flex-shrink-0"
                        >
                            Type: <span className="font-semibold">{typeFilter === 'all' ? 'All' : credentialLabels[typeFilter]}</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {filteredCredentials?.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center">
                        <div className="w-20 h-20 rounded-2xl bg-primary-light flex items-center justify-center mb-6">
                            <Key className="w-10 h-10 text-primary" strokeWidth={2} />
                        </div>
                        <h3 className="text-lg font-semibold text-text-primary mb-2">
                            {searchQuery || typeFilter !== 'all' ? 'No credentials found' : 'No credentials yet'}
                        </h3>
                        <p className="text-text-secondary mb-8 max-w-md">
                            {searchQuery || typeFilter !== 'all'
                                ? 'Try adjusting your search or filters'
                                : 'Create your first credential to securely authenticate with external services'}
                        </p>
                        {!searchQuery && typeFilter === 'all' && (
                            <Button onClick={() => setIsModalOpen(true)}>
                                <Plus className="w-4 h-4 mr-2" />
                                Create Your First Credential
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredCredentials?.map((credential) => {
                            const Icon = credentialIcons[credential.type]
                            return (
                                <Card key={credential.id} hover>
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0 shadow-md">
                                                <Icon className="w-5 h-5 text-white" strokeWidth={2} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-semibold text-text-primary truncate text-base">
                                                    {credential.name}
                                                </h3>
                                                <p className="text-xs text-text-tertiary">{credentialLabels[credential.type]}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-4 border-t border-border-light">
                                        <span className="text-xs text-text-tertiary">
                                            {new Date(credential.createdAt).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                            })}
                                        </span>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleEdit(credential)}
                                                className="p-2 rounded-lg hover:bg-primary-light text-text-tertiary hover:text-primary transition-all"
                                                title="Edit credential"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(credential.id, credential.name)}
                                                className="p-2 rounded-lg hover:bg-error-light text-text-tertiary hover:text-error transition-all"
                                                title="Delete credential"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </Card>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Credential Modal */}
            {isModalOpen && (
                <CredentialModal
                    credential={selectedCredential}
                    onClose={() => {
                        setIsModalOpen(false)
                        setSelectedCredential(null)
                    }}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['credentials'] })
                        setIsModalOpen(false)
                        setSelectedCredential(null)
                    }}
                />
            )}
        </Layout>
    )
}
