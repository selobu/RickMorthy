# Development Quick Reference

## 🚀 One-Line Setup

```bash
# Linux/Mac
chmod +x scripts/setup-dev.sh && ./scripts/setup-dev.sh

# Windows
scripts\setup-dev.bat
```

## 📋 Essential Commands

### Start Everything
```bash
./scripts/dev-db.sh start  # Start databases
npm run dev                # Start API
```

### Stop Everything
```bash
./scripts/dev-db.sh stop   # Stop databases
# Ctrl+C in API terminal    # Stop API
```

### Database Management
```bash
./scripts/dev-db.sh start      # Start databases
./scripts/dev-db.sh stop       # Stop databases
./scripts/dev-db.sh restart    # Restart databases
./scripts/dev-db.sh status     # Check status
./scripts/dev-db.sh logs       # View logs
./scripts/dev-db.sh reset      # Reset (delete data)
```

### Development
```bash
npm run dev        # Start API with hot reload
npm test           # Run all tests
npm run build      # Build for production
npm run lint       # Check code style
npm run format     # Format code
```

### Database Operations
```bash
./scripts/dev-db.sh migrate    # Run migrations
./scripts/dev-db.sh seed       # Seed database
./scripts/dev-db.sh psql       # Connect to PostgreSQL
./scripts/dev-db.sh redis-cli  # Connect to Redis
```

## 🌐 Access URLs

| Service | URL | Credentials |
|---------|-----|-------------|
| **API** | http://localhost:4000 | - |
| **GraphQL Playground** | http://localhost:4000/graphql | - |
| **Swagger UI** | http://localhost:4000/api-docs | - |
| **Adminer (DB UI)** | http://localhost:8080 | User: `rickmorty`<br>Pass: `rickmorty123`<br>DB: `rickmorty_db` |
| **Redis Commander** | http://localhost:8081 | Pass: `redis123` |

## 🔧 Environment Variables

### Quick Setup
```bash
cp .env.development.local .env
```

### Key Variables for Development
```bash
# In .env file
PORT=4000
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
REDIS_HOST=localhost
REDIS_PORT=6379
LOG_LEVEL=debug
ENABLE_HOT_RELOAD=true
```

## 🐳 Docker Commands

### Development Databases Only
```bash
docker-compose -f docker-compose.dev-db.yml up -d
docker-compose -f docker-compose.dev-db.yml down
```

### Full Stack (Legacy)
```bash
docker-compose up -d      # Start all services
docker-compose down       # Stop all services
docker-compose logs -f    # View logs
```

## 🧪 Testing

### Run Tests
```bash
npm test                 # All tests
npm run test:unit        # Unit tests only
npm run test:integration # Integration tests
npm run test:e2e         # End-to-end tests
npm run test:coverage    # Tests with coverage
```

### Test with Databases
```bash
./scripts/dev-db.sh start      # Start databases first
npm run test:integration       # Run integration tests
npm run test:e2e              # Run E2E tests
```

## 🔍 Debugging Tips

### Check Database Connections
```bash
# Test PostgreSQL
docker exec rickmorty-postgres-dev pg_isready -U rickmorty

# Test Redis
docker exec rickmorty-redis-dev redis-cli -a redis123 ping
```

### View Logs
```bash
./scripts/dev-db.sh logs          # Database logs
npm run dev                       # API logs (in terminal)
```

### Reset Everything
```bash
./scripts/dev-db.sh reset    # Reset databases
rm -rf node_modules && npm install  # Reinstall dependencies
```

## 📁 Project Structure Quick Reference

```
src/
├── app.ts                    # Main app entry
├── database/                 # DB models & migrations
├── graphql/                  # GraphQL schema & resolvers
├── cache/                    # Redis caching
├── services/                 # Business logic
├── middleware/               # Express middleware
└── __tests__/               # Test files
```

## ⚡ Common Workflows

### Start New Development Session
```bash
./scripts/dev-db.sh start    # Start databases
npm run dev                  # Start API
# Make code changes...       # Hot reload will restart
```

### Test Changes
```bash
npm test                     # Run tests
npm run type-check           # Check TypeScript
npm run lint                 # Check code style
```

### Prepare for Commit
```bash
npm run lint:fix            # Fix code style
npm run format              # Format code
npm test                    # Run tests
npm run type-check          # Type check
```

## 🚨 Troubleshooting Quick Fixes

### Port Already in Use
```bash
# Find process using port
lsof -i :4000    # API port
lsof -i :5432    # PostgreSQL
lsof -i :6379    # Redis

# Kill process (Linux/Mac)
kill -9 <PID>
```

### Docker Issues
```bash
# Restart Docker
sudo systemctl restart docker  # Linux
# or restart Docker Desktop    # Mac/Windows

# Remove all containers
docker-compose -f docker-compose.dev-db.yml down -v
```

### Node.js Issues
```bash
# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 📞 Quick Help

### Check Scripts Available
```bash
npm run                     # List all npm scripts
./scripts/dev-db.sh help    # Database script help
```

### View Current Configuration
```bash
./scripts/dev-db.sh status  # Database status
docker ps                   # Running containers
```

### Get Connection Strings
```bash
# PostgreSQL
echo "postgresql://rickmorty:rickmorty123@localhost:5432/rickmorty_db"

# Redis
echo "redis://:redis123@localhost:6379"
```

---

**Remember**: For detailed documentation, check:
- `DEVELOPMENT_SETUP.md` - Complete setup guide
- `PROJECT_OVERVIEW.md` - Full project documentation
- `README.md` - Main project README