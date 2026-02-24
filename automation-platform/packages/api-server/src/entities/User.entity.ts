/**
 * User Entity - User authentication and management
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToMany,
    JoinTable,
} from 'typeorm';
import { Role } from './Role.entity';

export type UserRole = 'admin' | 'user';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ unique: true })
    email!: string;

    @Column()
    password!: string; // Hashed

    @Column()
    name!: string;

    @Column({ type: 'varchar', default: 'user' })
    role!: UserRole;

    // Two-Factor Authentication
    @Column({ default: false })
    twoFactorEnabled!: boolean;

    @Column({ type: 'varchar', nullable: true })
    twoFactorSecret?: string | null;

    @Column({ type: 'simple-array', default: '' })
    twoFactorBackupCodes!: string[];

    @ManyToMany(() => Role, role => role.users)
    @JoinTable({
        name: 'user_roles',
        joinColumn: { name: 'user_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
    })
    roles?: Role[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt!: Date;

    // Remove password and sensitive 2FA data from JSON responses
    toJSON() {
        const { password, twoFactorSecret, twoFactorBackupCodes, ...user } = this;
        return user;
    }
}
