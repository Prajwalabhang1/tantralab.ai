/**
 * Smart Suggestions Panel - Context-aware node recommendations
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Plus, TrendingUp, Loader2 } from 'lucide-react';
import { useAI } from '../../hooks/useAI';
import type { Workflow } from '../../services/aiService';

interface SmartSuggestionsPanelProps {
    currentWorkflow?: Workflow;
    lastNode?: { id: string; type: string; output?: any };
    onAddNode: (nodeType: string, suggestedParams?: any) => void;
    isVisible?: boolean;
}

export function SmartSuggestionsPanel({
    currentWorkflow,
    lastNode,
    onAddNode,
    isVisible = true
}: SmartSuggestionsPanelProps) {
    const { suggestNodes, isSuggesting } = useAI();
    const [suggestions, setSuggestions] = useState<any[]>([]);

    useEffect(() => {
        if (lastNode && currentWorkflow) {
            loadSuggestions();
        }
    }, [lastNode?.id]);

    const loadSuggestions = async () => {
        if (!currentWorkflow) return;

        const result = await suggestNodes(currentWorkflow, { lastNode });
        setSuggestions(result || []);
    };

    if (!isVisible || !lastNode) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="fixed right-6 top-24 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-40"
            >
                {/* Header */}
                <div className="px-4 py-3 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                    <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-purple-500" />
                        <h3 className="font-semibold text-gray-900">AI Suggestions</h3>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">Recommended next nodes</p>
                </div>

                {/* Content */}
                <div className="p-4 max-h-96 overflow-y-auto">
                    {isSuggesting ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                        </div>
                    ) : suggestions.length > 0 ? (
                        <div className="space-y-2">
                            {suggestions.map((suggestion, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="group border border-gray-200 rounded-lg p-3 hover:border-purple-300 hover:bg-purple-50 transition-all cursor-pointer"
                                    onClick={() => onAddNode(suggestion.nodeType, suggestion.suggestedParams)}
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex-1">
                                            <h4 className="font-medium text-gray-900 text-sm group-hover:text-purple-700">
                                                {suggestion.nodeType}
                                            </h4>
                                            <p className="text-xs text-gray-600 mt-1">
                                                {suggestion.reason}
                                            </p>
                                        </div>
                                        <button className="p-1 rounded hover:bg-purple-200 transition-colors">
                                            <Plus className="w-4 h-4 text-purple-600" />
                                        </button>
                                    </div>

                                    {/* Confidence Bar */}
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${suggestion.confidence * 100}%` }}
                                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                                className={`h-full rounded-full ${suggestion.confidence >= 0.9 ? 'bg-green-500' :
                                                        suggestion.confidence >= 0.7 ? 'bg-amber-500' :
                                                            'bg-gray-400'
                                                    }`}
                                            />
                                        </div>
                                        <span className="text-xs text-gray-500 font-medium">
                                            {Math.round(suggestion.confidence * 100)}%
                                        </span>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">
                            <TrendingUp className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                            <p className="text-sm">No suggestions available</p>
                            <p className="text-xs mt-1">Add a node to get started</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                {suggestions.length > 0 && (
                    <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-center">
                        <p className="text-xs text-gray-500">
                            Powered by AI ✨
                        </p>
                    </div>
                )}
            </motion.div>
        </AnimatePresence>
    );
}
