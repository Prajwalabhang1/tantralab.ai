/**
 * Audit Log Entity - Comprehensive audit trail for compliance
 * Tracks all user actions for GDPR, SOC2, HIPAA compliance
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    Index,
} from 'typeorm';

@Entity('audit_logs')
@Index(['userId', 'timestamp'])
@Index(['action', 'timestamp'])
@Index(['resource', 'resourceId'])
export class AuditLog {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ nullable: true })
    userId!: string;

    @Column()
    action!: string; // 'workflow.created', 'user.login', 'execution.started', etc.

    @Column()
    resource!: string; // 'workflow', 'user', 'execution', 'settings'

    @Column({ nullable: true })
    resourceId!: string; // ID of the resource affected

    @Column('jsonb', { nullable: true })
    metadata!: Record<string, any>; // Additional context

    @Column({ nullable: true })
    ipAddress!: string;

    @Column({ nullable: true })
    userAgent!: string;

    @Column({ default: 'success' })
    status!: string; // 'success', 'failure'

    @CreateDateColumn()
    timestamp!: Date;
}
