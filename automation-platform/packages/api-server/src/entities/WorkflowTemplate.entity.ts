/**
 * Workflow Template Entity
 * Stores reusable workflow templates with categories and ratings
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn
} from 'typeorm';

@Entity('workflow_templates')
export class WorkflowTemplate {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 255 })
    name!: string;

    @Column({ type: 'text' })
    description!: string;

    @Column({ type: 'jsonb' })
    workflow!: {
        nodes: any[];
        connections: any[];
        settings?: any;
    };

    @Column({ type: 'simple-array' })
    categories!: string[];

    @Column({ type: 'simple-array' })
    tags!: string[];

    @Column({ default: 0 })
    downloads!: number;

    @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
    rating!: number;

    @Column({ default: 0 })
    ratingCount!: number;

    @Column({ type: 'varchar', length: 255 })
    author!: string;

    @Column({ default: false })
    featured!: boolean;

    @Column({ default: true })
    published!: boolean;

    @Column({ type: 'text', nullable: true })
    imageUrl?: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: {
        difficulty?: 'beginner' | 'intermediate' | 'advanced';
        estimatedTime?: number;
        requiredNodes?: string[];
        useCase?: string;
    };

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt!: Date;
}
