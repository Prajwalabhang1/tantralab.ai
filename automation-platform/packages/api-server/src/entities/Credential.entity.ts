/**
 * Credential Entity - Database model for encrypted credentials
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

@Entity('credentials')
export class Credential {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 255 })
    name!: string;

    @Column({ type: 'varchar', length: 100 })
    type!: 'oauth2' | 'apiKey' | 'basic' | 'headerAuth' | 'custom';

    @Column({ name: 'encrypted_data', type: 'text' })
    encryptedData!: string;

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
