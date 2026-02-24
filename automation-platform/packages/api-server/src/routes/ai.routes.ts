/**
 * AI Routes - AI-powered features endpoints
 */

import { Router } from 'express';
import * as aiController from '../controllers/ai.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router: Router = Router();

// All AI routes require authentication
router.use(authMiddleware);

// Workflow generation
router.post('/generate-workflow', aiController.generateWorkflow);

// Smart suggestions
router.post('/suggest-node', aiController.suggestNode);

// Error intelligence
router.post('/analyze-error', aiController.analyzeError);

// Data intelligence
router.post('/detect-schema', aiController.detectSchema);

// Health check
router.get('/health', aiController.aiHealth);

export default router;
