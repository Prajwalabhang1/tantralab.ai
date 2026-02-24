/**
 * Encryption Service - AES-256 encryption for sensitive data
 * Used for encrypting credentials, API keys, OAuth tokens, etc.
 */

import * as crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 64;

export class EncryptionService {
    private encryptionKey: Buffer;

    constructor() {
        const key = process.env.ENCRYPTION_KEY;

        if (!key) {
            throw new Error('ENCRYPTION_KEY environment variable is required');
        }

        if (key.length < 32) {
            throw new Error('ENCRYPTION_KEY must be at least 32 characters long');
        }

        // Derive encryption key from environment variable
        this.encryptionKey = crypto.scryptSync(key, 'salt', 32);
    }

    /**
     * Encrypt sensitive data
     * Returns: iv:authTag:encryptedData (all hex encoded)
     */
    encrypt(plaintext: string): string {
        try {
            // Generate random IV
            const iv = crypto.randomBytes(IV_LENGTH);

            // Create cipher
            const cipher = crypto.createCipheriv(ALGORITHM, this.encryptionKey, iv);

            // Encrypt
            let encrypted = cipher.update(plaintext, 'utf8', 'hex');
            encrypted += cipher.final('hex');

            // Get auth tag
            const authTag = cipher.getAuthTag();

            // Combine: iv:authTag:encrypted
            return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
        } catch (error: any) {
            throw new Error(`Encryption failed: ${error.message}`);
        }
    }

    /**
     * Decrypt encrypted data
     */
    decrypt(encryptedData: string): string {
        try {
            // Split components
            const parts = encryptedData.split(':');
            if (parts.length !== 3) {
                throw new Error('Invalid encrypted data format');
            }

            const iv = Buffer.from(parts[0], 'hex');
            const authTag = Buffer.from(parts[1], 'hex');
            const encrypted = parts[2];

            // Create decipher
            const decipher = crypto.createDecipheriv(ALGORITHM, this.encryptionKey, iv);
            decipher.setAuthTag(authTag);

            // Decrypt
            let decrypted = decipher.update(encrypted, 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;
        } catch (error: any) {
            throw new Error(`Decryption failed: ${error.message}`);
        }
    }

    /**
     * Encrypt an object (converts to JSON first)
     */
    encryptObject(obj: any): string {
        const json = JSON.stringify(obj);
        return this.encrypt(json);
    }

    /**
     * Decrypt to object (parses JSON after decryption)
     */
    decryptObject<T = any>(encryptedData: string): T {
        const json = this.decrypt(encryptedData);
        return JSON.parse(json);
    }

    /**
     * Hash a value (one-way, for API keys comparison)
     */
    hash(value: string): string {
        return crypto
            .createHash('sha256')
            .update(value)
            .digest('hex');
    }

    /**
     * Generate a random API key
     */
    generateApiKey(prefix: string = 'tnt'): string {
        const randomBytes = crypto.randomBytes(32);
        const key = randomBytes.toString('base64url');
        return `${prefix}_${key}`;
    }

    /**
     * Generate a secure random token
     */
    generateToken(bytes: number = 32): string {
        return crypto.randomBytes(bytes).toString('base64url');
    }
}

// Export singleton instance
export const encryptionService = new EncryptionService();
