/**
 * Role Service - Role and permission management
 */

import { Repository } from 'typeorm';
import { Role } from '../entities/Role.entity';
import { AppDataSource } from '../config/database';
import { DEFAULT_ROLES } from '../constants/permissions';

export class RoleService {
    private repository: Repository<Role>;

    constructor() {
        this.repository = AppDataSource.getRepository(Role);
    }

    /**
     * Initialize default roles
     */
    async initializeDefaultRoles(): Promise<void> {
        for (const roleConfig of Object.values(DEFAULT_ROLES)) {
            const existing = await this.repository.findOne({
                where: { name: roleConfig.name },
            });

            if (!existing) {
                const role = this.repository.create(roleConfig);
                await this.repository.save(role);
                console.log(`✅ Created default role: ${roleConfig.name}`);
            }
        }
    }

    /**
     * Get all roles
     */
    async getAll(): Promise<Role[]> {
        return await this.repository.find();
    }

    /**
     * Get role by name
     */
    async getByName(name: string): Promise<Role | null> {
        return await this.repository.findOne({ where: { name } });
    }

    /**
     * Get role by ID
     */
    async getById(id: string): Promise<Role | null> {
        return await this.repository.findOne({ where: { id } });
    }

    /**
     * Create custom role
     */
    async create(data: {
        name: string;
        description?: string;
        permissions: string[];
    }): Promise<Role> {
        const role = this.repository.create(data);
        return await this.repository.save(role);
    }

    /**
     * Update role
     */
    async update(id: string, data: Partial<Role>): Promise<Role> {
        await this.repository.update(id, data);

        const updated = await this.repository.findOne({ where: { id } });
        if (!updated) {
            throw new Error('Role not found');
        }

        return updated;
    }

    /**
     * Delete role
     */
    async delete(id: string): Promise<void> {
        const role = await this.repository.findOne({ where: { id } });

        if (!role) {
            throw new Error('Role not found');
        }

        // Prevent deletion of default roles
        const defaultRoleNames = Object.values(DEFAULT_ROLES).map(r => r.name);
        if (defaultRoleNames.includes(role.name)) {
            throw new Error('Cannot delete default roles');
        }

        await this.repository.delete(id);
    }

    /**
     * Add permission to role
     */
    async addPermission(roleId: string, permission: string): Promise<Role> {
        const role = await this.repository.findOne({ where: { id: roleId } });

        if (!role) {
            throw new Error('Role not found');
        }

        if (!role.permissions.includes(permission)) {
            role.permissions.push(permission);
            await this.repository.save(role);
        }

        return role;
    }

    /**
     * Remove permission from role
     */
    async removePermission(roleId: string, permission: string): Promise<Role> {
        const role = await this.repository.findOne({ where: { id: roleId } });

        if (!role) {
            throw new Error('Role not found');
        }

        role.permissions = role.permissions.filter(p => p !== permission);
        await this.repository.save(role);

        return role;
    }
}
