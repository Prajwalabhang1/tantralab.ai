/**
 * Execution Entity - Database model for workflow executions
 * 100% original implementation
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { Workflow } from './Workflow.entity';

@Entity('executions')
export class Execution {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'workflow_id', type: 'uuid' })
    workflowId!: string;

    @ManyToOne(() => Workflow)
    @JoinColumn({ name: 'workflow_id' })
    workflow!: Workflow;

    @Column({ type: 'varchar', length: 50 })
    mode!: 'manual' | 'trigger' | 'webhook' | 'schedule';

    @Column({ type: 'varchar', length: 50 })
    status!: 'running' | 'success' | 'error' | 'waiting';

    @Column({ name: 'started_at', type: 'timestamp' })
    startedAt!: Date;

    @Column({ name: 'stopped_at', type: 'timestamp', nullable: true })
    stoppedAt?: Date;

    @Column({ name: 'execution_data', type: 'jsonb', nullable: true })
    executionData?: Record<string, any>;

    @Column({ type: 'text', nullable: true })
    error?: string;

    @Column({ name: 'retry_count', type: 'int', default: 0 })
    retryCount!: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;
}
