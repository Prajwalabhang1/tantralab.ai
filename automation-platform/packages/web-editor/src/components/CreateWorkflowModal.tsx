import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { workflowService } from '../services/workflowService'
import Button from '../components/ui/Button'
import { X, Loader2 } from 'lucide-react'

interface CreateWorkflowModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function CreateWorkflowModal({ isOpen, onClose }: CreateWorkflowModalProps) {
  const [name, setName] = useState('')
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const createMutation = useMutation({
    mutationFn: (name: string) => workflowService.create({ name }),
    onSuccess: (workflow) => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] })
      onClose()
      setName('')
      navigate(`/editor/${workflow.id}`)
    },
  })

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-[#13151a] border border-[#27272a] rounded-xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Create Workflow</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) {
              createMutation.mutate(name.trim())
            }
          }}
        >
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Workflow Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Lead Processing Pipeline"
              className="w-full px-4 py-2 bg-[#1c1f26] border border-[#27272a] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent"
              autoFocus
              disabled={createMutation.isPending}
            />
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1"
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              disabled={!name.trim() || createMutation.isPending}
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

          {createMutation.isError && (
            <p className="mt-4 text-sm text-red-400">
              Failed to create workflow. Please try again.
            </p>
          )}
        </form>
      </div>
    </div>
  )
}
