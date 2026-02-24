/**
 * Role Entity - User roles for RBAC
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToMany,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from './User.entity';

@Entity('roles')
export class Role {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ unique: true })
    name!: string; // 'owner', 'admin', 'member', 'viewer'

    @Column({ nullable: true })
    description?: string;

    @Column('simple-array')
    permissions!: string[]; // ['workflow:read', 'workflow:create', ...]

    @ManyToMany(() => User, user => user.roles)
    users?: User[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
