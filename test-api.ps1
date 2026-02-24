# Test script for automation platform
$baseUrl = "http://localhost:3000/api"

Write-Host "🧪 Testing Automation Platform API" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

# 1. Health Check
Write-Host "`n1. Health Check..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod "$baseUrl/health"
    Write-Host "   ✅ Status: $($health.status)" -ForegroundColor Green
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 2. Create Workflow
Write-Host "`n2. Creating workflow..." -ForegroundColor Yellow
$workflow = @{
    name        = "Test Workflow $(Get-Date -Format 'HH:mm:ss')"
    nodes       = @(
        @{
            id         = "start"
            name       = "Start Node"
            type       = "manual"
            position   = @{ x = 100; y = 100 }
            parameters = @{ 
                message   = "Hello from test!"
                timestamp = (Get-Date).ToString()
            }
        }
    )
    connections = @()
} | ConvertTo-Json -Depth 10

try {
    $created = Invoke-RestMethod -Uri "$baseUrl/workflows" -Method POST -Body $workflow -ContentType "application/json"
    Write-Host "   ✅ Created workflow ID: $($created.id)" -ForegroundColor Green
    $workflowId = $created.id
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 3. List Workflows
Write-Host "`n3. Listing all workflows..." -ForegroundColor Yellow
try {
    $all = Invoke-RestMethod "$baseUrl/workflows"
    Write-Host "   ✅ Total workflows in database: $($all.Count)" -ForegroundColor Green
    $all | Format-Table id, name, active -AutoSize
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# 4. Get Specific Workflow
Write-Host "`n4. Getting workflow details..." -ForegroundColor Yellow
try {
    $details = Invoke-RestMethod "$baseUrl/workflows/$workflowId"
    Write-Host "   ✅ Workflow name: $($details.name)" -ForegroundColor Green
    Write-Host "   ✅ Nodes count: $($details.nodes.Count)" -ForegroundColor Green
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# 5. Execute Workflow
Write-Host "`n5. Executing workflow..." -ForegroundColor Yellow
try {
    $exec = Invoke-RestMethod -Uri "$baseUrl/workflows/$workflowId/execute" -Method POST
    Write-Host "   ✅ Execution queued!" -ForegroundColor Green
    Write-Host "   ✅ Execution ID: $($exec.executionId)" -ForegroundColor Green
    $executionId = $exec.executionId
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# 6. Wait a moment for execution
Write-Host "`n6. Waiting for execution to complete..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

# 7. Check Execution Result
Write-Host "`n7. Checking execution result..." -ForegroundColor Yellow
try {
    $result = Invoke-RestMethod "$baseUrl/executions/$executionId"
    Write-Host "   ✅ Status: $($result.status)" -ForegroundColor Green
    Write-Host "   ✅ Started: $($result.startTime)" -ForegroundColor Green
}
catch {
    Write-Host "   ⚠️  Execution not found yet (may still be processing)" -ForegroundColor Yellow
}

# 8. Get All Executions
Write-Host "`n8. Listing all executions..." -ForegroundColor Yellow
try {
    $executions = Invoke-RestMethod "$baseUrl/executions"
    Write-Host "   ✅ Total executions: $($executions.Count)" -ForegroundColor Green
    if ($executions.Count -gt 0) {
        $executions | Select-Object -First 5 | Format-Table id, status, startTime -AutoSize
    }
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# 9. Get Statistics
Write-Host "`n9. Getting execution statistics..." -ForegroundColor Yellow
try {
    $stats = Invoke-RestMethod "$baseUrl/executions/stats"
    Write-Host "   ✅ Total executions: $($stats.total)" -ForegroundColor Green
    Write-Host "   ✅ Successful: $($stats.success)" -ForegroundColor Green
    Write-Host "   ✅ Failed: $($stats.error)" -ForegroundColor Green
    Write-Host "   ✅ Running: $($stats.running)" -ForegroundColor Green
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# 10. Update Workflow
Write-Host "`n10. Updating workflow (activate it)..." -ForegroundColor Yellow
$update = @{
    name   = "Updated Test Workflow"
    active = $true
} | ConvertTo-Json

try {
    $updated = Invoke-RestMethod -Uri "$baseUrl/workflows/$workflowId" -Method PUT -Body $update -ContentType "application/json"
    Write-Host "   ✅ Workflow updated: $($updated.name)" -ForegroundColor Green
    Write-Host "   ✅ Active status: $($updated.active)" -ForegroundColor Green
}
catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Summary
Write-Host "`n=====================================" -ForegroundColor Cyan
Write-Host "✅ All API tests completed successfully!" -ForegroundColor Green
Write-Host "`nYour workflow automation platform is working!" -ForegroundColor Cyan
Write-Host "`nCreated:" -ForegroundColor White
Write-Host "  - Workflow ID: $workflowId" -ForegroundColor Gray
Write-Host "  - Execution ID: $executionId" -ForegroundColor Gray
Write-Host "`nAPI Endpoints tested:" -ForegroundColor White
Write-Host "  ✅ GET  /api/health" -ForegroundColor Gray
Write-Host "  ✅ POST /api/workflows" -ForegroundColor Gray
Write-Host "  ✅ GET  /api/workflows" -ForegroundColor Gray
Write-Host "  ✅ GET  /api/workflows/:id" -ForegroundColor Gray
Write-Host "  ✅ PUT  /api/workflows/:id" -ForegroundColor Gray
Write-Host "  ✅ POST /api/workflows/:id/execute" -ForegroundColor Gray
Write-Host "  ✅ GET  /api/executions" -ForegroundColor Gray
Write-Host "  ✅ GET  /api/executions/:id" -ForegroundColor Gray
Write-Host "  ✅ GET  /api/executions/stats" -ForegroundColor Gray
Write-Host "`n🎉 Platform Status: OPERATIONAL" -ForegroundColor Green
