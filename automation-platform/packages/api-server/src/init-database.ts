/**
 * Database Initialization Script
 * Creates tables and seeds initial data
 */

// CRITICAL: Load .env before anything else
import * as dotenv from 'dotenv';
dotenv.config();

import { AppDataSource } from './config/database';
import { User, Workflow, Execution } from './entities';
import * as bcrypt from 'bcryptjs';

async function initializeDatabase() {
    try {
        console.log('🔄 Initializing database connection...');
        await AppDataSource.initialize();
        console.log('✅ Database connected successfully\n');

        // Drop all tables and recreate (development only!)
        if (process.env.NODE_ENV === 'development') {
            console.log('⚠️  Dropping existing tables (development mode)...');
            await AppDataSource.synchronize(true);
            console.log('✅ Tables recreated\n');
        }

        await seedDatabase();

        console.log('\n🎉 Database initialization complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    }
}

async function seedDatabase() {
    console.log('🌱 Seeding database with sample data...\n');

    // 1. Create default admin user
    const userRepo = AppDataSource.getRepository(User);
    const hashedPassword = await bcrypt.hash('admin123', 10);

    let adminUser = await userRepo.findOne({ where: { email: 'admin@tantrayan.ai' } });

    if (!adminUser) {
        adminUser = userRepo.create({
            email: 'admin@tantrayan.ai',
            password: hashedPassword,
            name: 'Admin User',
            role: 'admin',
            twoFactorEnabled: false,
        });
        await userRepo.save(adminUser);
        console.log('✅ Created admin user (admin@tantrayan.ai / admin123)');
    } else {
        console.log('ℹ️  Admin user already exists');
    }

    // 2. Create sample workflows
    const workflowRepo = AppDataSource.getRepository(Workflow);

    const sampleWorkflow1 = workflowRepo.create({
        name: 'Sample HTTP Request Workflow',
        description: 'A simple workflow that makes an HTTP request',
        nodes: [
            {
                id: 'node-1',
                type: 'httpRequest',
                position: { x: 100, y: 100 },
                data: {
                    label: 'HTTP Request',
                    parameters: {
                        url: 'https://jsonplaceholder.typicode.com/posts/1',
                        method: 'GET',
                    },
                },
            },
        ],
        connections: [],
        settings: {},
        tags: ['example', 'http'],
        active: false,
        createdBy: adminUser,
    });

    const sampleWorkflow2 = workflowRepo.create({
        name: 'Data Transformation Example',
        description: 'Demonstrates data transformation with Set node',
        nodes: [
            {
                id: 'node-1',
                type: 'httpRequest',
                position: { x: 100, y: 100 },
                data: {
                    label: 'Get Data',
                    parameters: {
                        url: 'https://api.example.com/data',
                        method: 'GET',
                    },
                },
            },
            {
                id: 'node-2',
                type: 'set',
                position: { x: 300, y: 100 },
                data: {
                    label: 'Transform Data',
                    parameters: {
                        values: [
                            { name: 'transformedField', value: '={{ $json.originalField }}' },
                        ],
                    },
                },
            },
        ],
        connections: [
            {
                source: 'node-1',
                sourceHandle: 'output',
                target: 'node-2',
                targetHandle: 'input',
            },
        ],
        settings: {},
        tags: ['example', 'transformation'],
        active: false,
        createdBy: adminUser,
    });

    const existingWorkflows = await workflowRepo.count();
    if (existingWorkflows === 0) {
        await workflowRepo.save([sampleWorkflow1, sampleWorkflow2]);
        console.log('✅ Created 2 sample workflows');
    } else {
        console.log(`ℹ️  Workflows already exist (${existingWorkflows} found)`);
    }

    // 3. Create sample executions
    const executionRepo = AppDataSource.getRepository(Execution);
    const workflows = await workflowRepo.find();

    if (workflows.length > 0 && (await executionRepo.count()) === 0) {
        const sampleExecution1 = executionRepo.create({
            workflow: workflows[0],
            mode: 'manual',
            status: 'success',
            startedAt: new Date(Date.now() - 3600000), // 1 hour ago
            stoppedAt: new Date(Date.now() - 3500000),
            executionData: {
                'node-1': {
                    json: {
                        userId: 1,
                        id: 1,
                        title: 'Sample post',
                        body: 'This is a sample response',
                    },
                },
            },
            retryCount: 0,
        });

        const sampleExecution2 = executionRepo.create({
            workflow: workflows[0],
            mode: 'manual',
            status: 'error',
            startedAt: new Date(Date.now() - 7200000), // 2 hours ago
            stoppedAt: new Date(Date.now() - 7100000),
            error: 'Network timeout after 30 seconds',
            retryCount: 3,
        });

        await executionRepo.save([sampleExecution1, sampleExecution2]);
        console.log('✅ Created 2 sample executions');
    } else {
        console.log('ℹ️  Executions already exist or no workflows to execute');
    }

    console.log('\n📊 Database statistics:');
    console.log(`   Users: ${await userRepo.count()}`);
    console.log(`   Workflows: ${await workflowRepo.count()}`);
    console.log(`   Executions: ${await executionRepo.count()}`);
}

// Run if executed directly
if (require.main === module) {
    initializeDatabase();
}

export { initializeDatabase, seedDatabase };
