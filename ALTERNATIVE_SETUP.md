# Alternative Ways to Run the Platform

Due to the TypeScript build complexity, here are **3 simpler options** to get the platform running:

---

## ✅ Option 1: Infrastructure Only (RECOMMENDED)

Run PostgreSQL and Redis in Docker, build and run the app locally.

### Steps:

```powershell
# 1. Start infrastructure (PostgreSQL + Redis)
docker-compose -f docker-compose.simple.yml up -d

# 2. Wait for services (30 seconds)
Start-Sleep -Seconds 30

# 3. Install dependencies locally (if not done)
pnpm install

# 4. Build packages locally
pnpm build

# 5. Start the API server
pnpm start

# In another terminal, start workers:
pnpm worker
```

### Why This Works:
- ✅ No Docker TypeScript build issues
- ✅ Faster development iterations
- ✅ Easy to debug locally
- ✅ Still uses Docker for databases

---

## Option 2: Pre-Built Docker Image

Fix the syntax error in one file, then build will work.

### Fix Required:

Edit: `packages/workflow-engine/src/ExpressionParser.ts`

**Lines 52-56, replace with:**
```typescript
throw new Error(
    `Failed to evaluate expression "${expression}": ${error instanceof Error ? error.message : String(error)}`
);
```

Then run:
```powershell
docker-compose up -d --build
```

---

## Option 3: Completely Local (No Docker)

Run everything locally without Docker.

### Requirements:
- PostgreSQL installed locally
- Redis installed locally (or use Redis Cloud free tier)

### Setup:

```powershell
# 1. Install PostgreSQL (https://www.postgresql.org/download/)
# 2. Install Redis (https://redis.io/docs/getting-started/installation/install-redis-on-windows/)

# 3. Create database
createdb automation_platform

# 4. Update .env
# Set DB_HOST=localhost
# Set REDIS_HOST=localhost

# 5. Install and build
pnpm install
pnpm build

# 6. Run
pnpm start       # API server
pnpm worker      # In another terminal
```

---

## Quick Start (Option 1)

The quick-start.ps1 script does Option 1 automatically:

```powershell
.\quick-start.ps1
```

Then in separate terminals:
```powershell
# Terminal 1 - API Server
$env:DB_HOST="localhost"
$env:REDIS_HOST="localhost"
$env:DB_PASSWORD="changeme"
$env:ENCRYPTION_KEY="automation_2026_encryption_32ch"
$env:JWT_SECRET="automation_platform_jwt_secret_key_very_long_and_secure_2026"
pnpm start

# Terminal 2 - Worker
$env:DB_HOST="localhost"
$env:REDIS_HOST="localhost"
$env:DB_PASSWORD="changeme"
$env:ENCRYPTION_KEY="automation_2026_encryption_32ch"
pnpm worker
```

---

## Environment Setup

For local .env file (Option 1 & 3):

```env
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=automation_platform
DB_USER=admin
DB_PASSWORD=changeme

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Security
JWT_SECRET=automation_platform_jwt_secret_key_very_long_and_secure_2026
ENCRYPTION_KEY=automation_2026_encryption_32ch

# CORS
CORS_ORIGIN=*
```

---

## Recommended: Option 1

**Start infrastructure:**
```powershell
docker-compose -f docker-compose.simple.yml up -d
```

**Set environment variables:**
```powershell
$env:DB_HOST="localhost"
$env:REDIS_HOST="localhost"  
$env:DB_PASSWORD="changeme"
$env:DB_USER="admin"
$env:ENCRYPTION_KEY="automation_2026_encryption_32ch"
$env:JWT_SECRET="automation_platform_jwt_secret_key_very_long_and_secure_2026"
```

**Build and run:**
```powershell
pnpm install
pnpm build
pnpm start
```

**Test it:**
```powershell
curl http://localhost:3000/api/health
```

---

This approach is much simpler and avoids all Docker build complexities!
