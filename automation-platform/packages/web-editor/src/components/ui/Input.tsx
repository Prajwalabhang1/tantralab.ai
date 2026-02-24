import { ReactNode, InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
    label?: string
    error?: string
    helpText?: string
    leftIcon?: ReactNode
    rightIcon?: ReactNode
    fullWidth?: boolean
}

const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ label, error, helpText, leftIcon, rightIcon, fullWidth = false, className = '', ...props }, ref) => {
        const hasError = !!error

        return (
            <div className={fullWidth ? 'w-full' : ''}>
                {label && (
                    <label htmlFor={props.id} className="block text-sm font-medium text-text-primary mb-2">
                        {label}
                        {props.required && <span className="text-error ml-1">*</span>}
                    </label>
                )}

                <div className="relative">
                    {leftIcon && (
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary">
                            {leftIcon}
                        </div>
                    )}

                    <input
                        ref={ref}
                        className={`
                            w-full px-4 py-2.5 rounded-lg border bg-white text-sm
                            transition-all duration-200
                            focus:outline-none focus:ring-2
                            disabled:opacity-50 disabled:cursor-not-allowed
                            placeholder:text-text-tertiary
                            ${leftIcon ? 'pl-10' : ''}
                            ${rightIcon ? 'pr-10' : ''}
                            ${hasError
                                ? 'border-error focus:border-error focus:ring-error/10'
                                : 'border-border-default focus:border-primary focus:ring-primary/10'
                            }
                            ${className}
                        `}
                        {...props}
                    />

                    {rightIcon && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary">
                            {rightIcon}
                        </div>
                    )}
                </div>

                {(error || helpText) && (
                    <div className="mt-1.5">
                        {error ? (
                            <p className="text-xs text-error">{error}</p>
                        ) : (
                            helpText && <p className="text-xs text-text-tertiary">{helpText}</p>
                        )}
                    </div>
                )}
            </div>
        )
    }
)

Input.displayName = 'Input'

export default Input
