# Deployment Guide

## 🚀 Quick Start

### Prerequisites
- Docker Desktop or Docker Engine
- Docker Compose

### Deploy in 3 Steps

```bash
# 1. Configure environment
cp .env.docker .env
# Edit .env and set secure passwords

# 2. Build and start
docker-compose up -d

# 3. Check health
curl http://localhost:3000/api/health
```

**Your automation platform is now running!**

---

## 📦 Services

Once deployed, you'll have:

- **API Server** - `http://localhost:3000`
- **PostgreSQL** - `localhost:5432`
- **Redis** - `localhost:6379`
- **2x Workers** - Background job processors

---

## 🔧 Configuration

### Environment Variables

Edit `.env` before deployment:

```bash
# Security (REQUIRED - CHANGE THESE!)
JWT_SECRET=your_very_long_secret_key_here
ENCRYPTION_KEY=exactly_32_characters_needed!!

# Database
DB_PASSWORD=strong_password_here
DB_NAME=automation_platform
DB_USER=admin

# CORS (production)
CORS_ORIGIN=https://yourdomain.com
```

---

## 📊 Management Commands

### Start Services
```bash
docker-compose up -d
```

### Stop Services
```bash
docker-compose down
```

### View Logs
```bash
# All services
docker-compose logs -f

# API only
docker-compose logs -f api

# Workers only
docker-compose logs -f worker
```

### Scale Workers
```bash
docker-compose up -d --scale worker=5
```

### Restart Services
```bash
docker-compose restart api worker
```

### Check Status
```bash
docker-compose ps
```

---

## 🗄️ Database Management

### Access Database
```bash
docker-compose exec postgres psql -U admin -d automation_platform
```

### Backup Database
```bash
docker-compose exec postgres pg_dump -U admin automation_platform > backup.sql
```

### Restore Database
```bash
cat backup.sql | docker-compose exec -T postgres psql -U admin -d automation_platform
```

### Reset Database
```bash
docker-compose down -v  # WARNING: Deletes all data!
docker-compose up -d
```

---

## 🔍 Monitoring

### Health Checks

```bash
# API health
curl http://localhost:3000/api/health

# Redis
docker-compose exec redis redis-cli ping

# PostgreSQL
docker-compose exec postgres pg_isready -U admin
```

### Queue Stats

```bash
curl http://localhost:3000/api/executions/stats
```

### Container Stats

```bash
docker stats
```

---

## 🐛 Troubleshooting

### API won't start

```bash
# Check logs
docker-compose logs api

# Common issues:
# 1. Database not ready - wait 30s and retry
# 2. Port 3000 in use - change PORT in .env
# 3. Invalid encryption key - must be 32+ chars
```

### Worker crashes

```bash
# Check logs
docker-compose logs worker

# Restart workers
docker-compose restart worker
```

### Database connection errors

```bash
# Verify database is healthy
docker-compose ps postgres

# Check credentials in .env
# Ensure DB_HOST=postgres (not localhost)
```

### Out of memory

```bash
# Check memory usage
docker stats

# Increase Docker memory limit in Docker Desktop
# Reduce worker replicas: --scale worker=1
```

---

## 🚢 Production Deployment

### Security Checklist

- [ ] Change all default passwords
- [ ] Use strong JWT_SECRET (64+ chars)
- [ ] Use strong ENCRYPTION_KEY (32+ chars)
- [ ] Set specific CORS_ORIGIN
- [ ] Enable HTTPS (reverse proxy)
- [ ] Regular database backups
- [ ] Monitor disk usage
- [ ] Set resource limits

### Recommended Setup

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  api:
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
```

### Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name automation.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## 📈 Scaling

### Horizontal Scaling

```bash
# Scale workers
docker-compose up -d --scale worker=10

# Multiple API instances (needs load balancer)
docker-compose up -d --scale api=3
```

### Vertical Scaling

```yaml
# Increase resources
services:
  api:
    deploy:
      resources:
        limits:
          memory: 2G
```

---

## 🔄 Updates

### Update to Latest Version

```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Zero-Downtime Update

```bash
# Start new version alongside old
docker-compose up -d --scale api=2 --no-recreate

# Stop old version
docker stop automation-api

# Remove old container
docker rm automation-api
```

---

## 💾 Data Persistence

Volumes store data persistently:

- `postgres_data` - Database
- `redis_data` - Cache & queue

**To completely wipe all data:**
```bash
docker-compose down -v
```

---

## 🧪 Development Mode

```bash
# Use development compose file
docker-compose -f docker-compose.dev.yml up

# With hot reload (requires source mount)
# Add to docker-compose.dev.yml:
volumes:
  - ./packages:/app/packages
```

---

## 📞 Support

**Check logs first:**
```bash
docker-compose logs -f
```

**Common URLs:**
- Health: `http://localhost:3000/api/health`
- Workflows: `http://localhost:3000/api/workflows`
- Executions: `http://localhost:3000/api/executions`

---

## ✅ Validation Checklist

After deployment, verify:

```bash
# 1. All services running
docker-compose ps

# 2. Health check passes
curl http://localhost:3000/api/health

# 3. Create workflow
curl -X POST http://localhost:3000/api/workflows \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","nodes":[],"connections":[]}'

# 4. Check workers are processing
docker-compose logs worker | grep "ready"
```

---

**Your automation platform is production-ready!** 🎉
