import { Component, ReactNode, ErrorInfo } from 'react'
import { AlertCircle, RefreshCcw, Home } from 'lucide-react'
import Button from './ui/Button'

interface Props {
    children: ReactNode
}

interface State {
    hasError: boolean
    error: Error | null
    errorInfo: ErrorInfo | null
}

export default class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props)
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
        }
    }

    static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            error,
            errorInfo: null,
        }
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        // Log error to error reporting service
        console.error('ErrorBoundary caught an error:', error, errorInfo)

        this.setState({
            error,
            errorInfo,
        })
    }

    handleReset = () => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
        })
    }

    handleGoHome = () => {
        window.location.href = '/'
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-bg-app flex items-center justify-center p-4">
                    <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-border-default p-8 text-center">
                        <div className="w-16 h-16 rounded-xl bg-error-light flex items-center justify-center mx-auto mb-6">
                            <AlertCircle className="w-8 h-8 text-error" />
                        </div>

                        <h1 className="text-2xl font-bold text-text-primary mb-3">
                            Oops! Something went wrong
                        </h1>

                        <p className="text-text-secondary mb-6">
                            We've encountered an unexpected error. Don't worry, your data is safe.
                        </p>

                        {process.env.NODE_ENV === 'development' && this.state.error && (
                            <details className="mb-6 text-left">
                                <summary className="text-sm font-medium text-text-tertiary cursor-pointer mb-2">
                                    Error Details
                                </summary>
                                <div className="bg-error-light rounded-lg p-3 text-xs text-error border border-error overflow-auto max-h-48">
                                    <div className="font-semibold mb-2">{this.state.error.toString()}</div>
                                    {this.state.errorInfo && (
                                        <pre className="whitespace-pre-wrap">
                                            {this.state.errorInfo.componentStack}
                                        </pre>
                                    )}
                                </div>
                            </details>
                        )}

                        <div className="flex gap-3 justify-center">
                            <Button onClick={this.handleReset} variant="primary">
                                <RefreshCcw className="w-4 h-4 mr-2" />
                                Try Again
                            </Button>
                            <Button onClick={this.handleGoHome} variant="tertiary">
                                <Home className="w-4 h-4 mr-2" />
                                Go Home
                            </Button>
                        </div>
                    </div>
                </div>
            )
        }

        return this.props.children
    }
}
