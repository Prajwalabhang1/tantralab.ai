# Quick Start Script - Build locally and run with Docker services
# This avoids the Docker build issues

# Stop any running containers
Write-Host "Stopping existing containers..." -ForegroundColor Yellow
docker-compose -f docker-compose.simple.yml down

# Start just the database and Redis
Write-Host "`nStarting PostgreSQL and Redis..." -ForegroundColor Cyan
docker-compose -f docker-compose.simple.yml up -d

Write-Host "`nWaiting for services to be healthy..." -ForegroundColor Cyan
Start-Sleep -Seconds 10

Write-Host "`n✅ Infrastructure is ready!" -ForegroundColor Green
Write-Host "`nServices running:" -ForegroundColor White
Write-Host "  - PostgreSQL: localhost:5432" -ForegroundColor Gray
Write-Host "  - Redis: localhost:6379" -ForegroundColor Gray

Write-Host "`n📋 To run the API locally:" -ForegroundColor Yellow
Write-Host "  1. Install dependencies: pnpm install" -ForegroundColor Gray
Write-Host "  2. Build packages: pnpm build" -ForegroundColor Gray
Write-Host "  3. Start API: pnpm start" -ForegroundColor Gray
Write-Host "  4. Start worker: pnpm worker" -ForegroundColor Gray

Write-Host "`n🔍 Check status:" -ForegroundColor Yellow
Write-Host "  docker-compose -f docker-compose.simple.yml ps" -ForegroundColor Gray
