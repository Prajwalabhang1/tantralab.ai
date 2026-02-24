/**
 * Two-Factor Authentication Service
 * Implements TOTP-based 2FA with QR code generation
 */

import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { Repository } from 'typeorm';
import { User } from '../entities/User.entity';
import crypto from 'crypto';

export interface TwoFactorSecret {
    secret: string;
    qrCode: string;
    backupCodes: string[];
}

export class TwoFactorService {
    constructor(
        private userRepository: Repository<User>
    ) { }

    /**
     * Generate 2FA secret and QR code for user
     */
    async generateSecret(userId: string, email: string): Promise<TwoFactorSecret> {
        const secret = speakeasy.generateSecret({
            name: `Tantrayan (${email})`,
            issuer: 'Tantrayan',
            length: 32
        });

        // Generate QR code for authenticator apps
        const qrCode = await QRCode.toDataURL(secret.otpauth_url!);

        // Generate backup codes
        const backupCodes = this.generateBackupCodes(8);

        // Store secret temporarily (user must verify before enabling)
        await this.userRepository.update(userId, {
            twoFactorSecret: secret.base32,
            twoFactorBackupCodes: backupCodes.map(code => this.hashBackupCode(code)),
            twoFactorEnabled: false // Not enabled until verified
        });

        return {
            secret: secret.base32,
            qrCode,
            backupCodes
        };
    }

    /**
     * Verify TOTP token
     */
    verifyToken(secret: string, token: string): boolean {
        return speakeasy.totp.verify({
            secret,
            encoding: 'base32',
            token,
            window: 2 // Allow 2 time steps before/after (60 seconds)
        });
    }

    /**
     * Enable 2FA after verification
     */
    async enable2FA(userId: string, verificationToken: string): Promise<boolean> {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!user || !user.twoFactorSecret) {
            throw new Error('2FA setup not started');
        }

        // Verify the token
        const isValid = this.verifyToken(user.twoFactorSecret, verificationToken);

        if (!isValid) {
            throw new Error('Invalid verification token');
        }

        // Enable 2FA
        await this.userRepository.update(userId, {
            twoFactorEnabled: true
        });

        return true;
    }

    /**
     * Disable 2FA
     */
    async disable2FA(userId: string, token: string): Promise<boolean> {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!user || !user.twoFactorEnabled) {
            throw new Error('2FA not enabled');
        }

        // Verify token before disabling
        const isValid = this.verifyToken(user.twoFactorSecret!, token);

        if (!isValid) {
            throw new Error('Invalid token');
        }

        // Disable 2FA and clear secrets
        await this.userRepository.update(userId, {
            twoFactorEnabled: false,
            twoFactorSecret: null,
            twoFactorBackupCodes: []
        });

        return true;
    }

    /**
     * Verify backup code
     */
    async verifyBackupCode(userId: string, backupCode: string): Promise<boolean> {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!user || !user.twoFactorBackupCodes) {
            return false;
        }

        const hashedCode = this.hashBackupCode(backupCode);
        const codeIndex = user.twoFactorBackupCodes.indexOf(hashedCode);

        if (codeIndex === -1) {
            return false;
        }

        // Remove used backup code
        const updatedCodes = [...user.twoFactorBackupCodes];
        updatedCodes.splice(codeIndex, 1);

        await this.userRepository.update(userId, {
            twoFactorBackupCodes: updatedCodes
        });

        return true;
    }

    /**
     * Regenerate backup codes
     */
    async regenerateBackupCodes(userId: string, token: string): Promise<string[]> {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!user || !user.twoFactorEnabled) {
            throw new Error('2FA not enabled');
        }

        // Verify token before regenerating
        const isValid = this.verifyToken(user.twoFactorSecret!, token);

        if (!isValid) {
            throw new Error('Invalid token');
        }

        // Generate new backup codes
        const backupCodes = this.generateBackupCodes(8);

        await this.userRepository.update(userId, {
            twoFactorBackupCodes: backupCodes.map(code => this.hashBackupCode(code))
        });

        return backupCodes;
    }

    /**
     * Generate backup codes
     */
    private generateBackupCodes(count: number): string[] {
        const codes: string[] = [];

        for (let i = 0; i < count; i++) {
            // Generate 8-character alphanumeric code
            const code = crypto.randomBytes(4).toString('hex').toUpperCase();
            codes.push(code);
        }

        return codes;
    }

    /**
     * Hash backup code for storage
     */
    private hashBackupCode(code: string): string {
        return crypto.createHash('sha256').update(code).digest('hex');
    }

    /**
     * Check if user has 2FA enabled
     */
    async is2FAEnabled(userId: string): Promise<boolean> {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        return user?.twoFactorEnabled || false;
    }
}
