import { memo } from 'react'
import { Handle, Position } from '@xyflow/react'
import type { NodeProps } from '@xyflow/react'
import { Globe, Database, Mail, Code, FileText, Zap, CheckCircle2, AlertCircle, Settings } from 'lucide-react'

const iconMap: Record<string, any> = {
    httpRequest: Globe,
    database: Database,
    email: Mail,
    code: Code,
    set: FileText,
    trigger: Zap,
    schedule: Zap,
}

interface CustomNodeData {
    type: string
    label: string
    description?: string
    parameters?: Record<string, any>
    status?: 'configured' | 'error' | 'default'
}

function CustomNode({ data, selected }: NodeProps<CustomNodeData>) {
    const Icon = iconMap[data.type] || FileText
    const hasConfig = data.parameters && Object.keys(data.parameters).length > 0

    // Determine node status
    const status = data.status || (hasConfig ? 'configured' : 'default')

    return (
        <div
            className={`relative bg-white rounded-xl shadow-sm border-2 transition-all min-w-[200px] ${selected
                ? 'border-primary shadow-lg ring-4 ring-primary/20'
                : status === 'configured'
                    ? 'border-success hover:border-success/70'
                    : status === 'error'
                        ? 'border-error hover:border-error/70'
                        : 'border-border-default hover:border-primary/50'
                }`}
        >
            {/* Input Handle */}
            {data.type !== 'trigger' && data.type !== 'schedule' && (
                <Handle
                    type="target"
                    position={Position.Left}
                    className="!w-3 !h-3 !bg-primary !border-2 !border-white"
                />
            )}

            {/* Node Content */}
            <div className="px-4 py-3">
                {/* Header with Icon */}
                <div className="flex items-start gap-3 mb-2">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${status === 'configured' ? 'bg-success-light' :
                        status === 'error' ? 'bg-error-light' :
                            'bg-primary-light'
                        }`}>
                        <Icon className={`w-5 h-5 ${status === 'configured' ? 'text-success' :
                            status === 'error' ? 'text-error' :
                                'text-primary'
                            }`} strokeWidth={2} />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-text-primary truncate">
                                {data.label}
                            </h3>
                            {status === 'configured' && (
                                <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                            )}
                            {status === 'error' && (
                                <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                            )}
                        </div>
                        {data.description && (
                            <p className="text-xs text-text-tertiary mt-0.5 line-clamp-2">
                                {data.description}
                            </p>
                        )}
                    </div>
                </div>

                {/* Configuration Summary */}
                {hasConfig && (
                    <div className="mt-2 pt-2 border-t border-border-default">
                        <div className="flex flex-wrap gap-1">
                            {Object.entries(data.parameters || {}).slice(0, 2).map(([key, value]) => (
                                <div
                                    key={key}
                                    className="px-2 py-0.5 rounded bg-bg-hover text-xs text-text-secondary truncate max-w-[150px]"
                                    title={`${key}: ${value}`}
                                >
                                    <span className="font-medium">{key}:</span> {String(value).substring(0, 20)}
                                </div>
                            ))}
                            {Object.keys(data.parameters || {}).length > 2 && (
                                <div className="px-2 py-0.5 rounded bg-bg-hover text-xs text-text-tertiary">
                                    +{Object.keys(data.parameters || {}).length - 2} more
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Quick hint */}
                {!hasConfig && (
                    <div className="mt-2 pt-2 border-t border-border-default">
                        <div className="flex items-center gap-1.5 text-text-tertiary">
                            <Settings className="w-3.5 h-3.5" />
                            <p className="text-xs italic">
                                Click to configure
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Output Handle */}
            <Handle
                type="source"
                position={Position.Right}
                className="!w-3 !h-3 !bg-primary !border-2 !border-white"
            />
        </div>
    )
}

export default memo(CustomNode)
