/**
 * Natural Language Workflow Builder Component
 * Allows users to generate workflows from plain English descriptions
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, X } from 'lucide-react';
import { useAI } from '../../hooks/useAI';

interface NaturalLanguageBuilderProps {
    isOpen: boolean;
    onClose: () => void;
    onWorkflowGenerated: (workflow: any) => void;
}

const EXAMPLE_PROMPTS = [
    "Send me a Slack message when I receive a Gmail with 'invoice' in the subject",
    "Every day at 9am, check PostgreSQL for new orders and add them to Google Sheets",
    "When a customer fills a form, save to Airtable and send welcome email",
    "Monitor Redis for errors and send Discord alert if found"
];

export function NaturalLanguageBuilder({
    isOpen,
    onClose,
    onWorkflowGenerated
}: NaturalLanguageBuilderProps) {
    const [prompt, setPrompt] = useState('');
    const { generateWorkflow, isGenerating, usage, hasGenerationsLeft } = useAI();

    const handleGenerate = async () => {
        const workflow = await generateWorkflow(prompt);
        if (workflow) {
            onWorkflowGenerated(workflow);
            setPrompt('');
            onClose();
        }
    };

    const handleExampleClick = (example: string) => {
        setPrompt(example);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            handleGenerate();
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
                    />

                    {/* Modal - Fixed width */}
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ pointerEvents: 'none' }}>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl border border-border-default overflow-hidden w-full"
                            style={{ maxWidth: '48rem', pointerEvents: 'auto' }}
                        >
                            {/* Header */}
                            <div className="px-6 py-4 border-b border-border-default bg-gradient-to-r from-primary-light to-accent-light">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 gradient-primary rounded-lg">
                                            <Sparkles className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-semibold text-text-primary">
                                                Create Workflow with AI
                                            </h2>
                                            <p className="text-sm text-text-secondary">
                                                Describe your workflow in plain English
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <X className="w-5 h-5 text-gray-500" />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-6">
                                {/* Textarea */}
                                <div className="mb-4">
                                    <textarea
                                        value={prompt}
                                        onChange={(e) => setPrompt(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Example: Send me a Slack message when I receive a Gmail with 'invoice' in the subject..."
                                        className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-shadow"
                                        disabled={isGenerating}
                                    />
                                    <div className="flex items-center justify-between mt-2">
                                        <span className="text-xs text-gray-500">
                                            {prompt.length} characters
                                        </span>
                                        {usage && (
                                            <span className="text-xs text-gray-500">
                                                {usage.generationsLeft} / {usage.generationsLimit} generations left
                                            </span>
                                        )}
                                    </div>
                                </div >

                                {/* Examples */}
                                < div className="mb-6" >
                                    <p className="text-sm font-medium text-gray-700 mb-2">
                                        Example prompts:
                                    </p>
                                    <div className="space-y-2">
                                        {EXAMPLE_PROMPTS.map((example, index) => (
                                            <button
                                                key={index}
                                                onClick={() => handleExampleClick(example)}
                                                className="w-full text-left px-3 py-2 text-sm text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                                                disabled={isGenerating}
                                            >
                                                • {example}
                                            </button>
                                        ))}
                                    </div>
                                </div >

                                {/* Actions */}
                                < div className="flex items-center gap-3" >
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={handleGenerate}
                                        disabled={!prompt.trim() || isGenerating || !hasGenerationsLeft}
                                        className={`
                      flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium text-white
                      transition-all
                      ${isGenerating || !prompt.trim() || !hasGenerationsLeft
                                                ? 'bg-gray-300 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg shadow-purple-500/30'
                                            }
                    `}
                                    >
                                        {isGenerating ? (
                                            <>
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="w-5 h-5" />
                                                Generate Workflow
                                            </>
                                        )}
                                    </motion.button>

                                    <button
                                        onClick={onClose}
                                        className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                        disabled={isGenerating}
                                    >
                                        Cancel
                                    </button>
                                </div>

                                {/* Keyboard hint */}
                                <p className="text-xs text-text-tertiary mt-3 text-center">
                                    Press <kbd className="px-2 py-1 bg-bg-hover rounded">Cmd</kbd> + <kbd className="px-2 py-1 bg-bg-hover rounded">Enter</kbd> to generate
                                </p>

                                {/* Upgrade CTA if no generations left */}
                                {!hasGenerationsLeft && (
                                    <div className="mt-4 p-4 bg-warning-light border border-warning rounded-lg">
                                        <p className="text-sm text-warning">
                                            <strong>Limit reached!</strong> Upgrade to <Sparkles className="w-4 h-4 inline mx-1" /> Pro for unlimited AI generations.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
}
