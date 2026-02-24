# Multi-stage Dockerfile for automation platform - Simplified
# Builds only core API server

# Stage 1: Build
FROM node:18-alpine AS builder

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@10.22.0

# Copy root package files
COPY package.json pnpm-workspace.yaml ./

# Copy only necessary package.json files
COPY packages/api-server/package.json ./packages/api-server/

# Create minimal pnpm-lock if missing
RUN cd packages/api-server && pnpm install --no-frozen-lockfile

# Copy source code
COPY packages/api-server ./packages/api-server

# Build TypeScript
RUN cd packages/api-server && pnpm run build

# Stage 2: Production
FROM node:18-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@10.22.0

# Copy package files
COPY package.json pnpm-workspace.yaml ./
COPY packages/api-server/package.json ./packages/api-server/

# Install production dependencies
RUN cd packages/api-server && pnpm install --prod --no-frozen-lockfile

# Copy built files from builder
COPY --from=builder /app/packages/api-server/dist ./packages/api-server/dist

# Expose API port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start server
CMD ["node", "packages/api-server/dist/index.js"]
