/**
 * Credential Type Definitions for Frontend
 */

export interface Credential {
    id: string;
    name: string;
    type: 'apiKey' | 'basic' | 'headerAuth' | 'oauth2';
    createdAt: string;
    updatedAt: string;
}

export interface CredentialWithData extends Credential {
    data: CredentialData;
}

export type CredentialData =
    | ApiKeyCredentialData
    | BasicAuthCredentialData
    | HeaderAuthCredentialData
    | OAuth2CredentialData;

export interface ApiKeyCredentialData {
    type: 'apiKey';
    apiKey: string;
    placement: 'header' | 'query';
    keyName: string;
}

export interface BasicAuthCredentialData {
    type: 'basic';
    username: string;
    password: string;
}

export interface HeaderAuthCredentialData {
    type: 'headerAuth';
    headerName: string;
    headerValue: string;
}

export interface OAuth2CredentialData {
    type: 'oauth2';
    clientId: string;
    clientSecret: string;
    authUrl: string;
    tokenUrl: string;
    scopes?: string;
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
}
