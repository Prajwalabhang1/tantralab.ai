/**
 * Two-Factor Authentication Service
 */

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface TwoFactorSetupResponse {
    secret: string;
    qrCode: string;
    backupCodes: string[];
}

export interface TwoFactorStatus {
    enabled: boolean;
    backupCodesRemaining?: number;
}

class TwoFactorService {
    /**
     * Setup 2FA and get QR code
     */
    async setup(): Promise<TwoFactorSetupResponse> {
        const response = await axios.post(`${API_URL}/auth/2fa/setup`);
        return response.data;
    }

    /**
     * Enable 2FA with verification token
     */
    async enable(token: string): Promise<{ success: boolean; backupCodes: string[] }> {
        const response = await axios.post(`${API_URL}/auth/2fa/enable`, { token });
        return response.data;
    }

    /**
     * Disable 2FA with verification token
     */
    async disable(token: string): Promise<{ success: boolean }> {
        const response = await axios.post(`${API_URL}/auth/2fa/disable`, { token });
        return response.data;
    }

    /**
     * Verify a 2FA token
     */
    async verify(token: string): Promise<{ valid: boolean }> {
        const response = await axios.post(`${API_URL}/auth/2fa/verify`, { token });
        return response.data;
    }

    /**
     * Regenerate backup codes
     */
    async regenerateBackupCodes(token: string): Promise<{ backupCodes: string[] }> {
        const response = await axios.post(`${API_URL}/auth/2fa/backup-codes`, { token });
        return response.data;
    }

    /**
     * Get 2FA status
     */
    async getStatus(): Promise<TwoFactorStatus> {
        const response = await axios.get(`${API_URL}/auth/2fa/status`);
        return response.data;
    }
}

export const twoFactorService = new TwoFactorService();
