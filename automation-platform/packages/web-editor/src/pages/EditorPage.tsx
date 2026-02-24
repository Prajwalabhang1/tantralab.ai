import { useCallback, useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    ReactFlow,
    Background,
    MiniMap,
    useNodesState,
    useEdgesState,
    addEdge,
    ReactFlowProvider,
    useReactFlow,
    Panel,
} from '@xyflow/react'
import type { Connection, Edge, Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { v4 as uuidv4 } from 'uuid'
import { workflowService } from '../services/workflowService'
import CustomNode from '../components/canvas/CustomNode'
import NodePalette from '../components/canvas/NodePalette'
import NodeConfigPanel from '../components/canvas/NodeConfigPanel'
import Button from '../components/ui/Button'
import { ArrowLeft, Save, Play, Loader2, Maximize2, ZoomIn, ZoomOut, Crosshair } from 'lucide-react'

const nodeTypes = {
    custom: CustomNode,
}

function EditorContent() {
    const { id } = useParams<{ id: string }>()
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [lastSaved, setLastSaved] = useState<Date | null>(null)
    const { screenToFlowPosition, fitView, zoomIn, zoomOut } = useReactFlow()
    const queryClient = useQueryClient()

    // Fetch workflow
    const { data: workflow, isLoading } = useQuery({
        queryKey: ['workflow', id],
        queryFn: () => workflowService.getById(id!),
        enabled: !!id,
    })

    // Load workflow data into canvas
    useEffect(() => {
        if (workflow) {
            setNodes((workflow.nodes as Node[]) || [])
            setEdges((workflow.connections as Edge[]) || [])
        }
    }, [workflow, setNodes, setEdges])

    // Auto-save with debounce
    useEffect(() => {
        if (!id || !workflow || nodes.length === 0) return

        const timeoutId = setTimeout(async () => {
            try {
                setIsSaving(true)
                await workflowService.update(id, {
                    name: workflow.name,
                    nodes: nodes,
                    connections: edges,
                    active: workflow.active,
                })
                setLastSaved(new Date())
                console.log('✅ Workflow auto-saved')
            } catch (error) {
                console.error('❌ Auto-save failed:', error)
            } finally {
                setIsSaving(false)
            }
        }, 2000) // Save 2 seconds after last change

        return () => clearTimeout(timeoutId)
    }, [nodes, edges, id, workflow])

    // Save mutation
    const saveMutation = useMutation({
        mutationFn: () => {
            if (!id) throw new Error('No workflow ID')
            return workflowService.update(id, {
                name: workflow?.name,
                nodes: nodes,
                connections: edges,
                active: workflow?.active,
            })
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['workflow', id] })
        },
    })

    // Execute mutation
    const executeMutation = useMutation({
        mutationFn: () => {
            if (!id) throw new Error('No workflow ID')
            return workflowService.execute(id)
        },
    })

    const onConnect = useCallback(
        (params: Connection) =>
            setEdges((eds) =>
                addEdge({
                    ...params,
                    type: 'bezier',
                    animated: false,
                } as Edge, eds)
            ),
        [setEdges]
    )

    const onDragOver = useCallback((event: React.DragEvent) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
    }, [])

    const onDrop = useCallback(
        (event: React.DragEvent) => {
            event.preventDefault()

            const type = event.dataTransfer.getData('application/reactflow/type')
            const label = event.dataTransfer.getData('application/reactflow/label')

            if (!type) return

            const position = screenToFlowPosition({
                x: event.clientX,
                y: event.clientY,
            })

            const newNode: Node = {
                id: uuidv4(),
                type: 'custom',
                position,
                data: {
                    label,
                    type,
                    description: 'Click to configure',
                    parameters: {} // Will be set in config panel
                },
            }

            setNodes((nds) => nds.concat(newNode))
            // Auto-open config panel for new nodes
            setTimeout(() => setSelectedNodeId(newNode.id), 100)
        },
        [screenToFlowPosition, setNodes]
    )

    if (isLoading) {
        return (
            <div className="h-screen flex items-center justify-center bg-bg-app">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
                    <p className="text-sm text-text-secondary">Loading workflow...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="h-screen flex flex-col bg-bg-app">
            {/* Header */}
            <div className="h-16 bg-white border-b border-border-default flex items-center justify-between px-6 flex-shrink-0 shadow-sm">
                <div className="flex items-center gap-4">
                    <Link to="/workflows">
                        <Button variant="ghost" size="sm">
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back
                        </Button>
                    </Link>
                    <div className="h-8 w-px bg-border-default" />
                    <div>
                        <h1 className="text-lg font-semibold text-text-primary">{workflow?.name}</h1>
                        <p className="text-xs text-text-tertiary">
                            {nodes.length} {nodes.length === 1 ? 'node' : 'nodes'} · {edges.length} {edges.length === 1 ? 'connection' : 'connections'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {isSaving ? (
                        <div className="flex items-center gap-2 text-sm text-text-tertiary">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Saving...
                        </div>
                    ) : lastSaved ? (
                        <div className="flex items-center gap-2 text-sm text-success">
                            <Save className="w-3.5 h-3.5" />
                            Saved {lastSaved.toLocaleTimeString()}
                        </div>
                    ) : null}
                    <Button
                        variant="tertiary"
                        onClick={() => saveMutation.mutate()}
                        disabled={saveMutation.isPending || isSaving}
                        size="md"
                    >
                        {saveMutation.isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4 mr-2" />
                                Save Now
                            </>
                        )}
                    </Button>
                    <Button
                        onClick={() => executeMutation.mutate()}
                        disabled={executeMutation.isPending}
                        variant="secondary"
                        size="md"
                    >
                        {executeMutation.isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Running...
                            </>
                        ) : (
                            <>
                                <Play className="w-4 h-4 mr-2 fill-current" />
                                Execute
                            </>
                        )}
                    </Button>
                </div>
            </div>

            {/* Canvas */}
            <div className="flex-1 flex overflow-hidden">
                <NodePalette />
                <div className="flex-1 relative">
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onConnect={onConnect}
                        onDragOver={onDragOver}
                        onDrop={onDrop}
                        onNodeClick={(_, node) => setSelectedNodeId(node.id)}
                        onPaneClick={() => setSelectedNodeId(null)}
                        nodeTypes={nodeTypes}
                        fitView
                        className="bg-bg-app"
                        defaultEdgeOptions={{
                            type: 'bezier',
                            animated: false,
                            style: {
                                stroke: '#7C4DFF',
                                strokeWidth: 2,
                            },
                        }}
                        connectionLineStyle={{
                            stroke: '#7C4DFF',
                            strokeWidth: 2,
                        }}
                        minZoom={0.1}
                        maxZoom={2}
                        snapToGrid={true}
                        snapGrid={[15, 15]}
                    >
                        <Background
                            color="#D1D5DB"
                            gap={20}
                            size={1}
                            className="bg-white"
                        />

                        {/* Custom Controls Panel */}
                        <Panel position="bottom-right" className="flex flex-col gap-2 m-4">
                            <div className="bg-white border border-border-default rounded-lg shadow-lg overflow-hidden">
                                <button
                                    onClick={() => zoomIn()}
                                    className="p-2.5 hover:bg-bg-hover transition-colors border-b border-border-default"
                                    title="Zoom In"
                                >
                                    <ZoomIn className="w-4 h-4 text-text-primary" />
                                </button>
                                <button
                                    onClick={() => zoomOut()}
                                    className="p-2.5 hover:bg-bg-hover transition-colors border-b border-border-default"
                                    title="Zoom Out"
                                >
                                    <ZoomOut className="w-4 h-4 text-text-primary" />
                                </button>
                                <button
                                    onClick={() => fitView({ padding: 0.2 })}
                                    className="p-2.5 hover:bg-bg-hover transition-colors border-b border-border-default"
                                    title="Fit View"
                                >
                                    <Maximize2 className="w-4 h-4 text-text-primary" />
                                </button>
                                <button
                                    onClick={() => fitView({ padding: 0.2, duration: 400 })}
                                    className="p-2.5 hover:bg-bg-hover transition-colors"
                                    title="Center"
                                >
                                    <Crosshair className="w-4 h-4 text-text-primary" />
                                </button>
                            </div>
                        </Panel>

                        {/* MiniMap */}
                        <MiniMap
                            className="!bg-white !border !border-border-default !rounded-lg !shadow-lg"
                            nodeColor="#7C4DFF"
                            maskColor="rgba(0, 0, 0, 0.05)"
                            position="bottom-left"
                            style={{
                                margin: '16px',
                                width: 180,
                                height: 120,
                            }}
                        />
                    </ReactFlow>

                    {/* Empty State */}
                    {(!nodes || nodes.length === 0) && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="bg-white rounded-xl border border-border-default p-8 shadow-sm text-center" style={{ maxWidth: '24rem' }}>
                                <div className="w-16 h-16 rounded-2xl bg-primary-light flex items-center justify-center mx-auto mb-4">
                                    <Crosshair className="w-8 h-8 text-primary" strokeWidth={2} />
                                </div>
                                <h3 className="text-lg font-semibold text-text-primary mb-2">
                                    Start Building Your Workflow
                                </h3>
                                <p className="text-sm text-text-secondary">
                                    Drag nodes from the left panel onto the canvas and connect them to create your automation
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Node Configuration Panel */}
                {selectedNodeId && (() => {
                    const selectedNode = nodes.find(n => n.id === selectedNodeId)
                    if (!selectedNode) return null

                    return (
                        <NodeConfigPanel
                            nodeId={selectedNodeId}
                            nodeType={selectedNode.data.type}
                            onClose={() => setSelectedNodeId(null)}
                            onSave={(nodeId, parameterValues) => {
                                // Update node data with new parameter values
                                setNodes((nds) =>
                                    nds.map((node) =>
                                        node.id === nodeId
                                            ? {
                                                ...node,
                                                data: {
                                                    ...node.data,
                                                    parameters: parameterValues,
                                                    description: Object.keys(parameterValues).length > 0
                                                        ? 'Configured'
                                                        : 'Click to configure',
                                                },
                                            }
                                            : node
                                    )
                                )
                                setSelectedNodeId(null)
                            }}
                        />
                    )
                })()}
            </div>
        </div>
    )
}

export default function EditorPage() {
    return (
        <ReactFlowProvider>
            <EditorContent />
        </ReactFlowProvider>
    )
}
