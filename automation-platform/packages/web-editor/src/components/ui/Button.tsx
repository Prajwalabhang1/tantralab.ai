import { ReactNode } from 'react'

interface ButtonProps {
    children: ReactNode
    onClick?: () => void
    variant?: 'primary' | 'secondary' | 'tertiary' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    disabled?: boolean
    type?: 'button' | 'submit' | 'reset'
    className?: string
}

export default function Button({
    children,
    onClick,
    variant = 'primary',
    size = 'md',
    disabled = false,
    type = 'button',
    className = '',
}: ButtonProps) {
    const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus-ring disabled:opacity-50 disabled:cursor-not-allowed'

    const variantStyles = {
        primary: 'gradient-primary text-white hover:opacity-90 shadow-md hover:shadow-lg glow-primary hover-lift',
        secondary: 'gradient-accent text-white hover:opacity-90 shadow-md hover:shadow-lg',
        tertiary: 'bg-white border border-border-default text-text-primary hover:bg-bg-hover hover:border-border-medium shadow-sm',
        ghost: 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
    }

    const sizeStyles = {
        sm: 'px-3 py-1.5 text-sm rounded-md',
        md: 'px-5 py-2.5 text-sm rounded-lg',
        lg: 'px-6 py-3 text-base rounded-lg',
    }

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        >
            {children}
        </button>
    )
}
