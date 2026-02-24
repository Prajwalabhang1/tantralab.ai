/**
 * Backup Codes Modal Component
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Copy, Check, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

interface BackupCodesModalProps {
    isOpen: boolean;
    onClose: () => void;
    backupCodes: string[];
    isNewSetup?: boolean;
}

export function BackupCodesModal({ isOpen, onClose, backupCodes, isNewSetup = false }: BackupCodesModalProps) {
    const [copied, setCopied] = useState(false);

    const handleCopyAll = async () => {
        await navigator.clipboard.writeText(backupCodes.join('\n'));
        setCopied(true);
        toast.success('Backup codes copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownload = () => {
        const blob = new Blob([backupCodes.join('\n')], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tantrayan-2fa-backup-codes.txt';
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Backup codes downloaded');
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-50"
                    >
                        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
                            {/* Header */}
                            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-amber-50 to-orange-50">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-amber-500 rounded-lg">
                                            <AlertTriangle className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-semibold text-gray-900">
                                                {isNewSetup ? 'Save Your Backup Codes' : 'Backup Codes'}
                                            </h2>
                                            <p className="text-sm text-gray-600">
                                                Store these codes in a safe place
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="p-2 hover:bg-amber-100 rounded-lg transition-colors"
                                    >
                                        <X className="w-5 h-5 text-gray-500" />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-6">
                                {isNewSetup && (
                                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                                        <p className="text-sm text-red-800 font-medium">
                                            ⚠️ Save these codes now! They won't be shown again.
                                        </p>
                                    </div>
                                )}

                                <p className="text-sm text-gray-600 mb-4">
                                    Each code can be used once if you lose access to your authenticator app.
                                </p>

                                {/* Backup Codes Grid */}
                                <div className="grid grid-cols-2 gap-2 mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    {backupCodes.map((code, index) => (
                                        <code key={index} className="px-3 py-2 bg-white border border-gray-300 rounded text-sm font-mono text-center">
                                            {code}
                                        </code>
                                    ))}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleCopyAll}
                                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium text-gray-700 transition-colors"
                                    >
                                        {copied ? (
                                            <>
                                                <Check className="w-4 h-4" />
                                                Copied!
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-4 h-4" />
                                                Copy All
                                            </>
                                        )}
                                    </button>
                                    <button
                                        onClick={handleDownload}
                                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 rounded-lg font-medium text-white transition-colors"
                                    >
                                        <Download className="w-4 h-4" />
                                        Download
                                    </button>
                                </div>

                                {isNewSetup && (
                                    <button
                                        onClick={onClose}
                                        className="w-full mt-3 px-4 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                    >
                                        I've Saved My Codes
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
