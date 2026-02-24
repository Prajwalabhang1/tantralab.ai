import { useEffect, useCallback } from 'react'

export interface KeyboardShortcutHandlers {
    onSave?: () => void
    onPublish?: () => void
    onCopy?: () => void
    onPaste?: () => void
    onCut?: () => void
    onDelete?: () => void
    onDuplicate?: () => void
    onUndo?: () => void
    onRedo?: () => void
    onSelectAll?: () => void
    onDeselect?: () => void
    onShowHelp?: () => void
    onSearch?: () => void
}

export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers) {
    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        // Ignore if user is typing in input/textarea
        const target = e.target as HTMLElement
        if (
            target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable
        ) {
            // Allow Ctrl+S even in inputs
            if (!(e.ctrlKey && e.key === 's')) {
                return
            }
        }

        // Ctrl+S - Save Draft
        if (e.ctrlKey && e.key === 's' && !e.shiftKey) {
            e.preventDefault()
            handlers.onSave?.()
            return
        }

        // Ctrl+Shift+S - Publish
        if (e.ctrlKey && e.shiftKey && e.key === 'S') {
            e.preventDefault()
            handlers.onPublish?.()
            return
        }

        // Ctrl+C - Copy
        if (e.ctrlKey && e.key === 'c') {
            e.preventDefault()
            handlers.onCopy?.()
            return
        }

        // Ctrl+V - Paste
        if (e.ctrlKey && e.key === 'v') {
            e.preventDefault()
            handlers.onPaste?.()
            return
        }

        // Ctrl+X - Cut
        if (e.ctrlKey && e.key === 'x') {
            e.preventDefault()
            handlers.onCut?.()
            return
        }

        // Delete or Backspace - Delete
        if (e.key === 'Delete' || e.key === 'Backspace') {
            // Only if not in input
            if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
                e.preventDefault()
                handlers.onDelete?.()
                return
            }
        }

        // Ctrl+D - Duplicate
        if (e.ctrlKey && e.key === 'd') {
            e.preventDefault()
            handlers.onDuplicate?.()
            return
        }

        // Ctrl+Z - Undo
        if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
            e.preventDefault()
            handlers.onUndo?.()
            return
        }

        // Ctrl+Shift+Z or Ctrl+Y - Redo
        if ((e.ctrlKey && e.shiftKey && e.key === 'Z') || (e.ctrlKey && e.key === 'y')) {
            e.preventDefault()
            handlers.onRedo?.()
            return
        }

        // Ctrl+A - Select All
        if (e.ctrlKey && e.key === 'a') {
            e.preventDefault()
            handlers.onSelectAll?.()
            return
        }

        // Escape - Deselect
        if (e.key === 'Escape') {
            e.preventDefault()
            handlers.onDeselect?.()
            return
        }

        // ? - Show Help
        if (e.key === '?' && !e.ctrlKey && !e.shiftKey && !e.altKey) {
            e.preventDefault()
            handlers.onShowHelp?.()
            return
        }

        // Ctrl+F - Search
        if (e.ctrlKey && e.key === 'f') {
            e.preventDefault()
            handlers.onSearch?.()
            return
        }
    }, [handlers])

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])
}

// Keyboard shortcuts reference
export const KEYBOARD_SHORTCUTS = [
    {
        category: 'Workflow',
        shortcuts: [
            { keys: ['Ctrl', 'S'], description: 'Save draft' },
            { keys: ['Ctrl', 'Shift', 'S'], description: 'Publish workflow' },
            { keys: ['Ctrl', 'F'], description: 'Focus search' },
        ],
    },
    {
        category: 'Editing',
        shortcuts: [
            { keys: ['Ctrl', 'C'], description: 'Copy selected nodes' },
            { keys: ['Ctrl', 'X'], description: 'Cut selected nodes' },
            { keys: ['Ctrl', 'V'], description: 'Paste nodes' },
            { keys: ['Ctrl', 'D'], description: 'Duplicate selected nodes' },
            { keys: ['Delete'], description: 'Delete selected nodes' },
            { keys: ['Backspace'], description: 'Delete selected nodes' },
        ],
    },
    {
        category: 'History',
        shortcuts: [
            { keys: ['Ctrl', 'Z'], description: 'Undo' },
            { keys: ['Ctrl', 'Shift', 'Z'], description: 'Redo' },
            { keys: ['Ctrl', 'Y'], description: 'Redo' },
        ],
    },
    {
        category: 'Selection',
        shortcuts: [
            { keys: ['Ctrl', 'A'], description: 'Select all nodes' },
            { keys: ['Esc'], description: 'Deselect all' },
        ],
    },
    {
        category: 'Help',
        shortcuts: [
            { keys: ['?'], description: 'Show keyboard shortcuts' },
        ],
    },
]
