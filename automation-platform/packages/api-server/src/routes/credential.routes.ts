/**
 * Credential Routes - Express Router for credential endpoints
 */

import { Router } from 'express';
import { CredentialController } from '../controllers/credential.controller';

const router = Router();
const controller = new CredentialController();

// List all credentials
router.get('/', (req, res) => controller.getAll(req, res));

// Get credential by ID
router.get('/:id', (req, res) => controller.getById(req, res));

// Create new credential
router.post('/', (req, res) => controller.create(req, res));

// Update credential
router.put('/:id', (req, res) => controller.update(req, res));

// Delete credential
router.delete('/:id', (req, res) => controller.delete(req, res));

// OAuth2 code exchange
router.post('/:id/oauth2/exchange', (req, res) => controller.oAuth2Exchange(req, res));

// OAuth2 token refresh
router.post('/:id/oauth2/refresh', (req, res) => controller.oAuth2Refresh(req, res));

export default router;
