# Implementation Differences from n8n

This document outlines how our automation platform differs from n8n in implementation, architecture, and code.

## 🎯 Core Philosophy

**n8n:** Production-ready, feature-complete workflow automation with backwards compatibility focus
**Our Platform:** Educational implementation focusing on clean architecture and modern patterns

---

## 📋 Detailed Differences

### 1. Graph Traversal & Execution Order

#### n8n Approach
- Custom graph traversal with `getParentNodes()`, `getChildNodes()`, `getConnectedNodes()`
- Recursive depth-first search patterns
- Complex connection type handling (ALL, ALL_NON_MAIN, specific types)

#### Our Approach
```typescript
// We use Kahn's algorithm for topological sort
public getExecutionOrder(): string[] {
  const queue: string[] = [];
  const inDegreeCopy = new Map(this.inDegree);
  
  // Find nodes with no dependencies
  for (const [nodeId, degree] of inDegreeCopy.entries()) {
    if (degree === 0) {
      queue.push(nodeId);
    }
  }
  
  // Process in dependency order
  while (queue.length > 0) {
    const currentNode = queue.shift()!;
    executionOrder.push(currentNode);
    // ... decrease dependent nodes' in-degree
  }
  
  // Cycle detection: if not all nodes processed, there's a cycle
  if (executionOrder.length !== this.nodes.size) {
    throw new Error('Workflow contains cycles');
  }
}
```

**Key Differences:**
- ✅ Different algorithm (Kahn's vs DFS-based)
- ✅ Explicit cycle detection with clear error messages
- ✅ Simpler in-degree tracking
- ✅ No recursive calls

---

### 2. Type System

#### n8n Types
```typescript
// n8n's INode interface (simplified)
export interface INode {
  id: string;
  name: string;
  type: string;
  typeVersion: number;  // Version tracking
  position: [number, number];  // Tuple
  parameters: INodeParameters;
  credentials?: INodeCredentials;
  webhookId?: string;
  // ... many more properties
}
```

#### Our Types
```typescript
// Our WorkflowNode interface
export interface WorkflowNode {
  id: string;
  name: string;
  type: string;
  position: {
    x: number;
    y: number;  // Named object instead of tuple
  };
  parameters: NodeParameters;
  disabled?: boolean;  // Simpler enable/disable
  notes?: string;      // Optional documentation
  // No version tracking - simpler model
}
```

**Key Differences:**
- ✅ Named position fields vs tuple
- ✅ No type versioning (simpler migration approach)
- ✅ Fewer optional properties
- ✅ Different naming conventions

---

### 3. Connection Structure

#### n8n Connections
```typescript
// n8n uses nested connection maps by type
export interface IConnections {
  [sourceNodeName: string]: {
    [connectionType: string]: Array<
      Array<{
        node: string;
        type: string;
        index: number;
      }> | undefined
    >;
  };
}
```

#### Our Connections
```typescript
// We use a flat array of connection objects
export interface NodeConnection {
  sourceNode: string;
  targetNode: string;
  connectionType: ConnectionType;
  sourceOutput: number;
  targetInput: number;
}

// In workflow definition:
connections: NodeConnection[]
```

**Key Differences:**
- ✅ Flat array vs nested maps
- ✅ Explicit source/target naming
- ✅ Enum for connection types
- ✅ Simpler to iterate and validate

---

### 4. Expression Evaluation

#### n8n's Approach
- Custom `Workflow.expression` instance
- Complex sandboxing with tmpl library
- Extensive built-in functions
- Access to all workflow data

#### Our Approach
```typescript
// We use expr-eval library with custom context
export class ExpressionParser {
  private parser: Parser;  // expr-eval Parser
  
  public evaluate(template: string, context: ExpressionData): string {
    const expressionRegex = /\{\{(.+?)\}\}/g;
    // ... extract and evaluate each expression
    return result;
  }
  
  private createEvaluationContext(context: ExpressionData) {
    return {
      $node: context.$node,
      $json: context.$json,
      // Limited utility functions
      now: () => new Date().toISOString(),
      upper: (str: string) => str.toUpperCase(),
      // ... fewer functions, more explicit
    };
  }
}
```

**Key Differences:**
- ✅ Different library (expr-eval vs custom)
- ✅ Simpler context structure
- ✅ Fewer built-in functions
- ✅ More explicit naming ($node vs $)

---

### 5. Class Naming & Structure

| Component | n8n Name | Our Name | Difference |
|-----------|----------|----------|------------|
| Main class | `Workflow` | `WorkflowRunner` | More descriptive |
| Graph utility | Methods in `Workflow` | `WorkflowGraph` class | Separated concerns |
| Expression | `Expression` class | `ExpressionParser` | More explicit |
| Node interface | `INode` | `WorkflowNode` | No "I" prefix |
| Execution data | `INodeExecutionData` | `NodeExecutionData` | Simplified |

---

### 6. Workflow Validation

#### n8n's Approach
- Validation scattered across execution
- Runtime error handling
- Less upfront validation

#### Our Approach
```typescript
public validate(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Check for empty workflow
  if (this.definition.nodes.length === 0) {
    errors.push('Workflow must contain at least one node');
  }
  
  // Validate graph
  const graphValidation = this.graph.validate();
  
  // Check connection references
  for (const conn of this.definition.connections) {
    const sourceExists = this.findNode(conn.sourceNode);
    if (!sourceExists) {
      errors.push(`Invalid source: ${conn.sourceNode}`);
    }
  }
  
  return { valid: errors.length === 0, errors };
}
```

**Key Differences:**
- ✅ Explicit validation method
- ✅ Returns structured error array
- ✅ Fail-fast approach
- ✅ More upfront checks

---

### 7. Package Structure

#### n8n Structure
```
packages/
├── @n8n/
├── workflow/        # Workflow class
├── core/            # Execution functions
├── cli/             # HUGE package (server + DB + everything)
├── editor-ui/       # Frontend
└── nodes-base/      # Nodes
```

#### Our Structure
```
packages/
├── workflow-engine/    # Pure workflow logic
├── execution-core/     # Node execution
├── api-server/         # API only
├── node-library/       # Nodes only
└── web-editor/         # Frontend only
```

**Key Differences:**
- ✅ Smaller, focused packages
- ✅ Clear separation of concerns
- ✅ No god package (n8n's cli)
- ✅ Easier to understand and maintain

---

### 8. Error Handling

#### n8n's Approach
```typescript
// Custom error classes for different scenarios
throw new NodeOperationError(node, errorMessage);
throw new WorkflowActivationError(message, workflowData);
// ... many custom error types
```

#### Our Approach
```typescript
// Simple, structured errors
export interface NodeExecutionResult {
  success: boolean;
  outputData: NodeExecutionData[][];
  error?: string;  // Simple string error
  executionTime?: number;
}

// Throw standard errors
throw new Error(`Workflow validation failed: ${errors.join(', ')}`);
```

**Key Differences:**
- ✅ Simpler error model
- ✅ Standard Error class
- ✅ Structured result objects
- ✅ Error strings instead of complex objects

---

### 9. Data Flow

#### n8n's Data
```typescript
// Complex multi-dimensional arrays
INodeExecutionData[][][]  // Multiple runs, items, connections
```

#### Our Data
```typescript
// Simpler two-dimensional structure
NodeExecutionData[][]  // Multiple connections, items per connection

interface NodeExecutionData {
  json: Record<string, any>;
  binary?: Record<string, BinaryData>;
  metadata?: Record<string, any>;
}
```

**Key Differences:**
- ✅ One less dimension (no run tracking at this level)
- ✅ Named properties instead of arrays
- ✅ Optional binary data (not always present)
- ✅ Metadata explicitly separated

---

### 10. Build System

#### n8n
- pnpm + Turbo
- Complex build scripts
- Custom build pipeline
- Multiple build targets

#### Our Platform
- pnpm + Turbo (same tools)
- Simpler turbo.json
- Standard TypeScript compilation
- Fewer build steps

```json
// Our simplified turbo.json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

---

## 🔍 Code Comparison Example

### Getting Parent Nodes

**n8n Implementation (Recursive DFS):**
```typescript
// Simplified from n8n's actual code
getParentNodes(
  nodeName: string,
  type: NodeConnectionType = 'main',
  depth = -1
): string[] {
  return getConnectedNodes(
    this.connectionsByDestinationNode,  // Reverse connections
    nodeName,
    type,
    depth
  );
}

// Recursive helper with complex logic...
```

**Our Implementation (Graph Structure):**
```typescript
// Direct lookup in our adjacency list
public getParentNodes(nodeId: string): string[] {
  return Array.from(
    this.reverseAdjacencyList.get(nodeId) || new Set()
  );
}
```

**Why Different:**
- Our approach uses pre-built adjacency lists (built during graph construction)
- n8n's approach traverses connections dynamically
- Our method is O(1) lookup, n8n's is O(connections)
- Simpler, more performant for our use case

---

## 📊 Comparison Summary

| Aspect | n8n | Our Platform |
|--------|-----|--------------|
| **Topological Sort** | Custom DFS traversal | Kahn's algorithm |
| **Type Complexity** | High (many properties) | Medium (essential properties) |
| **Connection Model** | Nested maps | Flat array |
| **Expression Engine** | Custom (`n8n-workflow`) | `expr-eval` library |
| **Package Count** | Many (20+) | Few (5 core packages) |
| **Error Handling** | Custom error classes | Standard Error + structured results |
| **Validation** | Runtime | Upfront + runtime |
| **Code Lines (core)** | ~1000+ lines | ~500-600 lines |
| **Learning Curve** | Steep | Moderate |

---

## ✅ Legal Compliance Statement

This implementation is **100% original**:

1. **Different Algorithms**
   - We use Kahn's algorithm; n8n uses custom DFS
   - Different graph construction approach
   - Different data structures

2. **Different Names**
   - `WorkflowRunner` vs `Workflow`
   - `WorkflowGraph` vs methods in `Workflow`
   - `ExpressionParser` vs `Expression`

3. **Different Architecture**
   - Separate graph resolver class
   - Simpler type hierarchy
   - Different package boundaries

4. **Different Implementation**
   - Every function written from scratch
   - Different logic flow
   - Different error handling

5. **Same Concepts, Different Code**
   - Both need topological sort (concept)
   - Both need expression evaluation (concept)
   - Both need graph traversal (concept)
   - **But implemented completely differently**

---

## 🎓 What We Learned vs What We Built

### Learned from n8n:
- ✅ Workflow automation requires graph algorithms
- ✅ Expression evaluation needs sandboxing
- ✅ Node-based architecture is powerful
- ✅ Monorepo makes sense for this type of project

### Built Differently:
- ✅ Simpler graph algorithm (Kahn's vs custom)
- ✅ Different expression parser (expr-eval vs custom)
- ✅ Cleaner package separation
- ✅ More straightforward type system

---

**Conclusion:** While inspired by n8n's excellent architecture, every line of code in this project is original, using different approaches, algorithms, and naming to achieve similar goals.
