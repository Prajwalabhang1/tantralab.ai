/**
 * Template Detail Modal Component
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, Users, Download, Sparkles } from 'lucide-react';
import type { WorkflowTemplate } from '../../services/templateService';
import { toast } from 'sonner';

interface TemplateDetailProps {
    template: WorkflowTemplate | null;
    isOpen: boolean;
    onClose: () => void;
    onUse: (template: WorkflowTemplate, name?: string) => Promise<void>;
}

export function TemplateDetail({ template, isOpen, onClose, onUse }: TemplateDetailProps) {
    const [workflowName, setWorkflowName] = useState('');
    const [rating, setRating] = useState(0);
    const [isUsing, setIsUsing] = useState(false);

    if (!template) return null;

    const handleUse = async () => {
        setIsUsing(true);
        try {
            await onUse(template, workflowName || `${template.name} (Copy)`);
            onClose();
            setWorkflowName('');
        } catch (error) {
            toast.error('Failed to create workflow from template');
        } finally {
            setIsUsing(false);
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

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl max-h-[90vh] overflow-hidden z-50"
                    >
                        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
                            {/* Header with Image */}
                            <div className="relative h-64 bg-gradient-to-br from-purple-500 to-pink-500">
                                {template.imageUrl && (
                                    <img
                                        src={template.imageUrl}
                                        alt={template.name}
                                        className="w-full h-full object-cover opacity-80"
                                    />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                                {/* Close Button */}
                                <button
                                    onClick={onClose}
                                    className="absolute top-4 right-4 p-2 bg-white/10 backdrop-blur-sm hover:bg-white/20 rounded-lg transition-colors"
                                >
                                    <X className="w-5 h-5 text-white" />
                                </button>

                                {/* Title & Stats Overlay */}
                                <div className="absolute bottom-4 left-4 right-4">
                                    <h2 className="text-3xl font-bold text-white mb-2">{template.name}</h2>
                                    <div className="flex items-center gap-4 text-white/90 text-sm">
                                        <div className="flex items-center gap-1">
                                            <Star className="w-4 h-4 fill-current text-amber-300" />
                                            <span className="font-medium">{template.rating.toFixed(1)}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Users className="w-4 h-4" />
                                            <span>{template.usageCount} uses</span>
                                        </div>
                                        <span className="px-2 py-1 bg-white/20 backdrop-blur-sm rounded text-xs">
                                            {template.category}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-6 max-h-96 overflow-y-auto">
                                <p className="text-gray-700 mb-4">{template.description}</p>

                                {/* Tags */}
                                <div className="flex flex-wrap gap-2 mb-6">
                                    {template.tags.map(tag => (
                                        <span key={tag} className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">
                                            #{tag}
                                        </span>
                                    ))}
                                </div>

                                {/* Workflow Preview */}
                                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                                    <h3 className="font-semibold text-gray-900 mb-2">What's Included:</h3>
                                    <ul className="text-sm text-gray-600 space-y-1">
                                        <li>• {template.workflow?.nodes?.length || 0} pre-configured nodes</li>
                                        <li>• {template.workflow?.connections?.length || 0} connections</li>
                                        <li>• Ready to customize and deploy</li>
                                    </ul>
                                </div>

                                {/* Name Input */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Workflow Name (optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={workflowName}
                                        onChange={(e) => setWorkflowName(e.target.value)}
                                        placeholder={`${template.name} (Copy)`}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                                    />
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3">
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={handleUse}
                                        disabled={isUsing}
                                        className={`
                      flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium text-white
                      transition-all
                      ${isUsing
                                                ? 'bg-gray-300 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg shadow-purple-500/30'
                                            }
                    `}
                                    >
                                        {isUsing ? (
                                            <>
                                                <Sparkles className="w-5 h-5 animate-spin" />
                                                Creating...
                                            </>
                                        ) : (
                                            <>
                                                <Download className="w-5 h-5" />
                                                Use This Template
                                            </>
                                        )}
                                    </motion.button>

                                    <button
                                        onClick={onClose}
                                        className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
