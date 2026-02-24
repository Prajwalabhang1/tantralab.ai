/**
 * Credential Repository - Database operations for credentials
 */

import { AppDataSource } from '../config/database';
import { Credential } from '../entities/Credential.entity';
import { Repository } from 'typeorm';

export class CredentialRepository {
    private repo: Repository<Credential>;

    constructor() {
        this.repo = AppDataSource.getRepository(Credential);
    }

    /**
     * Get all credentials for a user
     */
    async findAll(userId?: string): Promise<Credential[]> {
        const query = this.repo.createQueryBuilder('credential')
            .leftJoinAndSelect('credential.createdBy', 'user')
            .orderBy('credential.name', 'ASC');

        if (userId) {
            query.where('credential.createdById = :userId', { userId });
        }

        return query.getMany();
    }

    /**
     * Get a single credential by ID
     */
    async findById(id: string, userId?: string): Promise<Credential | null> {
        const query = this.repo.createQueryBuilder('credential')
            .where('credential.id = :id', { id });

        if (userId) {
            query.andWhere('credential.createdById = :userId', { userId });
        }

        return query.getOne();
    }

    /**
     * Find credential by name
     */
    async findByName(name: string, userId?: string): Promise<Credential | null> {
        const query = this.repo.createQueryBuilder('credential')
            .where('credential.name = :name', { name });

        if (userId) {
            query.andWhere('credential.createdById = :userId', { userId });
        }

        return query.getOne();
    }

    /**
     * Create a new credential
     */
    async create(data: {
        name: string;
        type: 'oauth2' | 'apiKey' | 'basic' | 'headerAuth' | 'custom';
        encryptedData: string;
        createdById?: string;
    }): Promise<Credential> {
        const credential = this.repo.create(data);
        return this.repo.save(credential);
    }

    /**
     * Update a credential
     */
    async update(id: string, data: {
        name?: string;
        encryptedData?: string;
    }): Promise<Credential | null> {
        await this.repo.update(id, data);
        return this.findById(id);
    }

    /**
     * Delete a credential
     */
    async delete(id: string, userId?: string): Promise<boolean> {
        if (userId) {
            const result = await this.repo
                .createQueryBuilder()
                .delete()
                .where('id = :id', { id })
                .andWhere('createdById = :userId', { userId })
                .execute();

            return (result.affected ?? 0) > 0;
        }

        const result = await this.repo.delete(id);
        return (result.affected ?? 0) > 0;
    }

    /**
     * Get credentials by type
     */
    async findByType(type: string, userId?: string): Promise<Credential[]> {
        const query = this.repo.createQueryBuilder('credential')
            .where('credential.type = :type', { type });

        if (userId) {
            query.andWhere('credential.createdById = :userId', { userId });
        }

        return query.getMany();
    }
}
