# 🚀 How to Use Your Automation Platform - Complete Guide

## 📖 What You Built

You created a **workflow automation platform** similar to n8n/Zapier. It lets you:
1. **Create workflows** (sequences of connected tasks)
2. **Execute workflows** (run them automatically)
3. **Store results** (track what happened)

Think of it like building a chain: HTTP Request → Process Data → Send Email

---

## 🏗️ Architecture - How It Works

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Browser   │────▶│  REST API    │────▶│  Database   │
│   (You)     │     │  (Express)   │     │ (PostgreSQL)│
└─────────────┘     └──────────────┘     └─────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │ Queue/Worker │
                    │   (Bull)     │
                    └──────────────┘
```

**Flow:**
1. You send HTTP request to API
2. API saves workflow to database
3. When you execute, job goes to queue
4. Worker picks up job and runs it
5. Results saved back to database

---

## 🎯 Quick Start - Test the API

### 1. Check Health
```powershell
# Open browser or run:
Invoke-WebRequest http://localhost:3000/api/health

# Response:
# {"status":"ok","timestamp":"2026-01-02T..."}
```

### 2. List Workflows (Empty at first)
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/workflows" -Method GET

# Response: []  (empty array - no workflows yet)
```

### 3. Create Your First Workflow
```powershell
# Create a simple workflow
$workflow = @{
    name = "My First Workflow"
    nodes = @(
        @{
            id = "node1"
            name = "Start Node"
            type = "manual"
            position = @{ x = 100; y = 100 }
            parameters = @{
                message = "Hello from automation!"
            }
        }
    )
    connections = @()
} | ConvertTo-Json -Depth 10

$result = Invoke-RestMethod -Uri "http://localhost:3000/api/workflows" `
    -Method POST `
    -Body $workflow `
    -ContentType "application/json"

# Save the workflow ID for later
$workflowId = $result.id
Write-Host "Created workflow with ID: $workflowId"
```

### 4. Execute the Workflow
```powershell
# Execute your workflow (it goes to queue)
$execution = Invoke-RestMethod `
    -Uri "http://localhost:3000/api/workflows/$workflowId/execute" `
    -Method POST

Write-Host "Execution queued with ID: $($execution.executionId)"
```

### 5. Check Results
```powershell
# Get execution details
Invoke-RestMethod -Uri "http://localhost:3000/api/executions/$($execution.executionId)"

# Get all executions
Invoke-RestMethod -Uri "http://localhost:3000/api/executions"

# Get statistics
Invoke-RestMethod -Uri "http://localhost:3000/api/executions/stats"
```

---

## 🔧 Complete Example - Real Workflow

Here's a more practical example with multiple nodes:

```powershell
# Create a workflow with 2 connected nodes
$complexWorkflow = @{
    name = "Data Processing Workflow"
    nodes = @(
        # Node 1: Trigger
        @{
            id = "trigger"
            name = "Webhook Trigger"
            type = "webhook"
            position = @{ x = 100; y = 100 }
            parameters = @{
                path = "/my-webhook"
                method = "POST"
            }
        },
        # Node 2: Process data
        @{
            id = "processor"
            name = "Data Processor"
            type = "code"
            position = @{ x = 300; y = 100 }
            parameters = @{
                code = "return { processed: true, data: items }"
            }
        }
    )
    connections = @(
        # Connect trigger to processor
        @{
            sourceNode = "trigger"
            targetNode = "processor"
            connectionType = "main"
            sourceOutput = 0
            targetInput = 0
        }
    )
} | ConvertTo-Json -Depth 10

# Create it
$workflow2 = Invoke-RestMethod `
    -Uri "http://localhost:3000/api/workflows" `
    -Method POST `
    -Body $complexWorkflow `
    -ContentType "application/json"

Write-Host "Created complex workflow: $($workflow2.id)"
```

---

## 📊 Understanding the Data Structure

### Workflow Object
```json
{
  "id": "uuid-here",
  "name": "My Workflow",
  "nodes": [
    {
      "id": "unique-node-id",
      "name": "Display Name",
      "type": "node-type",
      "position": { "x": 100, "y": 100 },
      "parameters": { "key": "value" }
    }
  ],
  "connections": [
    {
      "sourceNode": "node1-id",
      "targetNode": "node2-id",
      "connectionType": "main",
      "sourceOutput": 0,
      "targetInput": 0
    }
  ],
  "active": false,
  "createdAt": "2026-01-02T...",
  "updatedAt": "2026-01-02T..."
}
```

### Execution Object
```json
{
  "id": "exec_timestamp_random",
  "workflowId": "workflow-uuid",
  "status": "success",  // or "error", "running"
  "startTime": "2026-01-02T...",
  "endTime": "2026-01-02T...",
  "nodeResults": {
    "node1": {
      "success": true,
      "outputData": [[{ "json": {...} }]]
    }
  },
  "error": null
}
```

---

## 🎨 Visual Workflow Editor (Conceptual)

Your workflow looks like this conceptually:

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│   Trigger    │──────▶│   Process    │──────▶│    Output    │
│   (Node 1)   │       │   (Node 2)   │       │   (Node 3)   │
└──────────────┘       └──────────────┘       └──────────────┘
     Start                Transform                  End
```

Each node:
- Has an **ID** (unique identifier)
- Has a **Type** (what it does)
- Has **Parameters** (configuration)
- Has **Position** (for visual editor - future)

Connections define the flow from node to node.

---

## 💡 Common Use Cases

### 1. HTTP Request Chain
```powershell
# Fetch data from API, process it, store result
$apiWorkflow = @{
    name = "API Data Fetcher"
    nodes = @(
        @{
            id = "fetch"
            type = "httpRequest"
            parameters = @{
                method = "GET"
                url = "https://api.example.com/data"
            }
        }
    )
    connections = @()
}
```

### 2. Conditional Processing
```powershell
# Check condition and route differently
$conditionalWorkflow = @{
    name = "Conditional Router"
    nodes = @(
        @{
            id = "check"
            type = "conditional"
            parameters = @{
                field = "status"
                operator = "equals"
                value = "active"
            }
        }
    )
}
```

### 3. Data Transformation
```powershell
# Transform data structure
$transformWorkflow = @{
    name = "Data Transformer"
    nodes = @(
        @{
            id = "transform"
            type = "dataMapper"
            parameters = @{
                operation = "set"
                fields = @{
                    newField = "value"
                    processed = $true
                }
            }
        }
    )
}
```

---

## 🔍 Monitoring & Debugging

### View All Workflows
```powershell
# Get list
$workflows = Invoke-RestMethod "http://localhost:3000/api/workflows"
$workflows | Format-Table id, name, active

# Get specific workflow
Invoke-RestMethod "http://localhost:3000/api/workflows/$workflowId"
```

### View Executions
```powershell
# Get all executions
$executions = Invoke-RestMethod "http://localhost:3000/api/executions"
$executions | Format-Table id, status, startTime

# Get execution statistics
Invoke-RestMethod "http://localhost:3000/api/executions/stats"
# Returns: {total: 5, success: 3, error: 1, running: 1}
```

### Update Workflow
```powershell
# Update existing workflow
$update = @{
    name = "Updated Name"
    active = $true
} | ConvertTo-Json

Invoke-RestMethod `
    -Uri "http://localhost:3000/api/workflows/$workflowId" `
    -Method PUT `
    -Body $update `
    -ContentType "application/json"
```

### Delete Workflow
```powershell
Invoke-RestMethod `
    -Uri "http://localhost:3000/api/workflows/$workflowId" `
    -Method DELETE
```

---

## 🧪 Testing Script

Save this as `test-api.ps1`:

```powershell
# Test script for automation platform
$baseUrl = "http://localhost:3000/api"

Write-Host "🧪 Testing Automation Platform API" -ForegroundColor Cyan

# 1. Health Check
Write-Host "`n1. Health Check..." -ForegroundColor Yellow
$health = Invoke-RestMethod "$baseUrl/health"
Write-Host "   Status: $($health.status)" -ForegroundColor Green

# 2. Create Workflow
Write-Host "`n2. Creating workflow..." -ForegroundColor Yellow
$workflow = @{
    name = "Test Workflow $(Get-Date -Format 'HH:mm:ss')"
    nodes = @(@{
        id = "start"
        name = "Start"
        type = "manual"
        position = @{ x = 100; y = 100 }
        parameters = @{ test = $true }
    })
    connections = @()
} | ConvertTo-Json -Depth 10

$created = Invoke-RestMethod -Uri "$baseUrl/workflows" -Method POST -Body $workflow -ContentType "application/json"
Write-Host "   Created: $($created.id)" -ForegroundColor Green

# 3. List Workflows
Write-Host "`n3. Listing workflows..." -ForegroundColor Yellow
$all = Invoke-RestMethod "$baseUrl/workflows"
Write-Host "   Total workflows: $($all.Count)" -ForegroundColor Green

# 4. Execute Workflow
Write-Host "`n4. Executing workflow..." -ForegroundColor Yellow
$exec = Invoke-RestMethod -Uri "$baseUrl/workflows/$($created.id)/execute" -Method POST
Write-Host "   Execution ID: $($exec.executionId)" -ForegroundColor Green

# 5. Check Stats
Write-Host "`n5. Checking statistics..." -ForegroundColor Yellow
$stats = Invoke-RestMethod "$baseUrl/executions/stats"
Write-Host "   Total: $($stats.total), Success: $($stats.success)" -ForegroundColor Green

Write-Host "`n✅ All tests completed!" -ForegroundColor Green
```

Run it: `.\test-api.ps1`

---

## 📚 Next Steps

### What You Can Do Now:
1. ✅ Create workflows via API
2. ✅ Execute workflows asynchronously
3. ✅ Store and retrieve execution history
4. ✅ Monitor with statistics

### Future Enhancements (Optional):
- Build a web UI (Vue.js/React)
- Add more node types
- Implement webhook endpoints
- Add authentication
- Create workflow templates

---

## 🎯 Key Concepts

**Workflow**: A sequence of connected nodes that process data

**Node**: A single task/action in the workflow

**Connection**: Links between nodes defining data flow

**Execution**: One run of a workflow with results

**Queue**: Jobs waiting to be processed by workers

---

## 🔑 Important URLs

- **Health**: http://localhost:3000/api/health
- **Workflows**: http://localhost:3000/api/workflows
- **Executions**: http://localhost:3000/api/executions
- **Stats**: http://localhost:3000/api/executions/stats

---

**You now have a fully functional workflow automation platform!** 🎉

Use the PowerShell examples above to start creating and executing workflows programmatically.
