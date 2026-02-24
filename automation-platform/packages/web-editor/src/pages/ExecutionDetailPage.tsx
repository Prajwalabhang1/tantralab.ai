import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Layout from '../components/layout/Layout'
import Button from '../components/ui/Button'
import {
    ArrowLeft,
    CheckCircle,
    XCircle,
    Clock,
    Play,
    RotateCcw,
    ChevronDown,
    ChevronRight,
    Calendar,
    Timer
} from 'lucide-react'

type NodeStatus = 'success' | 'error' | 'running' | 'waiting' | 'skipped'

interface NodeExecution {
    nodeId: string
    nodeName: string
    nodeType: string
    status: NodeStatus
    startTime: string
    endTime?: string
    duration?: number
    input: Record<string, any>
    output?: Record<string, any>
    error?: string
}

interface ExecutionDetail {
    id: string
    workflowId: string
    workflowName: string
    status: 'success' | 'error' | 'running' | 'waiting'
    mode: 'manual' | 'trigger' | 'webhook'
    startedAt: string
    finishedAt?: string
    duration?: number
    nodes: NodeExecution[]
}

// Mock data
const mockExecution: ExecutionDetail = {
    id: '1',
    workflowId: 'wf-1',
    workflowName: 'Test Workflow',
    status: 'success',
    mode: 'manual',
    startedAt: new Date(Date.now() - 3600000).toISOString(),
    finishedAt: new Date(Date.now() - 3500000).toISOString(),
    duration: 2.5,
    nodes: [
        {
            nodeId: 'node-1',
            nodeName: 'Manual Trigger',
            nodeType: 'ManualTrigger',
            status: 'success',
            startTime: new Date(Date.now() - 3600000).toISOString(),
            endTime: new Date(Date.now() - 3599950).toISOString(),
            duration: 0.05,
            input: {},
            output: { status: 'triggered' }
        },
        {
            nodeId: 'node-2',
            nodeName: 'HTTP Request',
            nodeType: 'HttpRequest',
            status: 'success',
            startTime: new Date(Date.now() - 3599900).toISOString(),
            endTime: new Date(Date.now() - 3598000).toISOString(),
            duration: 1.9,
            input: { url: 'https://api.example.com/data', method: 'GET' },
            output: { statusCode: 200, data: { items: [1, 2, 3] } }
        },
        {
            nodeId: 'node-3',
            nodeName: 'Set Variable',
            nodeType: 'Set',
            status: 'success',
            startTime: new Date(Date.now() - 3597900).toISOString(),
            endTime: new Date(Date.now() - 3597850).toISOString(),
            duration: 0.05,
            input: { value: 'processed' },
            output: { result: 'processed' }
        }
    ]
}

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
    },
    skipped: {
        icon: ChevronRight,
        label: 'Skipped',
        color: 'text-text-tertiary',
        bg: 'bg-bg-hover',
        border: 'border-border-default'
    }
}

export default function ExecutionDetailPage() {
    const { id } = useParams<{ id: string }>()
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())

    // TODO: Replace with actual API call
    const { data: execution = mockExecution, isLoading } = useQuery({
        queryKey: ['execution', id],
        queryFn: async () => {
            await new Promise(resolve => setTimeout(resolve, 500))
            return mockExecution
        }
    })

    const toggleNode = (nodeId: string) => {
        const newExpanded = new Set(expandedNodes)
        if (newExpanded.has(nodeId)) {
            newExpanded.delete(nodeId)
        } else {
            newExpanded.add(nodeId)
        }
        setExpandedNodes(newExpanded)
    }

    const formatDuration = (seconds?: number) => {
        if (!seconds) return '-'
        if (seconds < 1) return `${(seconds * 1000).toFixed(0)}ms`
        if (seconds < 60) return `${seconds.toFixed(2)}s`
        const minutes = Math.floor(seconds / 60)
        const secs = (seconds % 60).toFixed(0)
        return `${minutes}m ${secs}s`
    }

    const formatTime = (isoString: string) => {
        const date = new Date(isoString)
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        })
    }

    if (isLoading) {
        return (
            <Layout>
                <div className="max-w-7xl mx-auto px-6 py-8">
                    <div className="space-y-4 animate-pulse">
                        <div className="h-8 bg-bg-hover rounded w-1/4" />
                        <div className="h-64 bg-bg-hover rounded" />
                    </div>
                </div>
            </Layout>
        )
    }

    const StatusIcon = statusConfig[execution.status].icon

    return (
        <Layout>
            <div className="max-w-7xl mx-auto px-6 py-8">
                {/* Header */}
                <div className="mb-8">
                    <Link
                        to="/executions"
                        className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-primary transition-colors mb-4"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Executions
                    </Link>

                    <div className="flex items-start justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-text-primary mb-2">
                                {execution.workflowName}
                            </h1>
                            <div className="flex items-center gap-4 text-sm text-text-secondary">
                                <span className="flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4" />
                                    {formatTime(execution.startedAt)}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <Timer className="w-4 h-4" />
                                    {formatDuration(execution.duration)}
                                </span>
                                <span className="capitalize px-2 py-0.5 rounded bg-bg-hover text-xs">
                                    {execution.mode}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusConfig[execution.status].bg} ${statusConfig[execution.status].color} border ${statusConfig[execution.status].border}`}>
                                <StatusIcon className="w-4 h-4" />
                                {statusConfig[execution.status].label}
                            </span>
                            <Button variant="tertiary" size="md">
                                <RotateCcw className="w-4 h-4 mr-2" />
                                Retry
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Node Execution Timeline */}
                <div className="bg-white border border-border-default rounded-lg overflow-hidden">
                    <div className="border-b border-border-default bg-bg-hover px-4 py-3">
                        <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wider">
                            Execution Timeline ({execution.nodes.length} nodes)
                        </h2>
                    </div>

                    <div className="divide-y divide-border-light">
                        {execution.nodes.map((node, index) => {
                            const NodeStatusIcon = statusConfig[node.status].icon
                            const isExpanded = expandedNodes.has(node.nodeId)

                            return (
                                <div key={node.nodeId} className="hover:bg-bg-hover transition-colors">
                                    {/* Node Header */}
                                    <button
                                        onClick={() => toggleNode(node.nodeId)}
                                        className="w-full px-4 py-4 flex items-center gap-3 text-left"
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-light text-primary text-sm font-semibold flex-shrink-0">
                                                {index + 1}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-text-primary truncate">
                                                    {node.nodeName}
                                                </div>
                                                <div className="text-xs text-text-tertiary">
                                                    {node.nodeType}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4 flex-shrink-0">
                                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${statusConfig[node.status].bg} ${statusConfig[node.status].color}`}>
                                                <NodeStatusIcon className="w-3 h-3" />
                                                {statusConfig[node.status].label}
                                            </span>

                                            <span className="text-sm text-text-secondary min-w-[60px] text-right">
                                                {formatDuration(node.duration)}
                                            </span>

                                            {isExpanded ? (
                                                <ChevronDown className="w-5 h-5 text-text-tertiary" />
                                            ) : (
                                                <ChevronRight className="w-5 h-5 text-text-tertiary" />
                                            )}
                                        </div>
                                    </button>

                                    {/* Expanded Details */}
                                    {isExpanded && (
                                        <div className="px-4 pb-4 space-y-4">
                                            {/* Timing */}
                                            <div className="ml-11 grid grid-cols-2 gap-4 text-sm">
                                                <div>
                                                    <span className="text-text-tertiary">Started:</span>{' '}
                                                    <span className="text-text-secondary">{formatTime(node.startTime)}</span>
                                                </div>
                                                {node.endTime && (
                                                    <div>
                                                        <span className="text-text-tertiary">Finished:</span>{' '}
                                                        <span className="text-text-secondary">{formatTime(node.endTime)}</span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Input/Output */}
                                            <div className="ml-11 space-y-3">
                                                {/* Input */}
                                                <div>
                                                    <div className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">
                                                        Input
                                                    </div>
                                                    <pre className="bg-bg-hover rounded-lg p-3 text-xs overflow-x-auto border border-border-light">
                                                        {JSON.stringify(node.input, null, 2)}
                                                    </pre>
                                                </div>

                                                {/* Output */}
                                                {node.output && (
                                                    <div>
                                                        <div className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">
                                                            Output
                                                        </div>
                                                        <pre className="bg-bg-hover rounded-lg p-3 text-xs overflow-x-auto border border-border-light">
                                                            {JSON.stringify(node.output, null, 2)}
                                                        </pre>
                                                    </div>
                                                )}

                                                {/* Error */}
                                                {node.error && (
                                                    <div>
                                                        <div className="text-xs font-semibold text-error uppercase tracking-wider mb-2">
                                                            Error
                                                        </div>
                                                        <div className="bg-error-light rounded-lg p-3 text-sm text-error border border-error">
                                                            {node.error}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </Layout>
    )
}
