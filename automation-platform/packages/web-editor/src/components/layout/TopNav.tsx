import { Link, useLocation } from 'react-router-dom'
import { Workflow as WorkflowIcon, Grid, Settings, FileText, Key } from 'lucide-react'

export default function TopNav() {
    const location = useLocation()

    const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/')

    const navItems = [
        { path: '/workflows', label: 'Workflows', icon: WorkflowIcon },
        { path: '/templates', label: 'Templates', icon: Grid },
        { path: '/executions', label: 'Executions', icon: FileText },
        { path: '/credentials', label: 'Credentials', icon: Key },
        { path: '/settings', label: 'Settings', icon: Settings },
    ]

    return (
        <nav className="bg-white border-b border-border-default sticky top-0 z-50 shadow-sm">
            <div className="max-w-7xl mx-auto px-6">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link to="/" className="flex items-center space-x-3 group">
                        <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center shadow-md glow-primary">
                            <WorkflowIcon className="w-5 h-5 text-white" strokeWidth={2.5} />
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                            Tantrayan
                        </span>
                    </Link>

                    {/* Navigation Links */}
                    <div className="flex items-center space-x-1">
                        {navItems.map((item) => {
                            const Icon = item.icon
                            const active = isActive(item.path)

                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={`
                    relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                    flex items-center space-x-2
                    ${active
                                            ? 'text-primary bg-primary-light'
                                            : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
                                        }
                  `}
                                >
                                    <Icon className="w-4 h-4" />
                                    <span>{item.label}</span>
                                    {active && (
                                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-0.5 bg-primary rounded-full" />
                                    )}
                                </Link>
                            )
                        })}
                    </div>

                    {/* Right Section - could add user profile, notifications, etc */}
                    <div className="w-32" /> {/* Spacer for balance */}
                </div>
            </div>
        </nav>
    )
}
