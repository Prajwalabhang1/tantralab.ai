/**
 * Authentication Service - JWT & Password Management
 * Production-grade implementation with bcrypt
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../entities/User.entity';

interface TokenPayload {
    userId: string;
    email: string;
    role: string;
}

interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export class AuthService {
    private jwtSecret: string;
    private jwtExpiresIn: string;
    private refreshTokenExpiresIn: string;

    constructor() {
        this.jwtSecret = process.env.JWT_SECRET || 'default-secret-change-in-production';
        this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
        this.refreshTokenExpiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN || '30d';
    }

    /**
     * Hash password using bcrypt
     */
    async hashPassword(password: string): Promise<string> {
        const saltRounds = 10;
        return bcrypt.hash(password, saltRounds);
    }

    /**
     * Compare password with hash
     */
    async comparePassword(password: string, hash: string): Promise<boolean> {
        return bcrypt.compare(password, hash);
    }

    /**
     * Generate JWT access token
     */
    generateAccessToken(user: User): string {
        const payload: TokenPayload = {
            userId: user.id,
            email: user.email,
            role: user.role,
        };

        return jwt.sign(payload, this.jwtSecret, {
            expiresIn: this.jwtExpiresIn,
        } as jwt.SignOptions);
    }

    /**
     * Generate refresh token
     */
    generateRefreshToken(user: User): string {
        const payload: TokenPayload = {
            userId: user.id,
            email: user.email,
            role: user.role,
        };

        return jwt.sign(payload, this.jwtSecret, {
            expiresIn: this.refreshTokenExpiresIn,
        } as jwt.SignOptions);
    }

    /**
     * Generate both tokens
     */
    generateTokens(user: User): AuthTokens {
        return {
            accessToken: this.generateAccessToken(user),
            refreshToken: this.generateRefreshToken(user),
        };
    }

    /**
     * Verify JWT token
     */
    verifyToken(token: string): TokenPayload {
        try {
            return jwt.verify(token, this.jwtSecret) as TokenPayload;
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    }

    /**
     * Verify refresh token and generate new access token
     */
    refreshAccessToken(refreshToken: string): string {
        const payload = this.verifyToken(refreshToken);

        // Create a partial user object for token generation
        const user = {
            id: payload.userId,
            email: payload.email,
            role: payload.role,
        } as User;

        return this.generateAccessToken(user);
    }
}
