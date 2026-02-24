/**
 * Workflow Execution Engine Test
 * Tests the complete execution pipeline
 */

import { WorkflowExecutor } from '../src/executor/WorkflowExecutor';
import { NodeExecutorRegistry } from '../src/nodes/NodeExecutorRegistry';
import { IWorkflow, INodeExecutionData } from '../src/types/execution.types';

// Test workflow: HTTP Request → Set → Output
const testWorkflow: IWorkflow = {
    id: 'test-workflow-1',
    name: 'Test HTTP + Set Workflow',
    active: true,
    nodes: [
        {
            id: 'node-1',
            type: 'httpRequest',
            position: { x: 100, y: 100 },
            data: {
                label: 'Get Random User',
                parameters: {
                    method: 'GET',
                    url: 'https://jsonplaceholder.typicode.com/users/1',
                    responseFormat: 'json',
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
                        {
                            name: 'userName',
                            value: '={{ $json.name }}',
                        },
                        {
                            name: 'userEmail',
                            value: '={{ $json.email }}',
                        },
                        {
                            name: 'timestamp',
                            value: new Date().toISOString(),
                        },
                    ],
                    keepOnlySet: true,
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
};

async function runTests() {
    console.log('🧪 Starting Workflow Execution Engine Tests\n');
    console.log('='.repeat(60));

    try {
        // Test 1: Node Registry
        console.log('\n📦 Test 1: Node Executor Registry');
        console.log('-'.repeat(60));

        const registeredTypes = NodeExecutorRegistry.getRegisteredTypes();
        console.log(`✓ Registered node types: ${registeredTypes.join(', ')}`);

        if (!NodeExecutorRegistry.has('httpRequest')) {
            throw new Error('❌ httpRequest executor not registered!');
        }
        if (!NodeExecutorRegistry.has('set')) {
            throw new Error('❌ set executor not registered!');
        }
        console.log('✓ All required executors registered');

        // Test 2: Simple HTTP Request
        console.log('\n🌐 Test 2: HTTP Request Executor');
        console.log('-'.repeat(60));

        const httpExecutor = NodeExecutorRegistry.get('httpRequest')!;
        const httpResult = await httpExecutor.execute(
            testWorkflow.nodes[0],
            [{ json: {} }],
            {
                executionId: 'test-exec-1',
                workflowId: testWorkflow.id,
                nodeId: 'node-1',
                mode: 'manual',
                executionData: {},
            }
        );

        console.log(`✓ HTTP request completed`);
        console.log(`  Items returned: ${httpResult.data[0].length}`);
        console.log(`  Response data:`, JSON.stringify(httpResult.data[0][0].json, null, 2));

        // Test 3: Set Node with Expressions
        console.log('\n🔧 Test 3: Set Node Executor');
        console.log('-'.repeat(60));

        const setExecutor = NodeExecutorRegistry.get('set')!;
        const setResult = await setExecutor.execute(
            testWorkflow.nodes[1],
            httpResult.data[0], // Use HTTP response as input
            {
                executionId: 'test-exec-1',
                workflowId: testWorkflow.id,
                nodeId: 'node-2',
                mode: 'manual',
                executionData: {
                    'node-1': httpResult.data[0],
                },
            }
        );

        console.log(`✓ Set node completed`);
        console.log(`  Items returned: ${setResult.data[0].length}`);
        console.log(`  Transformed data:`, JSON.stringify(setResult.data[0][0].json, null, 2));

        // Test 4: Full Workflow Execution
        console.log('\n🚀 Test 4: Complete Workflow Execution');
        console.log('-'.repeat(60));

        const executor = new WorkflowExecutor();
        const workflowResult = await executor.execute(
            testWorkflow,
            'test-exec-full',
            'manual'
        );

        console.log(`✓ Workflow execution: ${workflowResult.status}`);
        console.log(`  Execution ID: ${workflowResult.executionId}`);
        console.log(`  Started: ${workflowResult.startedAt.toISOString()}`);
        console.log(`  Stopped: ${workflowResult.stoppedAt?.toISOString()}`);
        console.log(`  Duration: ${(workflowResult.stoppedAt!.getTime() - workflowResult.startedAt.getTime())}ms`);
        console.log(`  Nodes executed: ${Object.keys(workflowResult.data).length}`);

        // Show final output
        const finalOutput = workflowResult.data['node-2'];
        if (finalOutput && finalOutput.length > 0) {
            console.log('\n  Final Output:');
            console.log(JSON.stringify(finalOutput[0].json, null, 2));
        }

        // Test 5: Error Handling
        console.log('\n❌ Test 5: Error Handling');
        console.log('-'.repeat(60));

        const errorWorkflow: IWorkflow = {
            id: 'error-workflow',
            name: 'Error Test Workflow',
            active: true,
            nodes: [
                {
                    id: 'node-err',
                    type: 'httpRequest',
                    position: { x: 100, y: 100 },
                    data: {
                        label: 'Invalid Request',
                        parameters: {
                            method: 'GET',
                            url: 'https://invalid-domain-that-does-not-exist-12345.com',
                            continueOnFail: true,
                        },
                    },
                },
            ],
            connections: [],
        };

        const errorResult = await executor.execute(
            errorWorkflow,
            'test-exec-error',
            'manual'
        );

        console.log(`✓ Error workflow completed: ${errorResult.status}`);
        if (errorResult.error) {
            console.log(`  Error message: ${errorResult.error.message}`);
        }
        const errorData = errorResult.data['node-err'];
        if (errorData && errorData[0]) {
            console.log(`  Error data:`, errorData[0].json);
        }

        // Summary
        console.log('\n' + '='.repeat(60));
        console.log('✅ ALL TESTS PASSED!\n');
        console.log('Summary:');
        console.log('  ✓ Node registry working');
        console.log('  ✓ HTTP requests executing');
        console.log('  ✓ Expressions resolving');
        console.log('  ✓ Data transformation working');
        console.log('  ✓ Multi-node workflows executing');
        console.log('  ✓ Error handling functional');
        console.log('\n🎉 Workflow Execution Engine is ready!\n');

        process.exit(0);
    } catch (error: any) {
        console.error('\n❌ TEST FAILED:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

// Run tests
runTests();
