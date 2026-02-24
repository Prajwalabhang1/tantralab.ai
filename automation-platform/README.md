# Automation Platform

A modern, original workflow automation platform built with TypeScript, inspired by n8n's architecture but with 100% original code.

## 🚀 Project Overview

This is a **completely original implementation** of a workflow automation platform built after studying n8n's architecture. While the concepts and patterns are inspired by n8n, **every line of code is original** and implements solutions differently.

### Key Differences from n8n

- ✅ **Simpler Node Versioning** - Single version with migration scripts instead of multiple versions
- ✅ **Original Graph Algorithm** - Custom implementation of Kahn's algorithm for topological sort
- ✅ **Modern TypeScript** - Pure TypeScript with strict mode, no JavaScript files
- ✅ **Simplified Expression System** - Custom expression parser with different syntax handling
- ✅ **Clean Architecture** - Better separation of concerns across packages

## 📦 Monorepo Structure

```
automation-platform/
├── packages/
│   ├── workflow-engine/      # Core workflow execution logic ✅ COMPLETE
│   ├── execution-core/        # Node execution functions ✅ COMPLETE
│   ├── api-server/            # Express REST API (TODO)
│   ├── node-library/          # Built-in nodes (TODO)
│   └── web-editor/            # Vue 3 frontend (TODO)
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.json
```

## 🏗️ Architecture

### 1. Workflow Engine (`@automation/workflow-engine`)

**Status:** ✅ **COMPLETE**

Core components:
- **WorkflowRunner** - Main orchestrator for workflow execution
- **GraphResolver** - Topological sort using Kahn's algorithm
- **ExpressionParser** - Template expression evaluator with `{{ }}` syntax
- **Type System** - Complete TypeScript type definitions

**Key Features:**
- ✅ Cycle detection in workflows
- ✅ Dependency-based execution ordering
- ✅ Expression evaluation with workflow context
- ✅ Graph validation and error handling

### 2. Execution Core (`@automation/execution-core`)

**Status:** ✅ **COMPLETE**

Handles individual node execution with error handling and retries.

Components:
- **NodeRunner** - Executes nodes with timeout protection
- **DataTransformer** - 15+ data manipulation methods (map, filter, sort, group, etc.)
- **ErrorHandler** - Retry logic with exponential backoff

**Key Features:**
- ✅ Execution timeout management (default 30s)
- ✅ Comprehensive data transformation utilities
- ✅ Retry with exponential backoff
- ✅ Recoverable error detection
- ✅ Sensitive data sanitization

### 3. API Server (`@automation/api-server`)

**Status:** 🚧 **TODO**

Tech stack:
- Express.js for REST API
- TypeORM + PostgreSQL
- Bull + Redis for job queue
- JWT authentication

### 4. Node Library (`@automation/node-library`)

**Status:** 🚧 **TODO**

Planned nodes:
- HTTP Request
- Webhook Trigger
- Code Executor (JavaScript sandbox)
- Conditional Logic
- Data Transform

### 5. Web Editor (`@automation/web-editor`)

**Status:** 🚧 **TODO**

Tech stack:
- Vue 3 with Composition API
- Vite build tool
- Pinia state management
- Custom SVG canvas for drag-drop

## 🚀 Quick Start with Docker

**The fastest way to run the platform:**

```bash
# 1. Configure environment
cp .env.docker .env
# Edit .env and set secure passwords

# 2. Start all services
docker-compose up -d

# 3. Verify it's running
curl http://localhost:3000/api/health
```

**That's it!** You now have:
- ✅ API Server on port 3000
- ✅ PostgreSQL database
- ✅ Redis queue
- ✅ 2 background workers

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full documentation.

---

## 🔧 Installation

```bash
# Install pnpm globally
npm install -g pnpm

# Install dependencies
pnpm install

# Build all packages
pnpm build
```

## 🚀 Development

```bash
# Start all packages in development mode
pnpm dev

# Build all packages
pnpm build

# Run tests
pnpm test

# Type checking
pnpm typecheck

# Format code
pnpm format
```

## 📖 Usage Example

```typescript
import { WorkflowRunner, WorkflowDefinition, ConnectionType } from '@automation/workflow-engine';

// Define a simple workflow
const workflow: WorkflowDefinition = {
  name: 'My First Workflow',
  nodes: [
    {
      id: 'node1',
      name: 'Start Node',
      type: 'trigger',
      position: { x: 100, y: 100 },
      parameters: { message: 'Hello World' },
    },
    {
      id: 'node2',
      name: 'Process Node',
      type: 'transform',
      position: { x: 300, y: 100 },
      parameters: { operation: 'uppercase' },
    },
  ],
  connections: [
    {
      sourceNode: 'node1',
      targetNode: 'node2',
      connectionType: ConnectionType.MAIN,
      sourceOutput: 0,
      targetInput: 0,
    },
  ],
};

// Create runner and execute
const runner = new WorkflowRunner(workflow);

// Validate before execution
const validation = runner.validate();
if (!validation.valid) {
  console.error('Validation errors:', validation.errors);
  process.exit(1);
}

// Execute workflow
const result = await runner.execute();

console.log('Execution result:', result);
```

## 🧪 Testing

```bash
# Run tests for all packages
pnpm test

# Run tests for specific package
pnpm --filter @automation/workflow-engine test

# Watch mode
pnpm --filter @automation/workflow-engine test:watch
```

## 🔒 Legal Compliance

This project is **100% original code**:
- ✅ No code copied from n8n
- ✅ Architecture patterns studied and reimplemented differently
- ✅ Different class names, function names, and implementations
- ✅ Original algorithms (Kahn's algorithm for our topological sort vs n8n's approach)
- ✅ Documented that we studied n8n for inspiration

**What we studied from n8n:**
- Workflow execution patterns
- Node plugin architecture
- Graph traversal concepts
- Expression system concepts

**What we implemented originally:**
- Our own graph resolver with Kahn's algorithm
- Custom expression parser
- Different class hierarchy and naming
- Simplified node versioning
- Original type system

## 📝 Documentation

- [Architecture Analysis](../n8n-research/ARCHITECTURE_ANALYSIS.md) - Detailed analysis of n8n's architecture
- API Documentation (Coming soon)
- Node Development Guide (Coming soon)

## 🛠️ Tech Stack

### Core
- **TypeScript 5.9** - Type-safe development
- **pnpm** - Fast package manager
- **Turbo** - Monorepo build system

### Backend (Planned)
- **Express.js** - REST API framework
- **TypeORM** - Database ORM
- **Bull** - Job queue with Redis
- **PostgreSQL** - Primary database

### Frontend (Planned)
- **Vue 3** - Reactive UI framework
- **Vite** - Build tool
- **Pinia** - State management

## 🚧 Roadmap

- [x] Phase 1: Research n8n architecture
  - [x] Clone and analyze codebase
  - [x] Create architecture analysis document
- [x] Phase 2: Build workflow engine (CURRENT)
  - [x] Type definitions
  - [x] Graph resolver with topological sort
  - [x] Expression parser
  - [x] Workflow runner
- [ ] Phase 3: Build execution core
  - [ ] Node executor
  - [ ] Data transformer
  - [ ] Error handler
- [ ] Phase 4: Build API server
  - [ ] Express setup
  - [ ] Database entities
  - [ ] REST API endpoints
  - [ ] Queue service
- [ ] Phase 5: Build node library
  - [ ] Base node interface
  - [ ] HTTP Request node
  - [ ] Webhook node
  - [ ] Code node
  - [ ] Conditional node
- [ ] Phase 6: Build web editor
  - [ ] Vue 3 setup
  - [ ] Canvas component
  - [ ] Node rendering
  - [ ] Connection drawing
- [ ] Phase 7: Testing & deployment
  - [ ] Unit tests (70%+ coverage)
  - [ ] Integration tests
  - [ ] Docker setup
  - [ ] Documentation

## 📜 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- Inspired by [n8n.io](https://n8n.io) - We studied their excellent architecture
- Built with ❤️ using 100% original code

---

**Note:** This is an educational project demonstrating how to build a workflow automation platform by studying existing systems and implementing original solutions.
