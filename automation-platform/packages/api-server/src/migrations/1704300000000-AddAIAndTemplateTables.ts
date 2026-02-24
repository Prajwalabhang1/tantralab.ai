/**
 * Database Migration - Add AI and Template Tables
 */

import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class AddAIAndTemplateTables1704300000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create WorkflowTemplate table
        await queryRunner.createTable(
            new Table({
                name: 'workflow_template',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'name',
                        type: 'varchar',
                        length: '255',
                    },
                    {
                        name: 'description',
                        type: 'text',
                    },
                    {
                        name: 'category',
                        type: 'varchar',
                        length: '100',
                    },
                    {
                        name: 'tags',
                        type: 'text',
                        isArray: true,
                    },
                    {
                        name: 'workflow',
                        type: 'jsonb',
                    },
                    {
                        name: 'imageUrl',
                        type: 'varchar',
                        length: '500',
                        isNullable: true,
                    },
                    {
                        name: 'rating',
                        type: 'decimal',
                        precision: 3,
                        scale: 2,
                        default: 0,
                    },
                    {
                        name: 'ratingCount',
                        type: 'integer',
                        default: 0,
                    },
                    {
                        name: 'totalRating',
                        type: 'integer',
                        default: 0,
                    },
                    {
                        name: 'usageCount',
                        type: 'integer',
                        default: 0,
                    },
                    {
                        name: 'featured',
                        type: 'boolean',
                        default: false,
                    },
                    {
                        name: 'createdBy',
                        type: 'uuid',
                    },
                    {
                        name: 'createdAt',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                    {
                        name: 'updatedAt',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                ],
            }),
            true
        );

        // Create indexes for WorkflowTemplate
        await queryRunner.createIndex(
            'workflow_template',
            new TableIndex({
                name: 'IDX_TEMPLATE_CATEGORY',
                columnNames: ['category'],
            })
        );

        await queryRunner.createIndex(
            'workflow_template',
            new TableIndex({
                name: 'IDX_TEMPLATE_FEATURED',
                columnNames: ['featured'],
            })
        );

        // Create AIUsage table
        await queryRunner.createTable(
            new Table({
                name: 'ai_usage',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'userId',
                        type: 'uuid',
                    },
                    {
                        name: 'month',
                        type: 'varchar',
                        length: '7',
                    },
                    {
                        name: 'tokensUsed',
                        type: 'integer',
                        default: 0,
                    },
                    {
                        name: 'generationsCount',
                        type: 'integer',
                        default: 0,
                    },
                    {
                        name: 'debuggingCount',
                        type: 'integer',
                        default: 0,
                    },
                    {
                        name: 'suggestionsCount',
                        type: 'integer',
                        default: 0,
                    },
                    {
                        name: 'cost',
                        type: 'decimal',
                        precision: 10,
                        scale: 4,
                        default: 0,
                    },
                    {
                        name: 'createdAt',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                    {
                        name: 'updatedAt',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                ],
            }),
            true
        );

        // Create unique index for user/month combination
        await queryRunner.createIndex(
            'ai_usage',
            new TableIndex({
                name: 'IDX_AI_USAGE_USER_MONTH',
                columnNames: ['userId', 'month'],
                isUnique: true,
            })
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('ai_usage');
        await queryRunner.dropTable('workflow_template');
    }
}
