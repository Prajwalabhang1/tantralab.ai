import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg' | 'xl'
    text?: string
    fullScreen?: boolean
    className?: string
}

export default function LoadingSpinner({
    size = 'md',
    text,
    fullScreen = false,
    className = '',
}: LoadingSpinnerProps) {
    const sizeStyles = {
        sm: 'w-4 h-4',
        md: 'w-6 h-6',
        lg: 'w-8 h-8',
        xl: 'w-12 h-12',
    }

    const textSizeStyles = {
        sm: 'text-xs',
        md: 'text-sm',
        lg: 'text-base',
        xl: 'text-lg',
    }

    const spinner = (
        <div className={`flex flex-col items-center justify-center ${className}`}>
            <Loader2 className={`${sizeStyles[size]} text-primary animate-spin`} />
            {text && (
                <p className={`mt-3 ${textSizeStyles[size]} text-text-secondary`}>
                    {text}
                </p>
            )}
        </div>
    )

    if (fullScreen) {
        return (
            <div className="fixed inset-0 flex items-center justify-center bg-bg-app z-50">
                {spinner}
            </div>
        )
    }

    return spinner
}
