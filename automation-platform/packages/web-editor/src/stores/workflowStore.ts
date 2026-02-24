import { create } from 'zustand'
import type { Workflow } from '../lib/api'

interface WorkflowStore {
    workflows: Workflow[]
    currentWorkflow: Workflow | null
    isLoading: boolean
    error: string | null
    setWorkflows: (workflows: Workflow[]) => void
    setCurrentWorkflow: (workflow: Workflow | null) => void
    setLoading: (loading: boolean) => void
    setError: (error: string | null) => void
}

export const useWorkflowStore = create<WorkflowStore>((set) => ({
    workflows: [],
    currentWorkflow: null,
    isLoading: false,
    error: null,
    setWorkflows: (workflows) => set({ workflows }),
    setCurrentWorkflow: (workflow) => set({ currentWorkflow: workflow }),
    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
}))
