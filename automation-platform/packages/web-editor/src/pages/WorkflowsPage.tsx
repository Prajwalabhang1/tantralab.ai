import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { workflowService } from '../services/workflowService'
import Layout from '../components/layout/Layout'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { WorkflowStatusBadge } from '../components/workflow'
import { NaturalLanguageBuilder } from '../components/AI'
import { Plus, Loader2, AlertCircle, Trash2, X, Search, ChevronDown, Workflow as WorkflowIcon, Sparkles, Play, Calendar } from 'lucide-react'
import type { WorkflowStatus } from '../types/workflow.types'

type StatusFilter = 'all' | WorkflowStatus
type SortOption = 'updated' | 'created' | 'name'

export default function WorkflowsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isAIBuilderOpen, setIsAIBuilderOpen] = useState(false)
  const [newWorkflowName, setNewWorkflowName] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('updated')
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: workflows, isLoading, error } = useQuery({
    queryKey: ['workflows'],
    queryFn: workflowService.getAll,
  })

  const createMutation = useMutation({
    mutationFn: (name: string) => workflowService.create({ name }),
    onSuccess: (workflow) => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] })
      setIsModalOpen(false)
      setNewWorkflowName('')
      navigate(`/editor/${workflow.id}`)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: workflowService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] })
    },
  })

  // Filter and sort workflows
  const filteredWorkflows = workflows
    ?.filter((wf) => {
      const matchesSearch = wf.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus =
        statusFilter === 'all' ||
        (wf.status === statusFilter)
      return matchesSearch && matchesStatus
    })
    ?.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      if (sortBy === 'created') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="mb-8">
            <div className="h-9 w-48 bg-bg-hover rounded-lg animate-pulse mb-2" />
            <div className="h-5 w-32 bg-bg-hover rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-lg border border-border-default p-5">
                <div className="h-6 bg-bg-hover rounded-lg animate-pulse mb-3" />
                <div className="h-4 bg-bg-hover rounded-lg animate-pulse w-24" />
              </div>
            ))}
          </div>
        </div>
      </Layout>
    )
  }

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)]">
          <div className="w-16 h-16 rounded-xl bg-error-light flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary mb-2">Failed to load workflows</h2>
          <p className="text-text-secondary mb-6">Check if the backend is running on port 3000</p>
          <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['workflows'] })}>
            Retry
          </Button>
        </div>
      </Layout>
    )
  }

  const getStatusLabel = () => {
    if (statusFilter === 'all') return 'All'
    if (statusFilter === 'draft') return 'Draft'
    if (statusFilter === 'published') return 'Published'
    if (statusFilter === 'archived') return 'Archived'
    return statusFilter
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-text-primary mb-1">Workflows</h1>
              <p className="text-text-secondary">
                {workflows?.length || 0} workflow{workflows?.length !== 1 ? 's' : ''} total
                {statusFilter !== 'all' && ` · ${filteredWorkflows?.length} ${getStatusLabel()}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => setIsAIBuilderOpen(true)}
                variant="tertiary"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                AI Builder
              </Button>
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                New Workflow
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-3 items-center">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
              <input
                type="text"
                placeholder="Search workflows..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border-default bg-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-text-tertiary"
              />
            </div>

            {/* Status Filter */}
            <button
              onClick={() => {
                const statuses: StatusFilter[] = ['all', 'draft', 'published', 'archived']
                const currentIndex = statuses.indexOf(statusFilter)
                setStatusFilter(statuses[(currentIndex + 1) % statuses.length])
              }}
              className="px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm font-medium text-text-primary hover:bg-bg-hover transition-all flex items-center gap-2"
            >
              Status: <span className="font-semibold">{getStatusLabel()}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {/* Sort */}
            <button
              onClick={() => {
                const sorts: SortOption[] = ['updated', 'created', 'name']
                const currentIndex = sorts.indexOf(sortBy)
                setSortBy(sorts[(currentIndex + 1) % sorts.length])
              }}
              className="px-4 py-2.5 rounded-lg border border-border-default bg-white text-sm font-medium text-text-primary hover:bg-bg-hover transition-all flex items-center gap-2"
            >
              Sort: <span className="font-semibold">{sortBy === 'updated' ? 'Updated' : sortBy === 'created' ? 'Created' : 'Name'}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Workflows Grid */}
        {filteredWorkflows?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 rounded-2xl bg-primary-light flex items-center justify-center mb-6">
              <WorkflowIcon className="w-10 h-10 text-primary" strokeWidth={2} />
            </div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">
              {searchQuery || statusFilter !== 'all' ? 'No workflows found' : 'No workflows yet'}
            </h3>
            <p className="text-text-secondary mb-8">
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Get started by creating your first automation workflow'}
            </p>
            {!searchQuery && statusFilter === 'all' && (
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Workflow
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredWorkflows?.map((workflow) => (
              <Card key={workflow.id} hover>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0 shadow-md">
                      <WorkflowIcon className="w-5 h-5 text-white" strokeWidth={2} />
                    </div>
                    <Link to={`/editor/${workflow.id}`} className="flex-1 min-w-0">
                      <h3 className="font-semibold text-text-primary hover:text-primary transition-colors truncate text-base">
                        {workflow.name}
                      </h3>
                    </Link>
                  </div>
                  <WorkflowStatusBadge
                    status={workflow.status || 'draft'}
                    hasUnpublishedChanges={workflow.hasUnpublishedChanges}
                    isActive={workflow.isActive}
                  />
                </div>

                <p className="text-sm text-text-secondary mb-4 flex items-center gap-2">
                  <Play className="w-3.5 h-3.5" />
                  {workflow.nodes?.length || 0} node{workflow.nodes?.length !== 1 ? 's' : ''}
                </p>

                <div className="flex items-center justify-between pt-4 border-t border-border-light">
                  <span className="text-xs text-text-tertiary flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(workflow.updatedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      if (confirm(`Delete "${workflow.name}"?`)) {
                        deleteMutation.mutate(workflow.id)
                      }
                    }}
                    className="p-2 rounded-lg hover:bg-error-light text-text-tertiary hover:text-error transition-all"
                    title="Delete workflow"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl p-8 w-full border border-border-default" style={{ maxWidth: '28rem' }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-text-primary">Create New Workflow</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-text-tertiary hover:text-text-primary transition-colors p-1 hover:bg-bg-hover rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (newWorkflowName.trim()) {
                  createMutation.mutate(newWorkflowName.trim())
                }
              }}
            >
              <div className="mb-4">
                <label htmlFor="workflow-name" className="block text-sm font-medium text-text-primary mb-2">
                  Workflow Name
                </label>
                <input
                  id="workflow-name"
                  type="text"
                  value={newWorkflowName}
                  onChange={(e) => setNewWorkflowName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200"
                  placeholder="My Automation Workflow"
                  autoFocus
                />
                <p className="mt-2 text-xs text-text-tertiary">Choose a descriptive name for your automation</p>
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="tertiary"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1"
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!newWorkflowName.trim() || createMutation.isPending}
                  className="flex-1"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Workflow Builder */}
      <NaturalLanguageBuilder
        isOpen={isAIBuilderOpen}
        onClose={() => setIsAIBuilderOpen(false)}
        onWorkflowGenerated={async (workflow) => {
          const created = await workflowService.create({
            name: workflow.name
          })
          queryClient.invalidateQueries({ queryKey: ['workflows'] })
          navigate(`/editor/${created.id}`)
        }}
      />
    </Layout>
  )
}
