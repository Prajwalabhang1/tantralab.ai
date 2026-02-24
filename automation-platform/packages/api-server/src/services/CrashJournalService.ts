/**
 * Crash Journal Service - Ensures no executions are lost on crashes
 * Saves execution state before processing, recovers on startup
 */

import Redis from 'ioredis';

export interface CrashJournalEntry {
    executionId: string;
    workflowId: string;
    timestamp: number;
}

export class CrashJournalService {
    private redis: Redis;
    private journalKey = 'tantrayan:crash:journal';

    constructor() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
        });
    }

    /**
     * Save execution to crash journal before processing
     */
    async save(executionId: string, workflowId: string): Promise<void> {
        const entry: CrashJournalEntry = {
            executionId,
            workflowId,
            timestamp: Date.now(),
        };

        await this.redis.sadd(this.journalKey, JSON.stringify(entry));
        console.log(`📝 Crash journal: Saved execution ${executionId}`);
    }

    /**
     * Remove execution from crash journal after successful completion
     */
    async remove(executionId: string): Promise<void> {
        const entries = await this.redis.smembers(this.journalKey);

        for (const entryStr of entries) {
            const entry: CrashJournalEntry = JSON.parse(entryStr);
            if (entry.executionId === executionId) {
                await this.redis.srem(this.journalKey, entryStr);
                console.log(`✅ Crash journal: Removed execution ${executionId}`);
                break;
            }
        }
    }

    /**
     * Recover crashed executions on startup
     */
    async recover(): Promise<CrashJournalEntry[]> {
        const entries = await this.redis.smembers(this.journalKey);
        const crashed: CrashJournalEntry[] = [];

        for (const entryStr of entries) {
            try {
                const entry: CrashJournalEntry = JSON.parse(entryStr);
                crashed.push(entry);
            } catch (error) {
                console.error('Failed to parse crash journal entry:', error);
            }
        }

        if (crashed.length > 0) {
            console.warn(`⚠️ Found ${crashed.length} crashed executions`);
        }

        return crashed;
    }

    /**
     * Mark crashed executions as failed
     */
    async markCrashedAsFailed(executionService: any): Promise<void> {
        const crashed = await this.recover();

        for (const entry of crashed) {
            try {
                const execution = await executionService.getById(entry.executionId);

                if (execution && execution.status === 'running') {
                    execution.status = 'failed';
                    execution.error = 'Server crashed during execution';
                    execution.endTime = new Date();

                    await executionService.repository.save(execution);
                    console.log(`❌ Marked execution ${entry.executionId} as failed (crashed)`);
                }

                // Remove from journal
                await this.remove(entry.executionId);
            } catch (error) {
                console.error(`Failed to mark execution ${entry.executionId} as failed:`, error);
            }
        }

        // Clear journal after recovery
        await this.redis.del(this.journalKey);
    }

    /**
     * Get all entries in crash journal
     */
    async getAll(): Promise<CrashJournalEntry[]> {
        return await this.recover();
    }

    /**
     * Close Redis connection
     */
    async close(): Promise<void> {
        await this.redis.quit();
    }
}
