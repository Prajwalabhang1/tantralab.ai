import Modal from '../ui/Modal'
import { KEYBOARD_SHORTCUTS } from '../../hooks/useKeyboardShortcuts'

interface KeyboardShortcutsHelpProps {
    isOpen: boolean
    onClose: () => void
}

export default function KeyboardShortcutsHelp({ isOpen, onClose }: KeyboardShortcutsHelpProps) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Keyboard Shortcuts">
            <div className="space-y-6">
                {KEYBOARD_SHORTCUTS.map((category) => (
                    <div key={category.category}>
                        <h3 className="text-sm font-semibold text-text-primary mb-3">
                            {category.category}
                        </h3>
                        <div className="space-y-2">
                            {category.shortcuts.map((shortcut, index) => (
                                <div
                                    key={index}
                                    className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-bg-hover transition-colors"
                                >
                                    <span className="text-sm text-text-secondary">
                                        {shortcut.description}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {shortcut.keys.map((key, keyIndex) => (
                                            <span key={keyIndex} className="flex items-center gap-1">
                                                <kbd className="px-2 py-1 text-xs font-semibold text-text-primary bg-bg-elevated border border-border-default rounded shadow-sm">
                                                    {key}
                                                </kbd>
                                                {keyIndex < shortcut.keys.length - 1 && (
                                                    <span className="text-text-tertiary">+</span>
                                                )}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}

                <div className="pt-4 border-t border-border-light">
                    <p className="text-xs text-text-tertiary">
                        Press <kbd className="px-1.5 py-0.5 text-xs bg-bg-elevated border border-border-default rounded">?</kbd> to show this dialog anytime
                    </p>
                </div>
            </div>
        </Modal>
    )
}
