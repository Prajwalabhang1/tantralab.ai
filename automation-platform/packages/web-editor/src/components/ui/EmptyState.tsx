import { ReactNode } from 'react'
import Button from './Button'

interface EmptyStateProps {
    icon: ReactNode
    title: string
    description: string
    actionLabel?: string
    onAction?: () => void
    secondaryActionLabel?: string
    onSecondaryAction?: () => void
}

export default function EmptyState({
    icon,
    title,
    description,
    actionLabel,
    onAction,
    secondaryActionLabel,
    onSecondaryAction,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
            <div className="w-20 h-20 rounded-2xl bg-primary-light flex items-center justify-center mb-6">
                {icon}
            </div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">
                {title}
            </h3>
            <p className="text-text-secondary mb-8 max-w-md">
                {description}
            </p>
            {(actionLabel || secondaryActionLabel) && (
                <div className="flex items-center gap-3">
                    {actionLabel && onAction && (
                        <Button onClick={onAction}>
                            {actionLabel}
                        </Button>
                    )}
                    {secondaryActionLabel && onSecondaryAction && (
                        <Button onClick={onSecondaryAction} variant="tertiary">
                            {secondaryActionLabel}
                        </Button>
                    )}
                </div>
            )}
        </div>
    )
}
