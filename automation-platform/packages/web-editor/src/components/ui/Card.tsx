import type { ReactNode } from 'react'

interface CardProps {
    children: ReactNode
    className?: string
    hover?: boolean
}

export default function Card({ children, className = '', hover = false }: CardProps) {
    return (
        <div
            className={`
        bg-white border border-border-default rounded-lg p-5 shadow-sm
        ${hover ? 'hover:shadow-md hover:border-primary/30 transition-all duration-200 cursor-pointer hover-lift' : ''}
        ${className}
      `}
        >
            {children}
        </div>
    )
}
