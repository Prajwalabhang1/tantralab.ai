/**
 * Credential Service - Manages encrypted credentials
 */

import { CredentialRepository } from '../repositories/CredentialRepository';
import { encryptionService } from './EncryptionService';
import type { CredentialData, DecryptedCredential } from '../types/credential.types';
import axios from 'axios';

export class CredentialService {
    private repo: CredentialRepository;

    constructor() {
        this.repo = new CredentialRepository();
    }

    /**
     * Create a new credential
     */
    async create(data: {
        name: string;
        type: 'oauth2' | 'apiKey' | 'basic' | 'headerAuth' | 'custom';
        data: CredentialData;
        userId?: string;
    }): Promise<DecryptedCredential> {
        // Check if credential name already exists
        const existing = await this.repo.findByName(data.name, data.userId);
        if (existing) {
            throw new Error(`Credential with name "${data.name}" already exists`);
        }

        // Encrypt credential data
        const encryptedData = encryptionService.encryptObject(data.data);

        // Store in database
        const credential = await this.repo.create({
            name: data.name,
            type: data.type,
            encryptedData,
            createdById: data.userId,
        });

        return {
            id: credential.id,
            name: credential.name,
            type: credential.type,
            data: data.data,
            createdAt: credential.createdAt,
            updatedAt: credential.updatedAt,
        };
    }

    /**
     * Get all credentials (with decrypted data)
     */
    async getAll(userId?: string, includeData: boolean = false): Promise<DecryptedCredential[]> {
        const credentials = await this.repo.findAll(userId);

        return credentials.map(cred => ({
            id: cred.id,
            name: cred.name,
            type: cred.type,
            data: includeData
                ? encryptionService.decryptObject(cred.encryptedData)
                : {} as any,
            createdAt: cred.createdAt,
            updatedAt: cred.updatedAt,
        }));
    }

    /**
     * Get a single credential by ID
     */
    async getById(id: string, userId?: string): Promise<DecryptedCredential | null> {
        const credential = await this.repo.findById(id, userId);

        if (!credential) {
            return null;
        }

        const decryptedData = encryptionService.decryptObject(credential.encryptedData);

        return {
            id: credential.id,
            name: credential.name,
            type: credential.type,
            data: decryptedData,
            createdAt: credential.createdAt,
            updatedAt: credential.updatedAt,
        };
    }

    /**
     * Update a credential
     */
    async update(
        id: string,
        data: {
            name?: string;
            data?: CredentialData;
        },
        userId?: string
    ): Promise<DecryptedCredential | null> {
        const credential = await this.repo.findById(id, userId);

        if (!credential) {
            return null;
        }

        // Encrypt new data if provided
        const updateData: any = {};
        if (data.name) {
            updateData.name = data.name;
        }
        if (data.data) {
            updateData.encryptedData = encryptionService.encryptObject(data.data);
        }

        const updated = await this.repo.update(id, updateData);

        if (!updated) {
            return null;
        }

        return {
            id: updated.id,
            name: updated.name,
            type: updated.type,
            data: data.data || encryptionService.decryptObject(updated.encryptedData),
            createdAt: updated.createdAt,
            updatedAt: updated.updatedAt,
        };
    }

    /**
     * Delete a credential
     */
    async delete(id: string, userId?: string): Promise<boolean> {
        return await this.repo.delete(id, userId);
    }

    /**
     * Test OAuth2 credentials (exchange code for token)
     */
    async testOAuth2(credentialId: string, code: string, userId?: string): Promise<any> {
        const credential = await this.getById(credentialId, userId);

        if (!credential || credential.type !== 'oauth2') {
            throw new Error('Invalid OAuth2 credential');
        }

        const oauth2Data = credential.data as any;

        // Exchange authorization code for access token
        const response = await axios.post(oauth2Data.tokenUrl, {
            grant_type: 'authorization_code',
            code,
            client_id: oauth2Data.clientId,
            client_secret: oauth2Data.clientSecret,
            redirect_uri: oauth2Data.redirectUri || `${process.env.APP_URL}/oauth2/callback`,
        });

        // Update credential with tokens
        const updatedData = {
            ...oauth2Data,
            accessToken: response.data.access_token,
            refreshToken: response.data.refresh_token,
            expiresAt: Date.now() + (response.data.expires_in * 1000),
        };

        await this.update(credentialId, { data: updatedData }, userId);

        return {
            success: true,
            accessToken: response.data.access_token,
            expiresIn: response.data.expires_in,
        };
    }

    /**
     * Refresh OAuth2 access token
     */
    async refreshOAuth2Token(credentialId: string, userId?: string): Promise<any> {
        const credential = await this.getById(credentialId, userId);

        if (!credential || credential.type !== 'oauth2') {
            throw new Error('Invalid OAuth2 credential');
        }

        const oauth2Data = credential.data as any;

        if (!oauth2Data.refreshToken) {
            throw new Error('No refresh token available');
        }

        // Refresh access token
        const response = await axios.post(oauth2Data.tokenUrl, {
            grant_type: 'refresh_token',
            refresh_token: oauth2Data.refreshToken,
            client_id: oauth2Data.clientId,
            client_secret: oauth2Data.clientSecret,
        });

        // Update credential with new tokens
        const updatedData = {
            ...oauth2Data,
            accessToken: response.data.access_token,
            refreshToken: response.data.refresh_token || oauth2Data.refreshToken,
            expiresAt: Date.now() + (response.data.expires_in * 1000),
        };

        await this.update(credentialId, { data: updatedData }, userId);

        return {
            success: true,
            accessToken: response.data.access_token,
            expiresIn: response.data.expires_in,
        };
    }
}
