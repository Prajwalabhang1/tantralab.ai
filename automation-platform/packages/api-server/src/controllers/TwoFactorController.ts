/**
 * Two-Factor Authentication Controller
 * API endpoints for 2FA management
 */

import { Request, Response } from 'express';
import { TwoFactorService } from '../services/TwoFactorService';

// Extend Request type to include user
interface AuthRequest extends Request {
    user?: { id: string; email: string };
}
import { AppDataSource } from '../config/database';
import { User } from '../entities/User.entity';

const twoFactorService = new TwoFactorService(
    AppDataSource.getRepository(User)
);

export class TwoFactorController {
    /**
     * POST /api/auth/2fa/setup
     * Generate 2FA secret and QR code
     */
    static async setup(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.id;
            const email = req.user!.email;

            const result = await twoFactorService.generateSecret(userId, email);

            res.json({
                success: true,
                secret: result.secret,
                qrCode: result.qrCode,
                backupCodes: result.backupCodes,
                message: 'Scan QR code with your authenticator app and verify to enable 2FA'
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/auth/2fa/enable
     * Enable 2FA after verification
     */
    static async enable(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.id;
            const { token } = req.body;

            if (!token) {
                return res.status(400).json({
                    success: false,
                    error: 'Verification token required'
                });
            }

            await twoFactorService.enable2FA(userId, token);

            res.json({
                success: true,
                message: '2FA enabled successfully'
            });
        } catch (error: any) {
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/auth/2fa/disable
     * Disable 2FA
     */
    static async disable(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.id;
            const { token } = req.body;

            if (!token) {
                return res.status(400).json({
                    success: false,
                    error: 'Verification token required'
                });
            }

            await twoFactorService.disable2FA(userId, token);

            res.json({
                success: true,
                message: '2FA disabled successfully'
            });
        } catch (error: any) {
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/auth/2fa/verify
     * Verify 2FA token during login
     */
    static async verify(req: Request, res: Response) {
        try {
            const { userId, token, backupCode } = req.body;

            if (!userId) {
                return res.status(400).json({
                    success: false,
                    error: 'User ID required'
                });
            }

            // Try backup code first if provided
            if (backupCode) {
                const isValid = await twoFactorService.verifyBackupCode(userId, backupCode);

                if (isValid) {
                    return res.json({
                        success: true,
                        verified: true,
                        message: 'Backup code verified. Please regenerate backup codes.'
                    });
                }
            }

            // Verify TOTP token
            if (!token) {
                return res.status(400).json({
                    success: false,
                    error: 'Token or backup code required'
                });
            }

            const user = await AppDataSource.getRepository(User).findOne({
                where: { id: userId }
            });

            if (!user || !user.twoFactorSecret) {
                return res.status(400).json({
                    success: false,
                    error: '2FA not set up'
                });
            }

            const isValid = twoFactorService.verifyToken(user.twoFactorSecret, token);

            res.json({
                success: true,
                verified: isValid
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/auth/2fa/backup-codes/regenerate
     * Regenerate backup codes
     */
    static async regenerateBackupCodes(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.id;
            const { token } = req.body;

            if (!token) {
                return res.status(400).json({
                    success: false,
                    error: 'Verification token required'
                });
            }

            const backupCodes = await twoFactorService.regenerateBackupCodes(userId, token);

            res.json({
                success: true,
                backupCodes,
                message: 'Save these backup codes in a secure location'
            });
        } catch (error: any) {
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/auth/2fa/status
     * Get 2FA status for user
     */
    static async getStatus(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.id;
            const enabled = await twoFactorService.is2FAEnabled(userId);

            res.json({
                success: true,
                enabled
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}
