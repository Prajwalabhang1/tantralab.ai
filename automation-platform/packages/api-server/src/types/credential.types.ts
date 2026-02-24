/**
 * Credential Type Definitions
 */

export interface OAuth2Credential {
    type: 'oauth2';
    clientId: string;
    clientSecret: string;
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    authUrl: string;
    tokenUrl: string;
    scopes?: string[];
}

export interface ApiKeyCredential {
    type: 'apiKey';
    apiKey: string;
    placement: 'header' | 'query';
    keyName: string;
}

export interface BasicAuthCredential {
    type: 'basic';
    username: string;
    password: string;
}

export interface HeaderAuthCredential {
    type: 'headerAuth';
    headerName: string;
    headerValue: string;
}

export interface CustomCredential {
    type: 'custom';
    data: Record<string, any>;
}

export type CredentialData =
    | OAuth2Credential
    | ApiKeyCredential
    | BasicAuthCredential
    | HeaderAuthCredential
    | CustomCredential;

/**
 * Credential with decrypted data
 */
export interface DecryptedCredential {
    id: string;
    name: string;
    type: string;
    data: CredentialData;
    createdAt: Date;
    updatedAt: Date;
}
