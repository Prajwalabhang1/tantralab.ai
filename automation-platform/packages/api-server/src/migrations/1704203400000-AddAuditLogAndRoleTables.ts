import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAuditLogAndRoleTables1704203400000 implements MigrationInterface {
    name = 'AddAuditLogAndRoleTables1704203400000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create audit_logs table
        await queryRunner.query(`
            CREATE TABLE "audit_logs" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "userId" character varying,
                "action" character varying NOT NULL,
                "resource" character varying NOT NULL,
                "resourceId" character varying,
                "metadata" jsonb,
                "ipAddress" character varying,
                "userAgent" character varying,
                "status" character varying NOT NULL DEFAULT 'success',
                "timestamp" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id")
            )
        `);

        // Create indexes for audit_logs
        await queryRunner.query(`
            CREATE INDEX "IDX_audit_logs_userId_timestamp" ON "audit_logs" ("userId", "timestamp")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_audit_logs_action_timestamp" ON "audit_logs" ("action", "timestamp")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_audit_logs_resource_resourceId" ON "audit_logs" ("resource", "resourceId")
        `);

        // Create roles table
        await queryRunner.query(`
            CREATE TABLE "roles" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" character varying NOT NULL,
                "description" character varying,
                "permissions" text NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_role_name" UNIQUE ("name"),
                CONSTRAINT "PK_roles" PRIMARY KEY ("id")
            )
        `);

        // Create user_roles junction table
        await queryRunner.query(`
            CREATE TABLE "user_roles" (
                "user_id" uuid NOT NULL,
                "role_id" uuid NOT NULL,
                CONSTRAINT "PK_user_roles" PRIMARY KEY ("user_id", "role_id")
            )
        `);

        // Add foreign keys for user_roles
        await queryRunner.query(`
            ALTER TABLE "user_roles" 
            ADD CONSTRAINT "FK_user_roles_user" 
            FOREIGN KEY ("user_id") REFERENCES "users"("id") 
            ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "user_roles" 
            ADD CONSTRAINT "FK_user_roles_role" 
            FOREIGN KEY ("role_id") REFERENCES "roles"("id") 
            ON DELETE CASCADE ON UPDATE NO ACTION
        `);

        // Create indexes for user_roles
        await queryRunner.query(`
            CREATE INDEX "IDX_user_roles_user_id" ON "user_roles" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_user_roles_role_id" ON "user_roles" ("role_id")
        `);

        // Insert default roles
        await queryRunner.query(`
            INSERT INTO "roles" ("id", "name", "description", "permissions") VALUES
            (uuid_generate_v4(), 'owner', 'Full system access', 'workflow:read,workflow:create,workflow:update,workflow:delete,workflow:execute,user:read,user:create,user:update,user:delete,execution:read,execution:delete,settings:read,settings:update,audit:read,audit:export'),
            (uuid_generate_v4(), 'admin', 'Administrative access', 'workflow:read,workflow:create,workflow:update,workflow:delete,workflow:execute,user:read,user:create,user:update,execution:read,execution:delete,settings:read,audit:read'),
            (uuid_generate_v4(), 'member', 'Standard user access', 'workflow:read,workflow:create,workflow:update,workflow:execute,user:read,execution:read'),
            (uuid_generate_v4(), 'viewer', 'Read-only access', 'workflow:read,user:read,execution:read')
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign keys
        await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT "FK_user_roles_role"`);
        await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT "FK_user_roles_user"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE "user_roles"`);
        await queryRunner.query(`DROP TABLE "roles"`);
        await queryRunner.query(`DROP INDEX "IDX_audit_logs_resource_resourceId"`);
        await queryRunner.query(`DROP INDEX "IDX_audit_logs_action_timestamp"`);
        await queryRunner.query(`DROP INDEX "IDX_audit_logs_userId_timestamp"`);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
    }
}
