/**
 * Debug Assistant - AI-powered error analysis and solutions
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, Lightbulb, Wrench, Copy, Check } from 'lucide-react';
import { useAI } from '../../hooks/useAI';
import { toast } from 'sonner';
import type { Workflow } from '../../services/aiService';

interface DebugAssistantProps {
    error: any;
    workflow: Workflow;
    onClose: () => void;
    onAutoFix?: (fixedWorkflow: Workflow) => void;
}

export function DebugAssistant({ error, workflow, onClose, onAutoFix }: DebugAssistantProps) {
    const { debugError, isDebugging } = useAI();
    const [analysis, setAnalysis] = useState<any>(null);
    const [copied, setCopied] = useState(false);

    useState(() => {
        loadAnalysis();
    });

    const loadAnalysis = async () => {
        const result = await debugError(error, workflow);
        setAnalysis(result);
    };

    const handleCopyError = async () => {
        await navigator.clipboard.writeText(error.message);
        setCopied(true);
        toast.success('Error copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleAutoFix = () => {
        if (analysis?.autoFix && onAutoFix) {
            onAutoFix(analysis.autoFix);
            toast.success('Auto-fix applied!');
            onClose();
        }
    };

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'critical': return 'text-red-700 bg-red-50 border-red-200';
            case 'high': return 'text-orange-700 bg-orange-50 border-orange-200';
            case 'medium': return 'text-amber-700 bg-amber-50 border-amber-200';
            default: return 'text-blue-700 bg-blue-50 border-blue-200';
        }
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25 }}
                className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-200 shadow-2xl z-50 max-h-[70vh] overflow-hidden"
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-red-50 to-orange-50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-500 rounded-lg">
                            <AlertTriangle className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900">AI Debug Assistant</h3>
                            <p className="text-sm text-gray-600">Analyzing error and suggesting fixes...</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto max-h-[calc(70vh-80px)]">
                    {isDebugging ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-center">
                                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                                <p className="text-gray-600">Analyzing error with AI...</p>
                            </div>
                        </div>
                    ) : analysis ? (
                        <div className="space-y-6">
                            {/* Severity Badge */}
                            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${getSeverityColor(analysis.severity)}`}>
                                <AlertTriangle className="w-4 h-4" />
                                <span className="text-sm font-medium capitalize">{analysis.severity} Severity</span>
                            </div>

                            {/* Error Message */}
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <h4 className="font-semibold text-red-900 mb-2">Error Details</h4>
                                        <code className="text-sm text-red-800 block">{error.message}</code>
                                    </div>
                                    <button
                                        onClick={handleCopyError}
                                        className="p-2 hover:bg-red-100 rounded transition-colors"
                                    >
                                        {copied ? (
                                            <Check className="w-4 h-4 text-green-600" />
                                        ) : (
                                            <Copy className="w-4 h-4 text-red-700" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* AI Analysis */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <div className="flex items-start gap-3">
                                    <Lightbulb className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <h4 className="font-semibold text-blue-900 mb-2">AI Analysis</h4>
                                        <p className="text-sm text-blue-800 leading-relaxed">{analysis.analysis}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Suggested Fixes */}
                            {analysis.suggestions && analysis.suggestions.length > 0 && (
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                    <h4 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
                                        <Wrench className="w-5 h-5" />
                                        Suggested Fixes
                                    </h4>
                                    <ol className="space-y-2">
                                        {analysis.suggestions.map((suggestion: string, index: number) => (
                                            <li key={index} className="text-sm text-green-800 flex gap-2">
                                                <span className="font-semibold flex-shrink-0">{index + 1}.</span>
                                                <span>{suggestion}</span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}

                            {/* Auto-fix Button */}
                            {analysis.autoFixAvailable && (
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleAutoFix}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg font-medium shadow-lg shadow-purple-500/30"
                                >
                                    <Wrench className="w-5 h-5" />
                                    Apply Auto-Fix
                                </motion.button>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12 text-gray-500">
                            <p>Failed to load analysis. Please try again.</p>
                        </div>
                    )}
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
