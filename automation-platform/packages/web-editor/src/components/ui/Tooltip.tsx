import { ReactNode, useState } from 'react'

interface TooltipProps {
    children: ReactNode
    content: string
    position?: 'top' | 'bottom' | 'left' | 'right'
    delay?: number
}

export default function Tooltip({
    children,
    content,
    position = 'top',
    delay = 300,
}: TooltipProps) {
    const [isVisible, setIsVisible] = useState(false)
    let timeoutId: NodeJS.Timeout

    const showTooltip = () => {
        timeoutId = setTimeout(() => setIsVisible(true), delay)
    }

    const hideTooltip = () => {
        clearTimeout(timeoutId)
        setIsVisible(false)
    }

    const positionStyles = {
        top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
        bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
        left: 'right-full top-1/2 -translate-y-1/2 mr-2',
        right: 'left-full top-1/2 -translate-y-1/2 ml-2',
    }

    const arrowStyles = {
        top: 'top-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-text-primary',
        bottom: 'bottom-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-text-primary',
        left: 'left-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-text-primary',
        right: 'right-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-text-primary',
    }

    return (
        <div className="relative inline-block">
            <div
                onMouseEnter={showTooltip}
                onMouseLeave={hideTooltip}
                onFocus={showTooltip}
                onBlur={hideTooltip}
            >
                {children}
            </div>

            {isVisible && content && (
                <div
                    className={`
                        absolute z-50 px-2 py-1 text-xs text-white bg-text-primary rounded
                        shadow-lg whitespace-nowrap pointer-events-none
                        ${positionStyles[position]}
                    `}
                    role="tooltip"
                >
                    {content}
                    <div
                        className={`
                            absolute w-0 h-0 border-4
                            ${arrowStyles[position]}
                        `}
                    />
                </div>
            )}
        </div>
    )
}
