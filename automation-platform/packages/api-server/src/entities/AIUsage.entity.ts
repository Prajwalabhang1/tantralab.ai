/**
 * AI Usage Entity - Track AI feature usage per user
 */

import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { User } from './User.entity';

@Entity('ai_usage')
@Index(['userId', 'month'], { unique: true })
export class AIUsage {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column('uuid')
    userId!: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'userId' })
    user!: User;

    @Column({ type: 'varchar', length: 7 })
    month!: string; // Format: YYYY-MM

    @Column({ type: 'integer', default: 0 })
    tokensUsed!: number;

    @Column({ type: 'integer', default: 0 })
    generationsCount!: number;

    @Column({ type: 'integer', default: 0 })
    debuggingCount!: number;

    @Column({ type: 'integer', default: 0 })
    suggestionsCount!: number;

    @Column({ type: 'decimal', precision: 10, scale: 4, default: 0 })
    cost!: number;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
