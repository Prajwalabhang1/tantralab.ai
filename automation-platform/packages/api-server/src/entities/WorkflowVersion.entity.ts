/**
 * WorkflowVersion Entity - Stores workflow version history
 * 100% original implementation
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { Workflow } from './Workflow.entity';
import { User } from './User.entity';

@Entity('workflow_versions')
@Index(['workflowId', 'version'], { unique: true })
export class WorkflowVersion {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'workflow_id', type: 'uuid' })
    workflowId!: string;

    @ManyToOne(() => Workflow, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'workflow_id' })
    workflow!: Workflow;

    @Column({ type: 'integer' })
    version!: number;

    @Column({
        type: 'jsonb',
        comment: 'Complete snapshot of workflow at this version'
    })
    snapshot!: {
        name: string;
        description?: string;
        nodes: Record<string, any>[];
        connections: Record<string, any>[];
        settings?: Record<string, any>;
        tags?: string[];
    };

    @Column({ name: 'published_at', type: 'timestamp' })
    publishedAt!: Date;

    @Column({ name: 'created_by', type: 'uuid', nullable: true })
    createdById?: string;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'created_by' })
    createdBy?: User;

    @Column({ type: 'text', nullable: true })
    changeDescription?: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;
}
