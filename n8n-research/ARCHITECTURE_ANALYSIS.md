# n8n Architecture Analysis

**Analysis Date:** January 1, 2026  
**n8n Version Analyzed:** v2.2.0  
**Purpose:** To understand n8n's architecture for building an original workflow automation platform

---

## 1. Monorepo Structure

n8n uses a **pnpm-based monorepo** with Turbo for build orchestration.

### Package Organization

```
n8n-monorepo/
├── packages/
│   ├── @n8n/*                    # Scoped packages
│   ├── frontend/**               # Frontend-related packages
│   ├── extensions/**             # Extension modules
│   ├── testing/**                # Testing utilities
│   ├── workflow/                 # Core workflow logic (execution engine)
│   ├── core/                     # Node execution functions & helpers
│   ├── cli/                      # Backend API server
│   ├── nodes-base/               # Built-in node library
│   └── editor-ui/                # Vue 3 frontend editor (inferred)
```

### Key Configuration Files
- `pnpm-workspace.yaml` - Defines workspace packages
- `turbo.json` - Build pipeline configuration
- `package.json` - Monorepo scripts and dependencies

---

## 2. Tech Stack

### Backend
- **Runtime:** Node.js 22.16+ required
- **Package Manager:** pnpm 10.22.0+
- **Build System:** Turbo (for monorepo orchestration)
- **Language:** TypeScript 5.9.2 (strict mode)
- **Database ORM:** `@n8n/typeorm` (custom fork of TypeORM 0.3.20)
- **Queue System:** Bull 4.16.4 (with custom patches) + Redis
- **API Framework:** Express.js (inferred from dependencies)
- **Authentication:** JWT (jsonwebtoken 9.0.3)

### Frontend  
- **Framework:** Vue 3.5.13
- **State Management:** Pinia 2.2.4
- **Router:** Vue Router 4.5.0
- **Build Tool:** Vite (using rolldown-vite variant)
- **UI Library:** Element Plus 2.4.3
- **Language:** TypeScript with vue-tsc

### Testing
- **Unit Testing:** Jest 29.6.2 / Vitest 3.1.3
- **E2E Testing:** Playwright (n8n-playwright package)
- **Test Mocking:** jest-mock-extended, vitest-mock-extended

### Additional Libraries
- **Validation:** Zod 3.25.67
- **Date/Time:** Luxon 3.4.4
- **HTTP Client:** Axios 1.12.0
- **Logging:** Likely Winston or Pino (not directly visible)
- **AI/LangChain:** @langchain/* packages for AI nodes

---

## 3. Workflow Execution Flow

### Core Workflow Class (`packages/workflow/src/Workflow.ts`)

The `Workflow` class is the heart of execution logic:

```typescript
class Workflow {
  id: string
  name: string | undefined
  nodes: INodes = {}                              // Node definitions
  connectionsBySourceNode: IConnections = {}       // Forward connections
  connectionsByDestinationNode: IConnections = {}  // Backward connections
  nodeTypes: INodeTypes
  expression: Expression                           // Expression evaluator
  active: boolean
  staticData?: IDataObject
  settings?: IWorkflowSettings
  pinData?: IPinData
}
```

#### Key Methods (Conceptual Understanding)
- **`constructor(parameters)`** - Initializes workflow from nodes and connections
- **`setNodes(nodes)`** - Builds node lookup map
- **`setConnections(connections)`** - Creates bi-directional connection graph
- **`getParentNodes(nodeName, type, depth)`** - Traverses backwards from a node
- **`getChildNodes(nodeName, type, depth)`** - Traverses forwards from a node
- **`getHighestNode(nodeName)`** - Finds starting nodes (for execution order)
- **`getTriggerNodes()`** - Returns trigger/polling nodes
- **`renameNode(currentName, newName)`** - Updates all references

### Execution Algorithm Pattern
1. **Parse workflow JSON** (nodes + connections)
2. **Build execution graph** using connection traversal
3. **Determine execution order** via parent/child node algorithms
4. **Execute nodes sequentially** or in parallel where possible
5. **Pass data between nodes** using connection mappings
6. **Handle errors** with try-catch and error workflows

**Note:** The actual topological sort implementation is NOT directly visible in the sparse checkout, but the graph traversal methods (`getParentNodes`, `getChildNodes`, `getConnectedNodes`) indicate a dependency-based execution model.

---

## 4. Node System Architecture

### Node Versioning Pattern

Nodes use a **versioned class structure**:

```typescript
class HttpRequest extends VersionedNodeType {
  constructor() {
    const baseDescription: INodeTypeBaseDescription = {
      displayName: 'HTTP Request',
      name: 'httpRequest',
      icon: { light: 'file:httprequest.svg', dark: 'file:httprequest.dark.svg' },
      group: ['output'],
      subtitle: '={{$parameter["requestMethod"] + ": " + $parameter["url"]}}',
      description: 'Makes an HTTP request and returns the response data',
      defaultVersion: 4.3,
    }

    const nodeVersions: IVersionedNodeType['nodeVersions'] = {
      1: new HttpRequestV1(baseDescription),
      2: new HttpRequestV2(baseDescription),
      3: new HttpRequestV3(baseDescription),
      4: new HttpRequestV3(baseDescription),
      // ... multiple sub-versions
    }

    super(nodeVersions, baseDescription)
  }
}
```

### Node Structure Components
1. **Base Description** - Metadata (name, display name, icon, category)
2. **Version Map** - Multiple implementations for backwards compatibility
3. **Node Parameters** - Defined in `HttpRequest.node.json`
4. **Execute Function** - Core logic in versioned classes (V1, V2, V3)

### Node Parameter Schema (JSON)
- **`node`** - Unique identifier (e.g., "n8n-nodes-base.httpRequest")
- **`categories`** - UI categorization
- **`resources`** - Documentation links
- **`alias`** - Search keywords
- **`subcategories`** - Fine-grained classification

---

## 5. Database Schema (Inferred)

From repository tests and TypeORM usage:

### Key Entities (Conceptual)
- **Workflow** - Stores workflow definitions (nodes, connections, settings)
- **Execution** - Stores execution history and results
- **Credential** - Encrypted credential storage
- **ExecutionData** - Detailed execution step data
- **User** - User accounts
- **ProjectSharingData** - Collaboration/sharing settings

### Credential Security
- Uses **AES encryption** for credentials at rest
- Credentials are **decrypted only during execution**
- Supports **project-based sharing** (global, team, personal)

---

## 6. API Endpoints (Inferred)

From CLI structure and common patterns:

### Workflow Management
- `POST /api/workflows` - Create workflow
- `GET /api/workflows` - List workflows
- `GET /api/workflows/:id` - Get workflow details
- `PUT /api/workflows/:id` - Update workflow
- `DELETE /api/workflows/:id` - Delete workflow

### Execution
- `POST /api/workflows/:id/execute` - Execute workflow manually
- `GET /api/executions` - List executions
- `GET /api/executions/:id` - Get execution details
- `DELETE /api/executions/:id` - Delete execution

### Credentials
- `POST /api/credentials` - Create credential
- `GET /api/credentials` - List credentials
- `DELETE /api/credentials/:id` - Delete credential

### Nodes
- `GET /api/node-types` - List available node types

---

## 7. Queue Architecture

### Bull + Redis Pattern
- **Main API Server** - Handles UI, workflow CRUD, synchronous operations
- **Worker Processes** - Execute workflows asynchronously
- **Redis Broker** - Manages job queue and results

### Workflow Execution Modes
1. **Synchronous** - Immediate execution (for testing, manual triggers)
2. **Queue Mode** - Background execution via Bull workers
3. **Webhook Mode** - Triggered by external HTTP requests
4. **Polling Mode** - Periodic execution for poll nodes

### Scaling Strategy
- **Horizontal Scaling** - Multiple worker instances
- **Stateless Workers** - All state in database/Redis
- **Job Prioritization** - Bull queue priorities

---

## 8. Frontend Patterns

### Vue 3 Architecture (Inferred)
- **Composition API** - Modern Vue 3 pattern
- **Pinia Stores** - State management for workflows, nodes, executions
- **Vue Router** - Navigation between editor, executions, settings

### Canvas Implementation (Conceptual)
- **Node Rendering** - SVG or HTML5 Canvas for connections
- **Drag-and-Drop** - Custom implementation for node positioning
- **Connection Drawing** - Bezier curves or straight lines
- **Real-time Updates** - WebSocket or polling for execution status

### Key UI Components (Expected)
- **WorkflowCanvas** - Main editor canvas
- **NodeItem** - Individual node component
- **ConnectionLine** - Visual connection between nodes
- **ParameterPanel** - Right sidebar for node configuration
- **ExecutionPanel** - Bottom panel for execution results

---

## 9. Expression System

### Expression Evaluator
- **Syntax:** `{{ expression }}` (Handlebars-style)
- **Context:** Access to workflow data, environment, nodes
- **Sandboxing:** Isolated execution environment
- **Helpers:** Built-in functions for data manipulation

Example: `{{ $parameter["requestMethod"] + ": " + $parameter["url"] }}`

---

## 10. Security Features

### Credential Management
- **Encrypted Storage** - AES-256 encryption
- **Environment Variables** - Encryption key from `ENCRYPTION_KEY`
- **Access Control** - Project-based permissions
- **OAuth2 Support** - Token refresh and management

### Code Execution Sandbox
- **Isolated VM** - For Code node execution
- **HTML Sandbox** - For HTML processing
- **Expression Sandboxing** - Prevents code injection

---

## 11. Testing Strategy

### Test Types
- **Unit Tests** - Jest for backend, Vitest for frontend
- **Integration Tests** - Database and API integration
- **E2E Tests** - Playwright for full workflow testing
- **Container Tests** - Docker-based testing

### Coverage Goals
- **70%+ Coverage** - Standard across packages
- **Critical Paths** - Workflow execution, node execution, API endpoints

---

## 12. Build & Development

### Scripts
- `pnpm dev` - Start all packages in development mode
- `pnpm build` - Build all packages
- `pnpm start` - Start n8n server
- `pnpm worker` - Start worker process
- `pnpm webhook` - Start webhook listener

### Docker Strategy
- **Multi-stage Build** - Optimize image size
- **Alpine Base** - Minimal footprint
- **Volume Mounts** - For persistent data

---

## 13. Key Learnings for Original Implementation

### What to Study and Implement Differently

1. **Workflow Class**
   - Study: Graph traversal algorithms
   - Implement: Original topological sort with cycle detection

2. **Node System**
   - Study: Plugin architecture and versioning
   - Implement: Simpler plugin loader with semantic versioning

3. **Execution Engine**
   - Study: Data passing between nodes
   - Implement: Original execution context with better error handling

4. **Frontend Editor**
   - Study: Canvas drag-drop patterns
   - Implement: Custom SVG-based canvas with native Vue 3

5. **Queue System**
   - Study: Bull job patterns
   - Implement: Similar Redis-based queue with own job structure

6. **Database Schema**
   - Study: Entity relationships
   - Implement: Normalized schema with audit trails

7. **API Design**
   - Study: RESTful patterns
   - Implement: OpenAPI-documented REST + optional GraphQL

8. **Expression Evaluator**
   - Study: Sandboxing techniques
   - Implement: Custom parser with VM2 or isolated-vm

---

## 14. Differences to Implement

### Our Original Platform Will Feature:

1. **Simplified Node Versioning** - Single version with migration scripts
2. **GraphQL API Option** - In addition to REST
3. **Real-time Collaboration** - WebSocket-based multi-user editing
4. **Built-in Observability** - OpenTelemetry integration from day one
5. **TypeScript-First** - No JavaScript files
6. **Modern UI Framework** - Pure Vue 3 Composition API (no Options API)
7. **Modular Database Support** - PostgreSQL, MySQL, SQLite via adapters
8. **Enhanced Security** - Credential rotation, audit logs, RBAC

---

## 15. Architecture Patterns Identified

### Strengths
✅ **Clean separation** between workflow engine, execution, and API  
✅ **Versioned nodes** for backwards compatibility  
✅ **Scalable queue architecture** for distributed execution  
✅ **Monorepo structure** for code sharing  
✅ **TypeScript everywhere** for type safety  

### Areas for Improvement
⚠️ **Complex versioning** - Multiple node versions increase maintenance  
⚠️ **Large monolith** - CLI package contains too many responsibilities  
⚠️ **Custom TypeORM fork** - Dependency management complexity  
⚠️ **Limited observability** - No built-in tracing/metrics  

---

## Conclusion

n8n is a **well-architected, production-grade workflow automation platform** with:
- Robust **TypeScript-based core engine**
- **Scalable architecture** using Bull + Redis
- **Plugin-based node system** for extensibility
- **Modern Vue 3 frontend**
- **Strong security** with encrypted credentials

**Our implementation will learn from these patterns** while building a completely original codebase with improved observability, simplified versioning, and enhanced collaboration features.

---

**Next Steps:** Build original workflow automation platform using insights from this analysis.
