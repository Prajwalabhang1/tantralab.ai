/**
 * Workflow Service - Business logic for workflow management
 * With PubSub integration for cross-instance coordination
 */

import { Repository } from 'typeorm';
import { Workflow, WorkflowVersion } from '../entities';
import { AppDataSource } from '../config/database';
import type { PubSubService } from './PubSubService';

export class WorkflowService {
    private repository: Repository<Workflow>;
    private versionRepository: Repository<WorkflowVersion>;
    private pubsub?: PubSubService;

    constructor(pubsub?: PubSubService) {
        this.repository = AppDataSource.getRepository(Workflow);
        this.versionRepository = AppDataSource.getRepository(WorkflowVersion);
        this.pubsub = pubsub;
    }

    /**
     * Creates a new workflow
     */
    async create(data: {
        name: string;
        nodes: object;
        connections: object;
        settings?: object;
    }): Promise<Workflow> {
        const workflow = this.repository.create({
            ...data,
            nodes: data.nodes as any[],
            connections: data.connections as any[],
        });
        return await this.repository.save(workflow);
    }

    /**
     * Gets all workflows
     */
    async getAll(): Promise<Workflow[]> {
        return await this.repository.find({
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Gets a workflow by ID
     */
    async getById(id: string): Promise<Workflow | null> {
        return await this.repository.findOne({ where: { id } });
    }

    /**
     * Updates a workflow
     */
    async update(
        id: string,
        data: Partial<{
            name: string;
            nodes: object;
            connections: object;
            settings: object;
            active: boolean;
        }>
    ): Promise<Workflow | null> {
        const workflow = await this.getById(id);
        if (!workflow) {
            return null;
        }

        Object.assign(workflow, data);
        const updated = await this.repository.save(workflow);

        // Publish activation/deactivation events
        if (this.pubsub && data.active !== undefined) {
            const event = data.active ? 'workflow:activated' : 'workflow:deactivated';
            await this.pubsub.publish(event, {
                workflowId: id,
                name: updated.name,
                active: updated.active,
            });
        }

        return updated;
    }

    /**
     * Deletes a workflow
     */
    async delete(id: string): Promise<boolean> {
        const result = await this.repository.delete(id);
        return (result.affected || 0) > 0;
    }

    /**
     * Activates/deactivates a workflow
     */
    async setActive(id: string, active: boolean): Promise<Workflow | null> {
        const workflow = await this.getById(id);
        if (!workflow) {
            return null;
        }

        workflow.active = active;
        return await this.repository.save(workflow);
    }

    /**
     * Gets active workflows
     */
    async getActive(): Promise<Workflow[]> {
        return await this.repository.find({
            where: { active: true },
        });
    }

    /**
     * Save draft changes
     */
    async saveDraft(
        id: string,
        data: Partial<{
            name: string;
            nodes: object;
            connections: object;
            settings: object;
        }>
    ): Promise<Workflow | null> {
        const workflow = await this.getById(id);
        if (!workflow) return null;

        // Update workflow with draft changes
        Object.assign(workflow, data);

        // Mark as having unpublished changes if published
        if (workflow.status === 'published') {
            workflow.hasUnpublishedChanges = true;
        }

        return await this.repository.save(workflow);
    }

    /**
     * Publish workflow (creates version snapshot)
     */
    async publish(id: string, changeDescription?: string): Promise<Workflow | null> {
        const workflow = await this.getById(id);
        if (!workflow) return null;

        // Get next version number
        const versions = await this.versionRepository.find({
            where: { workflowId: id },
            order: { version: 'DESC' },
            take: 1,
        });
        const nextVersion = versions.length > 0 ? versions[0].version + 1 : 1;

        // Create version snapshot
        const versionSnapshot = this.versionRepository.create({
            workflowId: id,
            version: nextVersion,
            snapshot: {
                name: workflow.name,
                description: workflow.description,
                nodes: workflow.nodes,
                connections: workflow.connections,
                settings: workflow.settings,
                tags: workflow.tags,
            },
            publishedAt: new Date(),
            changeDescription,
        });

        await this.versionRepository.save(versionSnapshot);

        // Update workflow
        workflow.status = 'published';
        workflow.publishedAt = new Date();
        workflow.publishedVersion = versionSnapshot.id;
        workflow.hasUnpublishedChanges = false;

        return await this.repository.save(workflow);
    }

    /**
     * Archive workflow
     */
    async archive(id: string): Promise<Workflow | null> {
        const workflow = await this.getById(id);
        if (!workflow) return null;

        workflow.status = 'archived';
        workflow.active = false;

        return await this.repository.save(workflow);
    }

    /**
     * Discard draft changes (revert to last published version)
     */
    async discardDraft(id: string): Promise<Workflow | null> {
        const workflow = await this.getById(id);
        if (!workflow || !workflow.publishedVersion) return null;

        // Get last published version
        const lastVersion = await this.versionRepository.findOne({
            where: { id: workflow.publishedVersion },
        });

        if (!lastVersion) return null;

        // Restore workflow from snapshot
        workflow.name = lastVersion.snapshot.name;
        workflow.description = lastVersion.snapshot.description;
        workflow.nodes = lastVersion.snapshot.nodes;
        workflow.connections = lastVersion.snapshot.connections;
        workflow.settings = lastVersion.snapshot.settings;
        workflow.tags = lastVersion.snapshot.tags;
        workflow.hasUnpublishedChanges = false;

        return await this.repository.save(workflow);
    }

    /**
     * Get workflow version history
     */
    async getVersions(workflowId: string): Promise<WorkflowVersion[]> {
        return await this.versionRepository.find({
            where: { workflowId },
            order: { version: 'DESC' },
        });
    }

    /**
     * Restore workflow to a specific version
     */
    async restoreVersion(workflowId: string, versionId: string): Promise<Workflow | null> {
        const workflow = await this.getById(workflowId);
        const version = await this.versionRepository.findOne({
            where: { id: versionId },
        });

        if (!workflow || !version) return null;

        // Restore from version snapshot
        workflow.name = version.snapshot.name;
        workflow.description = version.snapshot.description;
        workflow.nodes = version.snapshot.nodes;
        workflow.connections = version.snapshot.connections;
        workflow.settings = version.snapshot.settings;
        workflow.tags = version.snapshot.tags;
        workflow.hasUnpublishedChanges = true; // Mark as changed

        return await this.repository.save(workflow);
    }
}
