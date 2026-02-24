import Badge from '../ui/Badge'
import { CheckCircle, FileEdit, Archive, AlertTriangle } from 'lucide-react'
import type { WorkflowStatus } from '../../types/workflow.types'

interface WorkflowStatusBadgeProps {
    status: WorkflowStatus
    hasUnpublishedChanges?: boolean
    isActive?: boolean
    size?: 'sm' | 'md'
}

export default function WorkflowStatusBadge({
    status,
    hasUnpublishedChanges = false,
    isActive = false,
    size = 'sm',
}: WorkflowStatusBadgeProps) {
    const getStatusConfig = () => {
        switch (status) {
            case 'draft':
                return {
                    variant: 'info' as const,
                    icon: <FileEdit className="w-3 h-3" />,
                    label: 'Draft',
                }
            case 'published':
                return {
                    variant: 'success' as const,
                    icon: <CheckCircle className="w-3 h-3" />,
                    label: 'Published',
                }
            case 'archived':
                return {
                    variant: 'neutral' as const,
                    icon: <Archive className="w-3 h-3" />,
                    label: 'Archived',
                }
        }
    }

    const statusConfig = getStatusConfig()

    return (
        <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={statusConfig.variant} icon={statusConfig.icon} size={size}>
                {statusConfig.label}
            </Badge>

            {hasUnpublishedChanges && status === 'published' && (
                <Badge variant="warning" size="sm" icon={<AlertTriangle className="w-3 h-3" />}>
                    Changes
                </Badge>
            )}

            {isActive && (
                <Badge variant="primary" size="sm">
                    Active
                </Badge>
            )}
        </div>
    )
}
