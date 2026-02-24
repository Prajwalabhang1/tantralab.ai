import { ReactNode } from 'react'

interface BadgeProps {
    children: ReactNode
    variant?: 'success' | 'error' | 'warning' | 'info' | 'primary' | 'neutral'
    size?: 'sm' | 'md' | 'lg'
    icon?: ReactNode
    className?: string
}

export default function Badge({
    children,
    variant = 'neutral',
    size = 'md',
    icon,
    className = '',
}: BadgeProps) {
    const variantStyles = {
        success: 'bg-success-light text-success border-success',
        error: 'bg-error-light text-error border-error',
        warning: 'bg-warning-light text-warning border-warning',
        info: 'bg-info-light text-info border-info',
        primary: 'bg-primary-light text-primary border-primary',
        neutral: 'bg-bg-hover text-text-secondary border-border-default',
    }

    const sizeStyles = {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-xs',
        lg: 'px-3 py-1.5 text-sm',
    }

    return (
        <span
            className={`
                inline-flex items-center gap-1.5 rounded-full font-medium border
                ${variantStyles[variant]}
                ${sizeStyles[size]}
                ${className}
            `}
        >
            {icon && <span className="flex-shrink-0">{icon}</span>}
            {children}
        </span>
    )
}
