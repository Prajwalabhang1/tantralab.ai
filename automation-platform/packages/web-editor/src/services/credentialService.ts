/**
 * Credential Service - Frontend API client for credential management
 */

import api from '../lib/api';
import type { Credential, CredentialData } from '../types/credential.types';

export const credentialService = {
    /**
     * Get all credentials (without sensitive data)
     */
    getAll: async (): Promise<Credential[]> => {
        return await api.getCredentials();
    },

    /**
     * Get a single credential by ID (with decrypted data)
     */
    getById: async (id: string): Promise<Credential> => {
        return await api.getCredential(id);
    },

    /**
     * Create a new credential
     */
    create: async (data: {
        name: string;
        type: 'apiKey' | 'basic' | 'headerAuth' | 'oauth2';
        data: CredentialData;
    }): Promise<Credential> => {
        return await api.createCredential(data);
    },

    /**
     * Update a credential
     */
    update: async (id: string, data: {
        name?: string;
        data?: CredentialData;
    }): Promise<Credential> => {
        return await api.updateCredential(id, data);
    },

    /**
     * Delete a credential
     */
    delete: async (id: string): Promise<void> => {
        await api.deleteCredential(id);
    },

    /**
     * Exchange OAuth2 authorization code for access token
     */
    oauth2Exchange: async (credentialId: string, code: string): Promise<any> => {
        return await api.client.post(`/credentials/${credentialId}/oauth2/exchange`, { code });
    },

    /**
     * Refresh OAuth2 access token
     */
    oauth2Refresh: async (credentialId: string): Promise<any> => {
        return await api.client.post(`/credentials/${credentialId}/oauth2/refresh`, {});
    },
};
