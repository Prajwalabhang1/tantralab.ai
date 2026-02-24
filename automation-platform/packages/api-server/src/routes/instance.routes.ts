/**
 * Instance Endpoint - Returns instance information and cluster status
 */

import { Router, Request, Response } from 'express';
import type { InstanceSettingsService } from '../services/InstanceSettingsService';

export function createInstanceRoutes(instanceSettings: InstanceSettingsService): Router {
    const router = Router();

    /**
     * GET /api/instance - Get this instance's info
     */
    router.get('/', (req: Request, res: Response) => {
        const settings = instanceSettings.getSettings();
        res.json({
            instanceId: settings.instanceId,
            role: settings.role,
            isLeader: settings.isLeader,
            startTime: settings.startTime,
            lastHeartbeat: settings.lastHeartbeat,
        });
    });

    /**
     * GET /api/instance/cluster - Get all active instances
     */
    router.get('/cluster', async (req: Request, res: Response) => {
        try {
            const instances = await instanceSettings.getActiveInstances();
            const leaderId = await instanceSettings.getLeaderId();

            res.json({
                totalInstances: instances.length,
                leaderId,
                instances: instances.map(inst => ({
                    instanceId: inst.instanceId,
                    role: inst.role,
                    isLeader: inst.isLeader,
                    startTime: inst.startTime,
                    lastHeartbeat: inst.lastHeartbeat,
                })),
            });
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch cluster status' });
        }
    });

    return router;
}
