/**
 * Two-Factor Authentication Section Component
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, ShieldCheck, ShieldOff, Loader2, Key } from 'lucide-react';
import { twoFactorService } from '../../services/twoFactorService';
import { QRCodeDisplay } from './QRCodeDisplay';
import { BackupCodesModal } from './BackupCodesModal';
import { toast } from 'sonner';

export function TwoFactorSection() {
    const [isEnabling, setIsEnabling] = useState(false);
    const [isDisabling, setIsDisabling] = useState(false);
    const [setupData, setSetupData] = useState<{ secret: string; qrCode: string } | null>(null);
    const [verificationToken, setVerificationToken] = useState('');
    const [backupCodes, setBackupCodes] = useState<string[]>([]);
    const [showBackupCodes, setShowBackupCodes] = useState(false);
    const queryClient = useQueryClient();

    // Get 2FA status
    const { data: status, isLoading } = useQuery({
        queryKey: ['2fa-status'],
        queryFn: twoFactorService.getStatus
    });

    // Setup mutation
    const setupMutation = useMutation({
        mutationFn: twoFactorService.setup,
        onSuccess: (data) => {
            setSetupData({ secret: data.secret, qrCode: data.qrCode });
            setIsEnabling(true);
            toast.success('2FA setup initiated');
        },
        onError: () => {
            toast.error('Failed to setup 2FA');
        }
    });

    // Enable mutation
    const enableMutation = useMutation({
        mutationFn: (token: string) => twoFactorService.enable(token),
        onSuccess: (data) => {
            setBackupCodes(data.backupCodes);
            setShowBackupCodes(true);
            setIsEnabling(false);
            setSetupData(null);
            setVerificationToken('');
            queryClient.invalidateQueries({ queryKey: ['2fa-status'] });
            toast.success('2FA enabled successfully!');
        },
        onError: () => {
            toast.error('Invalid verification code. Please try again.');
        }
    });

    // Disable mutation
    const disableMutation = useMutation({
        mutationFn: (token: string) => twoFactorService.disable(token),
        onSuccess: () => {
            setIsDisabling(false);
            setVerificationToken('');
            queryClient.invalidateQueries({ queryKey: ['2fa-status'] });
            toast.success('2FA disabled');
        },
        onError: () => {
            toast.error('Invalid verification code. Please try again.');
        }
    });

    // Regenerate backup codes
    const regenerateMutation = useMutation({
        mutationFn: (token: string) => twoFactorService.regenerateBackupCodes(token),
        onSuccess: (data) => {
            setBackupCodes(data.backupCodes);
            setShowBackupCodes(true);
            toast.success('Backup codes regenerated');
        },
        onError: () => {
            toast.error('Failed to regenerate backup codes');
        }
    });

    const handleStartEnabling = () => {
        setupMutation.mutate();
    };

    const handleConfirmEnable = () => {
        if (verificationToken.length === 6) {
            enableMutation.mutate(verificationToken);
        } else {
            toast.error('Please enter a 6-digit code');
        }
    };

    const handleConfirmDisable = () => {
        if (verificationToken.length === 6) {
            disableMutation.mutate(verificationToken);
        } else {
            toast.error('Please enter a 6-digit code');
        }
    };

    const handleCancelSetup = () => {
        setIsEnabling(false);
        setIsDisabling(false);
        setSetupData(null);
        setVerificationToken('');
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-8">
                <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${status?.enabled ? 'bg-green-100' : 'bg-gray-100'}`}>
                        {status?.enabled ? (
                            <ShieldCheck className="w-6 h-6 text-green-600" />
                        ) : (
                            <Shield className="w-6 h-6 text-gray-600" />
                        )}
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">Two-Factor Authentication</h3>
                        <p className="text-sm text-gray-600">
                            {status?.enabled
                                ? '2FA is enabled. Your account is protected.'
                                : 'Add an extra layer of security to your account'}
                        </p>
                    </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${status?.enabled
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                    {status?.enabled ? 'Enabled' : 'Disabled'}
                </div>
            </div>

            {/* Setup Flow */}
            {isEnabling && setupData && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 space-y-4">
                    <h4 className="font-semibold text-gray-900">Step 1: Scan QR Code</h4>
                    <QRCodeDisplay qrCode={setupData.qrCode} secret={setupData.secret} />

                    <div className="pt-4 border-t border-purple-200">
                        <h4 className="font-semibold text-gray-900 mb-3">Step 2: Verify Code</h4>
                        <p className="text-sm text-gray-600 mb-3">
                            Enter the 6-digit code from your authenticator app:
                        </p>
                        <input
                            type="text"
                            maxLength={6}
                            value={verificationToken}
                            onChange={(e) => setVerificationToken(e.target.value.replace(/\D/g, ''))}
                            placeholder="000000"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl font-mono tracking-widest focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none mb-4"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={handleConfirmEnable}
                                disabled={enableMutation.isPending || verificationToken.length !== 6}
                                className="flex-1 px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-300 text-white rounded-lg font-medium transition-colors"
                            >
                                {enableMutation.isPending ? 'Verifying...' : 'Enable 2FA'}
                            </button>
                            <button
                                onClick={handleCancelSetup}
                                className="px-4 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Disable Flow */}
            {isDisabling && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 space-y-4">
                    <h4 className="font-semibold text-gray-900">Disable Two-Factor Authentication</h4>
                    <p className="text-sm text-gray-600">
                        Enter a verification code from your authenticator app to disable 2FA:
                    </p>
                    <input
                        type="text"
                        maxLength={6}
                        value={verificationToken}
                        onChange={(e) => setVerificationToken(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl font-mono tracking-widest focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none mb-4"
                    />
                    <div className="flex gap-2">
                        <button
                            onClick={handleConfirmDisable}
                            disabled={disableMutation.isPending || verificationToken.length !== 6}
                            className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-gray-300 text-white rounded-lg font-medium transition-colors"
                        >
                            {disableMutation.isPending ? 'Disabling...' : 'Disable 2FA'}
                        </button>
                        <button
                            onClick={handleCancelSetup}
                            className="px-4 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Actions */}
            {!isEnabling && !isDisabling && (
                <div className="flex gap-3">
                    {status?.enabled ? (
                        <>
                            <button
                                onClick={() => {
                                    const token = prompt('Enter a 6-digit code from your authenticator to regenerate backup codes:');
                                    if (token && token.length === 6) {
                                        regenerateMutation.mutate(token);
                                    }
                                }}
                                disabled={regenerateMutation.isPending}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium text-gray-700 transition-colors"
                            >
                                <Key className="w-4 h-4" />
                                Regenerate Backup Codes
                            </button>
                            <button
                                onClick={() => setIsDisabling(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg font-medium text-red-700 transition-colors"
                            >
                                <ShieldOff className="w-4 h-4" />
                                Disable 2FA
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={handleStartEnabling}
                            disabled={setupMutation.isPending}
                            className="flex items-center gap-2 px-6 py-3 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-300 text-white rounded-lg font-medium transition-colors"
                        >
                            {setupMutation.isPending ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Setting up...
                                </>
                            ) : (
                                <>
                                    <ShieldCheck className="w-5 h-5" />
                                    Enable Two-Factor Authentication
                                </>
                            )}
                        </button>
                    )}
                </div>
            )}

            {/* Backup Codes Modal */}
            <BackupCodesModal
                isOpen={showBackupCodes}
                onClose={() => setShowBackupCodes(false)}
                backupCodes={backupCodes}
                isNewSetup={!status?.enabled}
            />
        </div>
    );
}
