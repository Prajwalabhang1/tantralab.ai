/**
 * Workflow Entity - Database model for workflows
 * 100% original implementation
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { User } from './User.entity';

@Entity('workflows')
export class Workflow {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 255 })
    name!: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'jsonb' })
    nodes!: Record<string, any>[];

    @Column({ type: 'jsonb' })
    connections!: Record<string, any>[];

    @Column({ type: 'jsonb', nullable: true })
    settings?: Record<string, any>;

    @Column({ type: 'simple-array', nullable: true })
    tags?: string[];

    @Column({ type: 'boolean', default: false })
    active!: boolean;

    // Workflow Lifecycle Fields
    @Column({
        type: 'varchar',
        length: 20,
        default: 'draft',
        comment: 'Workflow status: draft, published, or archived'
    })
    status!: 'draft' | 'published' | 'archived';

    @Column({
        name: 'published_at',
        type: 'timestamp',
        nullable: true,
        comment: 'When the workflow was last published'
    })
    publishedAt?: Date;

    @Column({
        name: 'published_version',
        type: 'uuid',
        nullable: true,
        comment: 'Reference to the latest published version'
    })
    publishedVersion?: string;

    @Column({
        name: 'has_unpublished_changes',
        type: 'boolean',
        default: false,
        comment: 'True if there are draft changes not yet published'
    })
    hasUnpublishedChanges!: boolean;

    @Column({
        name: 'is_active',
        type: 'boolean',
        default: false,
        comment: 'True if workflow has active executions or triggers'
    })
    isActive!: boolean;

    @Column({ name: 'created_by', type: 'uuid', nullable: true })
    createdById?: string;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'created_by' })
    createdBy?: User;

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt!: Date;
}
