import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddWorkflowLifecycleFields1704400000000 implements MigrationInterface {
    name = 'AddWorkflowLifecycleFields1704400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add lifecycle fields to workflows table
        await queryRunner.addColumn('workflows', new TableColumn({
            name: 'status',
            type: 'varchar',
            length: '20',
            default: "'draft'",
            comment: 'Workflow status: draft, published, or archived'
        }));

        await queryRunner.addColumn('workflows', new TableColumn({
            name: 'published_at',
            type: 'timestamp',
            isNullable: true,
            comment: 'When the workflow was last published'
        }));

        await queryRunner.addColumn('workflows', new TableColumn({
            name: 'published_version',
            type: 'uuid',
            isNullable: true,
            comment: 'Reference to the latest published version'
        }));

        await queryRunner.addColumn('workflows', new TableColumn({
            name: 'has_unpublished_changes',
            type: 'boolean',
            default: false,
            comment: 'True if there are draft changes not yet published'
        }));

        await queryRunner.addColumn('workflows', new TableColumn({
            name: 'is_active',
            type: 'boolean',
            default: false,
            comment: 'True if workflow has active executions or triggers'
        }));

        // Create workflow_versions table
        await queryRunner.query(`
            CREATE TABLE "workflow_versions" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "workflow_id" uuid NOT NULL,
                "version" integer NOT NULL,
                "snapshot" jsonb NOT NULL,
                "published_at" timestamp NOT NULL,
                "created_by" uuid,
                "change_description" text,
                "created_at" timestamp NOT NULL DEFAULT now(),
                CONSTRAINT "FK_workflow_versions_workflow" FOREIGN KEY ("workflow_id") 
                    REFERENCES "workflows"("id") ON DELETE CASCADE,
                CONSTRAINT "UQ_workflow_versions_workflow_version" UNIQUE ("workflow_id", "version")
            )
        `);

        // Create index for faster lookups
        await queryRunner.query(`
            CREATE INDEX "IDX_workflow_versions_workflow_id" ON "workflow_versions" ("workflow_id")
        `);

        // Update existing workflows to published status
        await queryRunner.query(`
            UPDATE workflows SET status = 'published' WHERE active = true
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop workflow_versions table
        await queryRunner.query(`DROP TABLE "workflow_versions"`);

        // Remove lifecycle fields
        await queryRunner.dropColumn('workflows', 'is_active');
        await queryRunner.dropColumn('workflows', 'has_unpublished_changes');
        await queryRunner.dropColumn('workflows', 'published_version');
        await queryRunner.dropColumn('workflows', 'published_at');
        await queryRunner.dropColumn('workflows', 'status');
    }
}
