# Node Library - Quick Reference

## Available Nodes

### 1. HTTP Request 🌐
**Category:** Network  
**Purpose:** Make HTTP requests to any URL

**Parameters:**
- Method: GET, POST, PUT, DELETE, PATCH
- URL: Target endpoint
- Headers: Request headers (JSON)
- Body: Request body (JSON)
- Timeout: Request timeout in ms

**Example:**
```json
{
  "method": "POST",
  "url": "https://api.example.com/data",
  "headers": {"Authorization": "Bearer token"},
  "body": {"name": "test"}
}
```

---

### 2. Webhook 📨
**Category:** Trigger  
**Purpose:** Receive HTTP webhooks to trigger workflows

**Parameters:**
- Path: Webhook URL path
- Method: HTTP method (GET, POST, PUT, DELETE)
- Response: What to respond with

**Example:**
```json
{
  "path": "/my-webhook",
  "method": "POST",
  "respondWith": "success"
}
```

---

### 3. Code Runner 💻
**Category:** Transform  
**Purpose:** Execute custom JavaScript code

**Parameters:**
- Code: JavaScript to execute
- Timeout: Maximum execution time (ms)

**Available in sandbox:**
- `items` - Array of input items
- `$json` - First input item
- `console.log()` - Logging
- `now()` - Current timestamp
- `randomInt(min, max)` - Random integer

**Example:**
```javascript
// Transform input data
return items.map(item => ({
  ...item,
  processed: true,
  timestamp: now()
}));
```

---

### 4. Conditional 🔀
**Category:** Logic  
**Purpose:** Route data based on conditions

**Parameters:**
- Field: Field name to check
- Operator: equals, notEquals, greaterThan, lessThan, contains, exists
- Value: Comparison value

**Outputs:**
- Output 0: Items where condition is TRUE
- Output 1: Items where condition is FALSE

**Example:**
```json
{
  "field": "status",
  "operator": "equals",
  "value": "active"
}
```

---

### 5. Data Mapper 🗂️
**Category:** Transform  
**Purpose:** Set, rename, or remove fields

**Operations:**
- **Set**: Add/update fields
- **Remove**: Delete fields
- **Rename**: Change field names
- **Keep Only**: Filter to specific fields

**Example (Set):**
```json
{
  "operation": "set",
  "fields": {
    "processed": true,
    "timestamp": "2026-01-01"
  }
}
```

**Example (Rename):**
```json
{
  "operation": "rename",
  "fields": {
    "oldName": "newName",
    "firstName": "name"
  }
}
```

---

## Phase 5: Logic Nodes 🔀

### 6. IF Node (Conditional Branching)
**Category:** Logic  
**Purpose:** Route workflow based on conditions

**Features:**
- Multiple conditions with AND/OR logic
- 12 operators: equals, notEquals, greaterThan, lessThan, contains, exists, etc.
- Expression mode for JavaScript evaluation
- Nested field path support

**Outputs:**
- Output 0 (True): Items where condition is true
- Output 1 (False): Items where condition is false

**Example:**
```json
{
  "mode": "rules",
  "conditions": [
    { "field": "status", "operator": "equals", "value": "active" },
    { "field": "amount", "operator": "greaterThan", "value": 100, "combineWith": "AND" }
  ]
}
```

---

### 7. Set Node (Data Transformation)
**Category:** Data  
**Purpose:** Set, remove, or rename fields

**Modes:**
- **Set**: Add/update fields with static values or expressions
- **Remove**: Delete specific fields
- **Rename**: Change field names

**Example (Set):**
```json
{
  "mode": "set",
  "operations": [
    { "field": "processed", "value": true },
    { "field": "timestamp", "expression": "Date.now()" },
    { "field": "totalWithTax", "expression": "$input.subtotal * 1.13" }
  ]
}
```

---

### 8. Loop Node (Iteration)
**Category:** Logic  
**Purpose:** Iterate over array items

**Features:**
- Process arrays one item at a time or in batches
- Provides `$item` and `$index` context
- Two outputs: Loop (per item) and Done (summary)

**Example:**
```json
{
  "itemsExpression": "$input.customers",
  "batchSize": 1
}
```

---

### 9. Code Node (JavaScript Execution)
**Category:** Advanced  
**Purpose:** Execute custom JavaScript code

**Available:**
- `$input` - Input data
- `now()` - Current timestamp
- `randomInt(min, max)` - Random integer
- `uuid()` - Generate UUID

**Example:**
```javascript
// Transform and filter items
return $input.items
  .filter(item => item.price > 50)
  .map(item => ({
    ...item,
    discountPrice: item.price * 0.9
  }));
```

---

### 10. Switch Node (Multi-way Branching)
**Category:** Logic  
**Purpose:** Route to multiple outputs based on value

**Outputs:**
- Output 0, 1, 2: Matched routes
- Default: Fallback for unmatched values

**Example:**
```json
{
  "expression": "status",
  "rules": [
    { "value": "pending", "output": 0 },
    { "value": "shipped", "output": 1 },
    { "value": "delivered", "output": 2 }
  ]
}
```

---

### 11. Merge Node (Data Combination)
**Category:** Data  
**Purpose:** Combine data from multiple sources

**Modes:**
- **Append**: Concatenate arrays
- **Merge**: Combine objects (first, last, or combine strategy)
- **Combine**: Nest both inputs in structure

**Example:**
```json
{
  "mode": "merge",
  "mergeStrategy": "last"
}
```

---

## Node Implementation

All nodes extend `BaseNode` and implement `INode`:

```typescript
export class MyNode extends BaseNode {
  readonly type = 'myNode';
  
  async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
    // Node logic here
    return this.success([[{ json: { result: 'data' } }]]);
  }
}
```

---

## Usage

```typescript
import { nodeRegistry } from '@automation/node-library';

// Get all available nodes
const allNodes = nodeRegistry.getAllNodes();

// Get specific node
const ifNode = nodeRegistry.getNode('if');

// Get node types
const types = nodeRegistry.getAllNodeTypes();
```
