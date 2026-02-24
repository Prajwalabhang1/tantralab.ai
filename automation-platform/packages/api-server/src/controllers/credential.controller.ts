/**
 * Credential Controller - HTTP endpoints for credential management
 */

import { Request, Response } from 'express';
import { CredentialService } from '../services/CredentialService';

export class CredentialController {
    private service: CredentialService;

    constructor() {
        this.service = new CredentialService();
    }

    /**
     * GET /api/credentials - List all credentials
     */
    async getAll(req: Request, res: Response): Promise<void> {
        try {
            // Get userId from auth middleware (if implemented)
            const userId = (req as any).user?.id;
            const includeData = req.query.includeData === 'true';

            const credentials = await this.service.getAll(userId, includeData);

            // Never return sensitive data in list view
            const sanitized = credentials.map(cred => ({
                id: cred.id,
                name: cred.name,
                type: cred.type,
                createdAt: cred.createdAt,
                updatedAt: cred.updatedAt,
            }));

            res.json(sanitized);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * GET /api/credentials/:id - Get credential by ID
     */
    async getById(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const credential = await this.service.getById(req.params.id, userId);

            if (!credential) {
                res.status(404).json({ error: 'Credential not found' });
                return;
            }

            res.json(credential);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/credentials - Create new credential
     */
    async create(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const { name, type, data } = req.body;

            if (!name || !type || !data) {
                res.status(400).json({ error: 'Missing required fields: name, type, data' });
                return;
            }

            const credential = await this.service.create({
                name,
                type,
                data,
                userId,
            });

            res.status(201).json(credential);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /api/credentials/:id - Update credential
     */
    async update(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const { name, data } = req.body;

            const credential = await this.service.update(
                req.params.id,
                { name, data },
                userId
            );

            if (!credential) {
                res.status(404).json({ error: 'Credential not found' });
                return;
            }

            res.json(credential);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/credentials/:id - Delete credential
     */
    async delete(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const deleted = await this.service.delete(req.params.id, userId);

            if (!deleted) {
                res.status(404).json({ error: 'Credential not found' });
                return;
            }

            res.status(204).send();
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/credentials/:id/oauth2/exchange - Exchange OAuth2 code for token
     */
    async oAuth2Exchange(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const { code } = req.body;

            if (!code) {
                res.status(400).json({ error: 'Authorization code required' });
                return;
            }

            const result = await this.service.testOAuth2(req.params.id, code, userId);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/credentials/:id/oauth2/refresh - Refresh OAuth2 access token
     */
    async oAuth2Refresh(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const result = await this.service.refreshOAuth2Token(req.params.id, userId);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
}
