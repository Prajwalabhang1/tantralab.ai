import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import Layout from '../components/layout/Layout'
import Button from '../components/ui/Button'
import { Play, CheckCircle, XCircle, Clock, Search, Download, RotateCcw, ChevronDown } from 'lucide-react'

type ExecutionStatus = 'success' | 'error' | 'running' | 'waiting'
type StatusFilter = 'all' | ExecutionStatus

interface Execution {
    id: string
    workflowId: string
    workflowName: string
    status: ExecutionStatus
    startedAt: string
    finishedAt?: string
    duration?: number
    mode: 'manual' | 'trigger' | 'webhook'
}

// Mock data for now - will be replaced with API call
const mockExecutions: Execution[] = [
    {
        id: '1',
        workflowId: 'wf-1',
        workflowName: 'Test Workflow',
        status: 'success',
        startedAt: new Date(Date.now() - 3600000).toISOString(),
        finishedAt: new Date(Date.now() - 3500000).toISOString(),
        duration: 2.5,
        mode: 'manual'
    },
    {
        id: '2',
        workflowId: 'wf-2',
        workflowName: 'Email Campaign',
        status: 'error',
        startedAt: new Date(Date.now() - 7200000).toISOString(),
        finishedAt: new Date(Date.now() - 7100000).toISOString(),
        duration: 1.2,
        mode: 'trigger'
    },
    {
        id: '3',
        workflowId: 'wf-1',
        workflowName: 'Test Workflow',
        status: 'running',
        startedAt: new Date(Date.now() - 300000).toISOString(),
        mode: 'webhook'
    },
]

const statusConfig = {
    success: {
        icon: CheckCircle,
        label: 'Success',
        color: 'text-success',
        bg: 'bg-success-light',
        border: 'border-success'
    },
    error: {
        icon: XCircle,
        label: 'Error',
        color: 'text-error',
        bg: 'bg-error-light',
        border: 'border-error'
    },
    running: {
        icon: Clock,
        label: 'Running',
        color: 'text-primary',
        bg: 'bg-primary-light',
        border: 'border-primary'
    },
    waiting: {
        icon: Clock,
        label: 'Waiting',
        color: 'text-warning',
        bg: 'bg-warning-light',
        border: 'border-warning'
    }
}

export default function ExecutionsPage() {
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
    const [searchQuery, setSearchQuery] = useState('')

    // TODO: Replace with actual API call
    const { data: executions = mockExecutions, isLoading } = useQuery({
        queryKey: ['executions', statusFilter, searchQuery],
        queryFn: async () => {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 500))
            return mockExecutions.filter(exec => {
                const matchesStatus = statusFilter === 'all' || exec.status === statusFilter
                const matchesSearch = searchQuery === '' ||
                    exec.workflowName.toLowerCase().includes(searchQuery.toLowerCase())
                return matchesStatus && matchesSearch
            })
        }
    })

    const formatDuration = (seconds?: number) => {
        if (!seconds) return '-'
        if (seconds < 60) return `${seconds.toFixed(1)}s`
        const minutes = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${minutes}m ${secs}s`
    }

    const formatTime = (isoString: string) => {
        const date = new Date(isoString)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffMins = Math.floor(diffMs / 60000)

        if (diffMins < 1) return 'Just now'
        if (diffMins < 60) return `${diffMins}m ago`
        if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    }

    const statusFilterLabel = statusFilter === 'all' ? 'All' : statusConfig[statusFilter].label

    return (
        <Layout>
            <div className="max-w-7xl mx-auto px-6 py-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-text-primary mb-1">Executions</h1>
                            <p className="text-text-secondary">
                                {executions.length} execution{executions.length !== 1 ? 's' : ''} total
                            </p>
                        </div>
                    </div>

                    {/* Filters Bar */}
                    <div className="flex gap-3 items-center">
                        {/* Search */}
                        <div className="relative ">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
                            <input
                                type="text"
                                placeholder="Search workflows..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-text-tertiary"
                            />
                        </div>

                        {/* Status Filter */}
                        <button
                            onClick={() => {
                                const filters: StatusFilter[] = ['all', 'success', 'error', 'running', 'waiting']
                                const currentIndex = filters.indexOf(statusFilter)
                                setStatusFilter(filters[(currentIndex + 1) % filters.length])
                            }}
                            className="px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm font-medium text-text-primary hover:bg-bg-hover transition-all flex items-center gap-2"
                        >
                            Status: <span className="font-semibold">{statusFilterLabel}</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* Executions Table */}
                {isLoading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-white border border-border-default rounded-lg p-4 animate-pulse">
                                <div className="h-5 bg-bg-hover rounded w-1/3 mb-2" />
                                <div className="h-4 bg-bg-hover rounded w-1/4" />
                            </div>
                        ))}
                    </div>
                ) : executions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center">
                        <div className="w-20 h-20 rounded-2xl bg-primary-light flex items-center justify-center mb-6">
                            <Play className="w-10 h-10 text-primary" strokeWidth={2} />
                        </div>
                        <h3 className="text-lg font-semibold text-text-primary mb-2">
                            No executions yet
                        </h3>
                        <p className="text-text-secondary mb-8 max-w-md">
                            Execute a workflow to see its execution history here
                        </p>
                        <Link to="/workflows">
                            <Button>
                                <Play className="w-4 h-4 mr-2" />
                                Go to Workflows
                            </Button>
                        </Link>
                    </div>
                ) : (
                    <div className="bg-white border border-border-default rounded-lg overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-bg-hover border-b border-border-default">
                                <tr>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                        Workflow
                                    </th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                        Started
                                    </th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                        Duration
                                    </th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                        Mode
                                    </th>
                                    <th className="text-right py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-light">
                                {executions.map((execution) => {
                                    const StatusIcon = statusConfig[execution.status].icon
                                    return (
                                        <tr
                                            key={execution.id}
                                            className="hover:bg-bg-hover transition-colors cursor-pointer"
                                        >
                                            <td className="py-4 px-4">
                                                <Link
                                                    to={`/executions/${execution.id}`}
                                                    className="font-medium text-text-primary hover:text-primary transition-colors"
                                                >
                                                    {execution.workflowName}
                                                </Link>
                                            </td>
                                            <td className="py-4 px-4">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig[execution.status].bg} ${statusConfig[execution.status].color} border ${statusConfig[execution.status].border}`}>
                                                    <StatusIcon className="w-3.5 h-3.5" />
                                                    {statusConfig[execution.status].label}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 text-sm text-text-secondary">
                                                {formatTime(execution.startedAt)}
                                            </td>
                                            <td className="py-4 px-4 text-sm text-text-secondary">
                                                {execution.status === 'running' ? (
                                                    <span className="text-primary animate-pulse">Running...</span>
                                                ) : (
                                                    formatDuration(execution.duration)
                                                )}
                                            </td>
                                            <td className="py-4 px-4">
                                                <span className="inline-block px-2 py-0.5 rounded bg-bg-hover text-xs text-text-secondary capitalize">
                                                    {execution.mode}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 text-right">
                                                <button
                                                    className="p-2 rounded-lg hover:bg-bg-hover text-text-tertiary hover:text-primary transition-all"
                                                    title="Retry execution"
                                                >
                                                    <RotateCcw className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Layout>
    )
}
