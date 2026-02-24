import api, { type Workflow } from '../lib/api'

export const workflowService = {
  getAll: async (): Promise<Workflow[]> => {
    return await api.get('/workflows')
  },

  getById: async (id: string): Promise<Workflow> => {
    return await api.get(`/workflows/${id}`)
  },

  create: async (data: { name: string }): Promise<Workflow> => {
    return await api.post('/workflows', {
      name: data.name,
      nodes: [],
      connections: [],
      settings: {},
      active: false,
    })
  },

  update: async (id: string, data: Partial<Workflow>): Promise<Workflow> => {
    return await api.put(`/workflows/${id}`, data)
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/workflows/${id}`)
  },

  execute: async (id: string): Promise<{ executionId: string }> => {
    return await api.post(`/workflows/${id}/execute`, {})
  },

  // Workflow Lifecycle Methods
  saveDraft: async (id: string, data: Partial<Workflow>): Promise<Workflow> => {
    return await api.put(`/workflows/${id}/draft`, data)
  },

  publish: async (id: string, changeDescription?: string): Promise<Workflow> => {
    return await api.post(`/workflows/${id}/publish`, { changeDescription })
  },

  archive: async (id: string): Promise<Workflow> => {
    return await api.post(`/workflows/${id}/archive`, {})
  },

  discardDraft: async (id: string): Promise<Workflow> => {
    return await api.post(`/workflows/${id}/discard-draft`, {})
  },

  // Version History Methods
  getVersions: async (id: string): Promise<any[]> => {
    return await api.get(`/workflows/${id}/versions`)
  },

  restoreVersion: async (id: string, versionId: string): Promise<Workflow> => {
    return await api.post(`/workflows/${id}/versions/${versionId}/restore`, {})
  },
}
