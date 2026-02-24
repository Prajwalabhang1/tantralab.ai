/**
 * Code Runner Node - Execute JavaScript code in secure sandbox
 * Uses VM2 for production-grade security
 * SECURITY: Prevents code injection, file system access, and network requests
 */

import { VM } from 'vm2';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class CodeRunnerNode extends BaseNode {
    name = 'Code';
    type = 'code';
    description = 'Execute custom JavaScript code in secure VM2 sandbox';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            // Get code parameter
            const code = this.getParameter<string>(context, 'code');

            if (!code) {
                return this.error('Code parameter is required');
            }

            // Get configuration
            const timeout = this.getParameter<number>(context, 'timeout', 10000); // Default 10s
            const allowNetworkAccess = this.getParameter<boolean>(context, 'allowNetworkAccess', false);

            // Get input data
            const inputData = this.getInputData(context);
            const items = inputData.map((item: any) => item.json || item);

            // Prepare sandbox with safe utilities
            const sandbox: any = {
                items,
                // Safe console for debugging
                console: {
                    log: (...args: any[]) => console.log('[Code Node]', ...args),
                    warn: (...args: any[]) => console.warn('[Code Node]', ...args),
                    error: (...args: any[]) => console.error('[Code Node]', ...args),
                },
                // Utility libraries (safe, no I/O)
                JSON,
                Math,
                Date,
                Array,
                Object,
                String,
                Number,
                Boolean,
            };

            // Conditionally add network access
            if (allowNetworkAccess) {
                // Import axios within sandbox if allowed
                sandbox.axios = require('axios');
            }

            // Create secure VM with strict settings
            const vm = new VM({
                timeout,
                sandbox,
                eval: false, // Disable eval()
                wasm: false, // Disable WebAssembly
                fixAsync: true, // Fix async/await
                require: {
                    external: false, // Disable external modules by default
                    builtin: [], // No built-in modules (fs, child_process, etc.)
                    root: './',
                    mock: {},
                },
            });

            // Execute code with error recovery
            const result = vm.run(`
                (function() {
                    try {
                        ${code}
                    } catch (error) {
                        throw new Error('User code error: ' + error.message);
                    }
                })();
            `);

            // Return result
            if (Array.isArray(result)) {
                return this.success(this.multiItemOutput(result));
            } else if (result === null || result === undefined) {
                // Handle null/undefined results
                return this.success(this.singleItemOutput({ executed: true, result: null }));
            } else {
                return this.success(this.singleItemOutput(result));
            }

        } catch (error: any) {
            // Enhanced error reporting
            if (error.message?.includes('Script execution timed out')) {
                return this.error(`Code execution timeout: exceeded ${this.getParameter(context, 'timeout', 10000)}ms`);
            }

            return this.error(`Code execution failed: ${error.message}`);
        }
    }
}

