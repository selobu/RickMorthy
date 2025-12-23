# Development Environment Setup

This guide explains how to set up a local development environment where the API runs on your host machine but connects to databases running in Docker containers.

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ installed
- npm or yarn package manager

## Quick Start

### 1. Copy Environment File

```bash
cp .env.development.local .env
```

### 2. Start Development Databases

**Linux/Mac:**
```bash
chmod +x scripts/dev-db.sh
./scripts/dev-db.sh start
```

**Windows:**
```bash
scripts\dev-db.bat start
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Database Migrations

```bash
npm run migrate
```

### 5. Seed the Database

```bash
npm run seed
```

### 6. Start the API Locally

```bash
npm run dev
```

## Development Database Management

### Available Commands

| Command | Description | Example |
|---------|-------------|---------|
| `start` | Start databases | `./scripts/dev-db.sh start` |
| `stop` | Stop databases | `./scripts/dev-db.sh stop` |
| `restart` | Restart databases | `./scripts/dev-db.sh restart` |
| `status` | Show status | `./scripts/dev-db.sh status` |
| `logs` | Show logs | `./scripts/dev-db.sh logs` |
| `reset` | Reset databases (removes data) | `./scripts/dev-db.sh reset` |
| `psql` | Connect to PostgreSQL | `./scripts/dev-db.sh psql` |
| `redis-cli` | Connect to Redis | `./scripts/dev-db.sh redis-cli` |
| `migrate` | Run migrations | `./scripts/dev-db.sh migrate` |
| `seed` | Seed database | `./scripts/dev-db.sh seed` |

### Database Connection Details

When databases are running:

- **PostgreSQL**: `postgresql://rickmorty:rickmorty123@localhost:5432/rickmorty_db`
- **Redis**: `redis://:redis123@localhost:6379`
- **Adminer (DB UI)**: http://localhost:8080
- **Redis Commander**: http://localhost:8081

## Environment Configuration

### `.env.development.local`

This file contains development-specific environment variables:

```bash
# Server runs on port 4000
PORT=4000

# Database connections point to localhost (Docker containers)
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
REDIS_HOST=localhost
REDIS_PORT=6379

# Development-specific settings
LOG_LEVEL=debug
ENABLE_HOT_RELOAD=true
DEBUG=true
```

### Overriding Defaults

You can override any value in `.env.development.local` by creating a `.env` file:

```bash
# Copy the development template
cp .env.development.local .env

# Edit .env to customize values
# nano .env  # or use your favorite editor
```

## Development Workflow

### Typical Development Session

1. **Start databases:**
   ```bash
   ./scripts/dev-db.sh start
   ```

2. **Run migrations (if needed):**
   ```bash
   ./scripts/dev-db.sh migrate
   ```

3. **Start API in development mode:**
   ```bash
   npm run dev
   ```

4. **Make code changes** - the API will automatically restart

5. **Test API endpoints:**
   - GraphQL Playground: http://localhost:4000/graphql
   - Swagger UI: http://localhost:4000/api-docs

### Testing with Databases Running

Run tests with databases available:

```bash
# Unit tests (no database needed)
npm run test:unit

# Integration tests (requires databases)
./scripts/dev-db.sh start
npm run test:integration

# End-to-end tests (requires databases)
npm run test:e2e
```

## Troubleshooting

### Common Issues

#### 1. Port Already in Use
If you get port conflicts (5432, 6379, 4000), check what's using them:

```bash
# Linux/Mac
lsof -i :5432
lsof -i :6379
lsof -i :4000

# Windows
netstat -ano | findstr :5432
netstat -ano | findstr :6379
netstat -ano | findstr :4000
```

#### 2. Docker Containers Not Starting
Check Docker logs:

```bash
docker logs rickmorty-postgres-dev
docker logs rickmorty-redis-dev
```

#### 3. Database Connection Errors
Verify containers are running:

```bash
./scripts/dev-db.sh status
```

Test connections manually:

```bash
# Test PostgreSQL
docker exec rickmorty-postgres-dev pg_isready -U rickmorty

# Test Redis
docker exec rickmorty-redis-dev redis-cli -a redis123 ping
```

#### 4. Migration Issues
Reset databases and start fresh:

```bash
./scripts/dev-db.sh reset
./scripts/dev-db.sh migrate
./scripts/dev-db.sh seed
```

## Development Tools

### Database Management UIs

1. **Adminer** - PostgreSQL web interface
   - URL: http://localhost:8080
   - Server: `postgres`
   - Username: `rickmorty`
   - Password: `rickmorty123`
   - Database: `rickmorty_db`

2. **Redis Commander** - Redis web interface
   - URL: http://localhost:8081
   - Connection: `localhost:6379`
   - Password: `redis123`

### Command Line Tools

Access databases directly:

```bash
# PostgreSQL shell
./scripts/dev-db.sh psql

# Redis CLI
./scripts/dev-db.sh redis-cli
```

## Performance Tips

### Development Database Configuration

The development databases are configured for better performance:

- **PostgreSQL**: Increased connections and buffers
- **Redis**: Memory limits and persistence settings

### Hot Reload

The development server uses nodemon for automatic restart on file changes. Make sure `ENABLE_HOT_RELOAD=true` in your environment.

### Debug Logging

Set `LOG_LEVEL=debug` in `.env` to see detailed logs for troubleshooting.

## Next Steps

Once your development environment is set up:

1. Explore the API documentation at http://localhost:4000/api-docs
2. Try GraphQL queries at http://localhost:4000/graphql
3. Check out the test suite: `npm test`
4. Review the project structure in `README.md`