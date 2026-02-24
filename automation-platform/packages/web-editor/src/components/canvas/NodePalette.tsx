import { useState } from 'react'
import {
    Database, Zap, Mail, Globe, Search, Layers, X,
    GitBranch, Settings, RotateCw, Terminal, Split, ArrowLeftRight
} from 'lucide-react'

interface NodeType {
    type: string
    label: string
    icon: any
    description: string
    category: string
}

const nodeTypes: NodeType[] = [
    // Triggers
    { type: 'trigger', label: 'Webhook Trigger', icon: Zap, description: 'Start on webhook', category: 'Triggers' },
    { type: 'schedule', label: 'Schedule Trigger', icon: Zap, description: 'Start on schedule', category: 'Triggers' },

    // Actions
    { type: 'httpRequest', label: 'HTTP Request', icon: Globe, description: 'Make API calls', category: 'Actions' },
    { type: 'database', label: 'Database', icon: Database, description: 'Query database', category: 'Actions' },
    { type: 'email', label: 'Send Email', icon: Mail, description: 'Send emails', category: 'Actions' },

    // Logic Nodes (Phase 5)
    { type: 'if', label: 'IF', icon: GitBranch, description: 'Conditional branching', category: 'Logic' },
    { type: 'switch', label: 'Switch', icon: Split, description: 'Multi-way routing', category: 'Logic' },
    { type: 'loop', label: 'Loop', icon: RotateCw, description: 'Iterate over items', category: 'Logic' },

    // Data Transformation
    { type: 'set', label: 'Set', icon: Settings, description: 'Transform data fields', category: 'Data' },
    { type: 'merge', label: 'Merge', icon: ArrowLeftRight, description: 'Combine data sources', category: 'Data' },
    { type: 'code', label: 'Code', icon: Terminal, description: 'Custom JavaScript', category: 'Data' },

    // Utilities
    { type: 'advancedDemo', label: 'Advanced Demo', icon: Layers, description: 'Test parameters', category: 'Utilities' },
]

export default function NodePalette() {
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

    const onDragStart = (event: React.DragEvent, nodeType: string, label: string) => {
        event.dataTransfer.setData('application/reactflow/type', nodeType)
        event.dataTransfer.setData('application/reactflow/label', label)
        event.dataTransfer.effectAllowed = 'move'
    }

    const filteredNodes = nodeTypes.filter((node) => {
        const matchesSearch = node.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            node.description.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesCategory = !selectedCategory || node.category === selectedCategory
        return matchesSearch && matchesCategory
    })

    const categories = Array.from(new Set(nodeTypes.map(n => n.category)))

    return (
        <div className="w-72 bg-white border-r border-border-default flex flex-col h-full shadow-sm">
            {/* Header */}
            <div className="p-4 border-b border-border-default">
                <div className="flex items-center gap-2 mb-3">
                    <Layers className="w-5 h-5 text-primary" />
                    <h3 className="text-base font-semibold text-text-primary">Nodes</h3>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
                    <input
                        type="text"
                        placeholder="Search nodes..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-border-default bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-text-tertiary"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-bg-hover rounded"
                        >
                            <X className="w-3.5 h-3.5 text-text-tertiary" />
                        </button>
                    )}
                </div>
            </div>

            {/* Category Filter */}
            <div className="px-4 py-3 border-b border-border-default">
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setSelectedCategory(null)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${!selectedCategory
                            ? 'bg-primary text-white'
                            : 'bg-bg-hover text-text-secondary hover:bg-border-default'
                            }`}
                    >
                        All
                    </button>
                    {categories.map((category) => (
                        <button
                            key={category}
                            onClick={() => setSelectedCategory(category)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${selectedCategory === category
                                ? 'bg-primary text-white'
                                : 'bg-bg-hover text-text-secondary hover:bg-border-default'
                                }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            {/* Node List */}
            <div className="flex-1 overflow-y-auto p-3">
                <div className="space-y-2">
                    {filteredNodes.length === 0 ? (
                        <div className="text-center py-8 text-text-tertiary text-sm">
                            No nodes found
                        </div>
                    ) : (
                        filteredNodes.map((node) => {
                            const Icon = node.icon
                            return (
                                <div
                                    key={node.type}
                                    draggable
                                    onDragStart={(e) => onDragStart(e, node.type, node.label)}
                                    className="flex items-center gap-3 p-3 rounded-lg border border-border-default bg-white cursor-grab active:cursor-grabbing hover:border-primary hover:shadow-md transition-all hover-lift"
                                >
                                    <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center flex-shrink-0">
                                        <Icon className="w-5 h-5 text-primary" strokeWidth={2} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-medium text-text-primary truncate">
                                            {node.label}
                                        </div>
                                        <div className="text-xs text-text-tertiary truncate">
                                            {node.description}
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            </div>

            {/* Helper Text */}
            <div className="p-4 border-t border-border-default bg-bg-hover">
                <p className="text-xs text-text-tertiary">
                    💡 Drag and drop nodes onto the canvas to build your workflow
                </p>
            </div>
        </div>
    )
}
