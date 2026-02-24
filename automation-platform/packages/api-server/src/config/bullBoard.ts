/**
 * Bull Board Setup - Queue Monitoring UI
 */

import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { ExpressAdapter } from '@bull-board/express';
import type { Queue } from 'bull';

export function setupBullBoard(queues: Queue[]): ExpressAdapter {
    const serverAdapter = new ExpressAdapter();
    serverAdapter.setBasePath('/admin/queues');

    createBullBoard({
        queues: queues.map(queue => new BullAdapter(queue)),
        serverAdapter,
    });

    console.log('📊 Bull Board initialized at /admin/queues');

    return serverAdapter;
}
