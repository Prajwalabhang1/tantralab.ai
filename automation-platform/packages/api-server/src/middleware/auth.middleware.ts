/**
 * Auth Middleware - JWT verification for protected routes
 */

import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User.entity';

const authService = new AuthService();

export interface AuthRequest extends Request {
    user?: User;
    userId?: string;
}

/**
 * Verify JWT token and attach user to request
 */
export async function authMiddleware(
    req: AuthRequest,
    res: Response,
    next: NextFunction,
): Promise<void> {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ message: 'No token provided' });
            return;
        }

        const token = authHeader.substring(7); // Remove 'Bearer '

        // Verify token
        const payload = authService.verifyToken(token);

        // Get user from database
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({
            where: { id: payload.userId },
        });

        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // Attach user to request
        req.user = user;
        req.userId = user.id;

        next();
    } catch (error) {
        res.status(401).json({ message: 'Invalid or expired token' });
    }
}

/**
 * Optional auth - doesn't fail if no token, but attaches user if present
 */
export async function optionalAuth(
    req: AuthRequest,
    res: Response,
    next: NextFunction,
): Promise<void> {
    try {
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            const payload = authService.verifyToken(token);

            const userRepository = AppDataSource.getRepository(User);
            const user = await userRepository.findOne({
                where: { id: payload.userId },
            });

            if (user) {
                req.user = user;
                req.userId = user.id;
            }
        }
    } catch (error) {
        // Silently continue without user
    }

    next();
}
