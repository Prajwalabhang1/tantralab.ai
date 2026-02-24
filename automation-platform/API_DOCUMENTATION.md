# API Documentation

REST API for the Automation Platform

**Base URL:** `http://localhost:3000/api`

---

## Authentication

🚧 **Coming Soon** - JWT authentication will be added in future versions.

For now, all endpoints are publicly accessible (development only).

---

## Endpoints

### Workflows

#### `GET /api/workflows`
List all workflows

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "My Workflow",
    "nodes": [...],
    "connections": [...],
    "settings": {},
    "active": false,
    "createdAt": "2026-01-01T12:00:00Z",
    "updatedAt": "2026-01-01T12:00:00Z"
  }
]
```

---

#### `GET /api/workflows/:id`
Get workflow by ID

**Parameters:**
- `id` (path) - Workflow UUID

**Response:**
```json
{
  "id": "uuid",
  "name": "My Workflow",
  "nodes": [...],
  "connections": [...],
  "settings": {},
  "active": false
}
```

**Errors:**
- `404` - Workflow not found

---

#### `POST /api/workflows`
Create new workflow

**Request Body:**
```json
{
  "name": "My Workflow",
  "nodes": [
    {
      "id": "node1",
      "name": "Start",
      "type": "trigger",
      "position": { "x": 100, "y": 100 },
      "parameters": {}
    }
  ],
  "connections": [
    {
      "sourceNode": "node1",
      "targetNode": "node2",
      "connectionType": "main",
      "sourceOutput": 0,
      "targetInput": 0
    }
  ],
  "settings": {}
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "name": "My Workflow",
  ...
}
```

**Errors:**
- `400` - Missing required fields (name, nodes, connections)

---

#### `PUT /api/workflows/:id`
Update workflow

**Parameters:**
- `id` (path) - Workflow UUID

**Request Body:** (all fields optional)
```json
{
  "name": "Updated Name",
  "nodes": [...],
  "connections": [...],
  "settings": {},
  "active": true
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Updated Name",
  ...
}
```

**Errors:**
- `404` - Workflow not found

---

#### `DELETE /api/workflows/:id`
Delete workflow

**Parameters:**
- `id` (path) - Workflow UUID

**Response:** `204 No Content`

**Errors:**
- `404` - Workflow not found

---

#### `POST /api/workflows/:id/execute`
Execute workflow (queues for background processing)

**Parameters:**
- `id` (path) - Workflow UUID

**Request Body:** (optional)
```json
{
  "triggerData": {
    "customField": "value"
  }
}
```

**Response:** `202 Accepted`
```json
{
  "executionId": "exec_1234567890_abc123",
  "message": "Workflow execution queued"
}
```

**Errors:**
- `404` - Workflow not found

---

### Executions

#### `GET /api/executions`
List executions

**Query Parameters:**
- `limit` (optional) - Max results (default: 50)

**Response:**
```json
[
  {
    "id": "exec_1234567890_abc123",
    "workflowId": "uuid",
    "workflow": {
      "id": "uuid",
      "name": "My Workflow"
    },
    "status": "success",
    "startTime": "2026-01-01T12:00:00Z",
    "endTime": "2026-01-01T12:00:05Z",
    "nodeResults": {},
    "error": null,
    "createdAt": "2026-01-01T12:00:00Z"
  }
]
```

---

#### `GET /api/executions/:id`
Get execution by ID

**Parameters:**
- `id` (path) - Execution ID

**Response:**
```json
{
  "id": "exec_1234567890_abc123",
  "workflowId": "uuid",
  "workflow": {...},
  "status": "success",
  "nodeResults": {
    "node1": {
      "success": true,
      "outputData": [[...]],
      "executionTime": 500
    }
  }
}
```

**Errors:**
- `404` - Execution not found

---

#### `DELETE /api/executions/:id`
Delete execution

**Parameters:**
- `id` (path) - Execution ID

**Response:** `204 No Content`

**Errors:**
- `404` - Execution not found

---

#### `GET /api/executions/stats`
Get execution statistics

**Response:**
```json
{
  "total": 100,
  "success": 85,
  "error": 10,
  "running": 5
}
```

---

### System

#### `GET /api/health`
Health check

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-01-01T12:00:00Z"
}
```

---

## Status Codes

- `200` - Success
- `201` - Created
- `202` - Accepted (async operation queued)
- `204` - No Content
- `400` - Bad Request
- `404` - Not Found
- `500` - Internal Server Error

---

## Error Response Format

```json
{
  "error": "Error message"
}
```

In development mode, includes additional error details:
```json
{
  "error": "Error message",
  "message": "Detailed error message"
}
```

---

## Examples

### Creating and Executing a Workflow

```bash
# 1. Create workflow
curl -X POST http://localhost:3000/api/workflows \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hello World",
    "nodes": [
      {
        "id": "trigger",
        "name": "Start",
        "type": "manual",
        "position": {"x": 100, "y": 100},
        "parameters": {"data": {"message": "Hello"}}
      }
    ],
    "connections": []
  }'

# Response: {"id": "abc-123", ...}

# 2. Execute workflow
curl -X POST http://localhost:3000/api/workflows/abc-123/execute

# Response: {"executionId": "exec_...", "message": "Workflow execution queued"}

# 3. Check execution status
curl http://localhost:3000/api/executions/exec_...
```

---

## Development

### Starting the Server

```bash
# Development mode (with hot reload)
pnpm --filter @automation/api-server dev

# Production mode
pnpm --filter @automation/api-server start

# Worker process
pnpm --filter @automation/api-server worker
```

### Environment Variables

See `.env.example` for required configuration.

---

## Future Enhancements

- [ ] JWT authentication
- [ ] API rate limiting
- [ ] Webhook endpoints
- [ ] Real-time execution updates (WebSocket)
- [ ] Credential management endpoints
- [ ] User management
- [ ] Workflow sharing/permissions
