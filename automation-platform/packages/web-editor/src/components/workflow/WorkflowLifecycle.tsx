import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import Modal from '../ui/Modal'
import {
    Save,
    Upload,
    FileEdit,
    CheckCircle,
    Archive,
    AlertTriangle,
    Trash2
} from 'lucide-react'
import { toast } from 'sonner'

export type WorkflowStatus = 'draft' | 'published' | 'archived'

interface WorkflowLifecycleProps {
    workflowId: string
    status: WorkflowStatus
    hasUnpublishedChanges?: boolean
    onSaveDraft: () => Promise<void>
    onPublish: () => Promise<void>
    onDiscardDraft?: () => Promise<void>
    onArchive?: () => Promise<void>
    isActive?: boolean  // Whether workflow has active executions
}

export default function WorkflowLifecycle({
    workflowId,
    status,
    hasUnpublishedChanges = false,
    onSaveDraft,
    onPublish,
    onDiscardDraft,
    onArchive,
    isActive = false,
}: WorkflowLifecycleProps) {
    const [showPublishConfirm, setShowPublishConfirm] = useState(false)
    const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
    const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)
    const queryClient = useQueryClient()

    const saveDraftMutation = useMutation({
        mutationFn: onSaveDraft,
        onSuccess: () => {
            toast.success('Draft saved successfully')
            queryClient.invalidateQueries({ queryKey: ['workflow', workflowId] })
        },
        onError: () => {
            toast.error('Failed to save draft')
        },
    })

    const publishMutation = useMutation({
        mutationFn: onPublish,
        onSuccess: () => {
            toast.success('Workflow published successfully')
            setShowPublishConfirm(false)
            queryClient.invalidateQueries({ queryKey: ['workflow', workflowId] })
            queryClient.invalidateQueries({ queryKey: ['workflows'] })
        },
        onError: () => {
            toast.error('Failed to publish workflow')
        },
    })

    const discardMutation = useMutation({
        mutationFn: onDiscardDraft || (() => Promise.resolve()),
        onSuccess: () => {
            toast.success('Draft changes discarded')
            setShowDiscardConfirm(false)
            queryClient.invalidateQueries({ queryKey: ['workflow', workflowId] })
        },
        onError: () => {
            toast.error('Failed to discard draft')
        },
    })

    const archiveMutation = useMutation({
        mutationFn: onArchive || (() => Promise.resolve()),
        onSuccess: () => {
            toast.success('Workflow archived')
            setShowArchiveConfirm(false)
            queryClient.invalidateQueries({ queryKey: ['workflow', workflowId] })
            queryClient.invalidateQueries({ queryKey: ['workflows'] })
        },
        onError: () => {
            toast.error('Failed to archive workflow')
        },
    })

    const getStatusConfig = () => {
        switch (status) {
            case 'draft':
                return {
                    variant: 'info' as const,
                    icon: <FileEdit className="w-3 h-3" />,
                    label: 'DRAFT',
                }
            case 'published':
                return {
                    variant: 'success' as const,
                    icon: <CheckCircle className="w-3 h-3" />,
                    label: 'PUBLISHED',
                }
            case 'archived':
                return {
                    variant: 'neutral' as const,
                    icon: <Archive className="w-3 h-3" />,
                    label: 'ARCHIVED',
                }
        }
    }

    const statusConfig = getStatusConfig()

    return (
        <>
            <div className="flex items-center gap-3 flex-wrap">
                {/* Status Badge */}
                <Badge variant={statusConfig.variant} icon={statusConfig.icon}>
                    {statusConfig.label}
                </Badge>

                {/* Unpublished Changes Indicator */}
                {hasUnpublishedChanges && status === 'published' && (
                    <Badge variant="warning" size="sm" icon={<AlertTriangle className="w-3 h-3" />}>
                        Unpublished Changes
                    </Badge>
                )}

                {/* Active Workflow Indicator */}
                {isActive && (
                    <Badge variant="primary" size="sm">
                        Active
                    </Badge>
                )}

                {/* Action Buttons */}
                {status !== 'archived' && (
                    <div className="flex gap-2 ml-auto">
                        {/* Save Draft */}
                        <Button
                            variant="tertiary"
                            size="sm"
                            onClick={() => saveDraftMutation.mutate()}
                            disabled={saveDraftMutation.isPending}
                        >
                            <Save className="w-4 h-4 mr-2" />
                            {saveDraftMutation.isPending ? 'Saving...' : 'Save Draft'}
                        </Button>

                        {/* Publish */}
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setShowPublishConfirm(true)}
                            disabled={publishMutation.isPending}
                        >
                            <Upload className="w-4 h-4 mr-2" />
                            {status === 'draft' ? 'Publish' : 'Publish Changes'}
                        </Button>

                        {/* Discard Draft (only if unpublished changes) */}
                        {hasUnpublishedChanges && onDiscardDraft && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowDiscardConfirm(true)}
                            >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Discard
                            </Button>
                        )}

                        {/* Archive */}
                        {onArchive && status === 'published' && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowArchiveConfirm(true)}
                            >
                                <Archive className="w-4 h-4 mr-2" />
                                Archive
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {/* Publish Confirmation Modal */}
            {showPublishConfirm && (
                <Modal
                    isOpen={showPublishConfirm}
                    onClose={() => setShowPublishConfirm(false)}
                    title="Publish Workflow"
                >
                    <div className="space-y-4">
                        <p className="text-text-secondary">
                            {status === 'draft'
                                ? 'This will make your workflow live and available for execution.'
                                : 'This will update the published version with your recent changes.'}
                        </p>

                        {isActive && (
                            <div className="p-3 bg-warning-light border border-warning rounded-lg">
                                <div className="flex gap-2">
                                    <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-medium text-warning">Active Workflow</p>
                                        <p className="text-sm text-text-secondary mt-1">
                                            This workflow has active executions. Publishing will apply changes to future runs.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex gap-3 justify-end pt-4">
                            <Button
                                variant="tertiary"
                                onClick={() => setShowPublishConfirm(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={() => publishMutation.mutate()}
                                disabled={publishMutation.isPending}
                            >
                                {publishMutation.isPending ? 'Publishing...' : 'Publish Workflow'}
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Discard Confirmation Modal */}
            {showDiscardConfirm && (
                <Modal
                    isOpen={showDiscardConfirm}
                    onClose={() => setShowDiscardConfirm(false)}
                    title="Discard Unpublished Changes"
                >
                    <div className="space-y-4">
                        <p className="text-text-secondary">
                            Are you sure you want to discard your unpublished changes? This will revert the workflow to the last published version.
                        </p>

                        <div className="p-3 bg-error-light border border-error rounded-lg">
                            <p className="text-sm text-error font-medium">
                                This action cannot be undone.
                            </p>
                        </div>

                        <div className="flex gap-3 justify-end pt-4">
                            <Button
                                variant="tertiary"
                                onClick={() => setShowDiscardConfirm(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={() => discardMutation.mutate()}
                                disabled={discardMutation.isPending}
                                className="bg-error hover:bg-error/90"
                            >
                                {discardMutation.isPending ? 'Discarding...' : 'Discard Changes'}
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Archive Confirmation Modal */}
            {showArchiveConfirm && (
                <Modal
                    isOpen={showArchiveConfirm}
                    onClose={() => setShowArchiveConfirm(false)}
                    title="Archive Workflow"
                >
                    <div className="space-y-4">
                        <p className="text-text-secondary">
                            Archiving will stop all future executions and hide this workflow from your active list.
                            You can restore it later if needed.
                        </p>

                        <div className="flex gap-3 justify-end pt-4">
                            <Button
                                variant="tertiary"
                                onClick={() => setShowArchiveConfirm(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={() => archiveMutation.mutate()}
                                disabled={archiveMutation.isPending}
                            >
                                {archiveMutation.isPending ? 'Archiving...' : 'Archive Workflow'}
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </>
    )
}
