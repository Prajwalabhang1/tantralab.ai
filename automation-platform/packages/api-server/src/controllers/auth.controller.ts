/**
 * Auth Controller - Handle authentication endpoints
 */

import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User.entity';
import { AuthService } from '../services/AuthService';
import { AuthRequest } from '../middleware/auth.middleware';

const authService = new AuthService();

/**
 * POST /api/auth/signup - Register new user
 */
export async function signup(req: Request, res: Response): Promise<void> {
    try {
        const { email, password, name } = req.body;

        // Validation
        if (!email || !password || !name) {
            res.status(400).json({ message: 'Email, password, and name are required' });
            return;
        }

        if (password.length < 6) {
            res.status(400).json({ message: 'Password must be at least 6 characters' });
            return;
        }

        // Check if user exists
        const userRepository = AppDataSource.getRepository(User);
        const existingUser = await userRepository.findOne({ where: { email } });

        if (existingUser) {
            res.status(400).json({ message: 'User with this email already exists' });
            return;
        }

        // Hash password
        const hashedPassword = await authService.hashPassword(password);

        // Create user
        const user = userRepository.create({
            email,
            password: hashedPassword,
            name,
            role: 'user',
        });

        await userRepository.save(user);

        // Generate tokens
        const tokens = authService.generateTokens(user);

        res.status(201).json({
            message: 'User created successfully',
            user: user.toJSON(),
            ...tokens,
        });
    } catch (error: any) {
        console.error('Signup error:', error);
        res.status(500).json({ message: 'Failed to create user' });
    }
}

/**
 * POST /api/auth/login - Login user
 */
export async function login(req: Request, res: Response): Promise<void> {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            res.status(400).json({ message: 'Email and password are required' });
            return;
        }

        // Find user
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({ where: { email } });

        if (!user) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }

        // Verify password
        const isValidPassword = await authService.comparePassword(password, user.password);

        if (!isValidPassword) {
            res.status(401).json({ message: 'Invalid email or password' });
            return;
        }

        // Generate tokens
        const tokens = authService.generateTokens(user);

        res.json({
            message: 'Login successful',
            user: user.toJSON(),
            ...tokens,
        });
    } catch (error: any) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Failed to login' });
    }
}

/**
 * POST /api/auth/refresh - Refresh access token
 */
export async function refreshToken(req: Request, res: Response): Promise<void> {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            res.status(400).json({ message: 'Refresh token is required' });
            return;
        }

        // Generate new access token
        const newAccessToken = authService.refreshAccessToken(refreshToken);

        res.json({
            accessToken: newAccessToken,
        });
    } catch (error: any) {
        console.error('Refresh token error:', error);
        res.status(401).json({ message: 'Invalid or expired refresh token' });
    }
}

/**
 * GET /api/auth/me - Get current user
 */
export async function getCurrentUser(req: AuthRequest, res: Response): Promise<void> {
    try {
        if (!req.user) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        res.json({
            user: req.user.toJSON(),
        });
    } catch (error: any) {
        console.error('Get current user error:', error);
        res.status(500).json({ message: 'Failed to get user' });
    }
}

/**
 * POST /api/auth/logout - Logout user (client-side token removal)
 */
export async function logout(req: Request, res: Response): Promise<void> {
    // In a stateless JWT system, logout is handled client-side
    // The client should remove the tokens from storage
    res.json({ message: 'Logout successful' });
}
