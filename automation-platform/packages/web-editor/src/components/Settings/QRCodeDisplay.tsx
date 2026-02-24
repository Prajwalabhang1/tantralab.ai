/**
 * QR Code Display Component for 2FA Setup
 */

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

interface QRCodeDisplayProps {
    qrCode: string;
    secret: string;
}

export function QRCodeDisplay({ qrCode, secret }: QRCodeDisplayProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(secret);
        setCopied(true);
        toast.success('Secret key copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-4">
            <div className="bg-white p-6 rounded-lg border-2 border-gray-200 flex flex-col items-center">
                <img
                    src={qrCode}
                    alt="2FA QR Code"
                    className="w-64 h-64"
                />
                <p className="text-sm text-gray-600 mt-4 text-center">
                    Scan this QR code with your authenticator app
                </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-2">
                    Or enter this code manually:
                </p>
                <div className="flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded font-mono text-sm">
                        {secret}
                    </code>
                    <button
                        onClick={handleCopy}
                        className="p-2 hover:bg-gray-200 rounded transition-colors"
                        title="Copy to clipboard"
                    >
                        {copied ? (
                            <Check className="w-5 h-5 text-green-600" />
                        ) : (
                            <Copy className="w-5 h-5 text-gray-600" />
                        )}
                    </button>
                </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                    <strong>Recommended apps:</strong> Google Authenticator, Authy, Microsoft Authenticator
                </p>
            </div>
        </div>
    );
}
