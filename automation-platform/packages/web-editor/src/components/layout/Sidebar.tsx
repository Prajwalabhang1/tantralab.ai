import { Link, useLocation } from 'react-router-dom'
import { Workflow, Play, Settings, LayoutDashboard } from 'lucide-react'
import { cn } from '../../lib/utils'

const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Workflows', href: '/workflows', icon: Workflow },
    { name: 'Executions', href: '/executions', icon: Play },
    { name: 'Settings', href: '/settings', icon: Settings },
]

export default function Sidebar() {
    const location = useLocation()

    return (
        <div className="w-64 bg-[#13151a] border-r border-[#27272a] flex flex-col">
            {/* Logo */}
            <div className="h-16 flex items-center px-6 border-b border-[#27272a]">
                <h1 className="text-xl font-bold bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] bg-clip-text text-transparent">
                    Tantrayan.ai
                </h1>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
                {navigation.map((item) => {
                    const isActive = location.pathname === item.href
                    return (
                        <Link
                            key={item.name}
                            to={item.href}
                            className={cn(
                                'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all',
                                isActive
                                    ? 'bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/20'
                                    : 'text-gray-400 hover:text-white hover:bg-[#1c1f26]'
                            )}
                        >
                            <item.icon className="w-5 h-5" />
                            {item.name}
                        </Link>
                    )
                })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-[#27272a]">
                <div className="flex items-center gap-3 px-4 py-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6366f1] to-[#8b5cf6]" />
                    <div className="flex-1">
                        <p className="text-sm font-medium text-white">Admin</p>
                        <p className="text-xs text-gray-500">admin@tantrayan.ai</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
