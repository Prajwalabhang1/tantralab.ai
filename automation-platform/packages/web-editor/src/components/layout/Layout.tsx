import { ReactNode } from 'react'
import TopNav from './TopNav'

interface LayoutProps {
    children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
    return (
        <div className="min-h-screen bg-bg-app flex flex-col">
            <TopNav />
            <main className="flex-1">
                {children}
            </main>
        </div>
    )
}
