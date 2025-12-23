# Rick and Morty API - Project Overview

## 📋 Project Summary

This is a production-ready GraphQL API for searching Rick and Morty characters. The project integrates with the public Rick and Morty API, implements sophisticated caching with Redis, stores character data in PostgreSQL using Sequelize ORM, and includes comprehensive performance optimizations and monitoring.

## 🏗️ Architecture Overview

### Technology Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **API**: GraphQL (Apollo Server 4)
- **Database**: PostgreSQL with Sequelize ORM
- **Caching**: Redis with ioredis client
- **Language**: TypeScript
- **Testing**: Jest with comprehensive test suite
- **Containerization**: Docker with multi-stage builds
- **Documentation**: OpenAPI/Swagger with interactive UI
- **Monitoring**: Winston logging with performance tracking

### Key Features
1. **GraphQL API** with Apollo Server 4
2. **Redis caching** for performance optimization
3. **PostgreSQL database** with Sequelize ORM
4. **TypeScript** for type safety
5. **Docker** multi-stage builds for production and development
6. **Comprehensive testing** with Jest
7. **API documentation** with Swagger UI
8. **Health checks** and monitoring
9. **Rate limiting** and security middleware
10. **Cron jobs** for scheduled tasks

## 📁 Project Structure

```
RickMorthy/
├── 📁 src/                    # Source code
│   ├── 📁 __tests__/         # Test files
│   ├── 📁 cache/             # Redis caching layer
│   ├── 📁 config/            # Configuration management
│   ├── 📁 database/          # Database models and migrations
│   ├── 📁 decorators/        # Custom decorators
│   ├── 📁 docs/              # API documentation
│   ├── 📁 graphql/           # GraphQL schema and resolvers
│   ├── 📁 jobs/              # Scheduled jobs/cron tasks
│   ├── 📁 middleware/        # Express middleware
│   ├── 📁 services/          # Business logic services
│   ├── 📁 types/             # TypeScript type definitions
│   ├── 📁 utils/             # Utility functions
│   └── app.ts               # Main application entry point
├── 📁 scripts/               # Build and utility scripts
├── 📁 init-db/              # Database initialization scripts
├── 📁 logs/                 # Application logs
├── 📄 .env.example          # Environment variables template
├── 📄 .env.development.local # Local development environment
├── 📄 docker-compose.yml    # Full stack Docker Compose
├── 📄 docker-compose.dev-db.yml # Development databases only
├── 📄 Dockerfile            # Multi-stage Docker build
├── 📄 package.json          # Dependencies and scripts
├── 📄 tsconfig.json         # TypeScript configuration
└── 📄 README.md             # Project documentation
```

## 🔧 Development Environment Setup

### New Development Setup (Local API + Docker Databases)

We've created a new development environment where:
- **API runs locally** on your host machine
- **Databases run in Docker containers** (PostgreSQL + Redis)

#### Quick Start Commands:

1. **Setup development environment:**
   ```bash
   # Linux/Mac
   chmod +x scripts/setup-dev.sh
   ./scripts/setup-dev.sh
   
   # Windows
   scripts\setup-dev.bat
   ```

2. **Start development databases:**
   ```bash
   # Linux/Mac
   ./scripts/dev-db.sh start
   
   # Windows
   scripts\dev-db.bat start
   ```

3. **Install dependencies and start API:**
   ```bash
   npm install
   npm run dev
   ```

#### Development Database Management:

| Command | Description |
|---------|-------------|
| `./scripts/dev-db.sh start` | Start PostgreSQL and Redis |
| `./scripts/dev-db.sh stop` | Stop databases |
| `./scripts/dev-db.sh status` | Check database status |
| `./scripts/dev-db.sh logs` | View database logs |
| `./scripts/dev-db.sh psql` | Connect to PostgreSQL |
| `./scripts/dev-db.sh redis-cli` | Connect to Redis |
| `./scripts/dev-db.sh migrate` | Run database migrations |
| `./scripts/dev-db.sh seed` | Seed the database |

### Connection Details (Development)

- **API**: http://localhost:4000
- **GraphQL Playground**: http://localhost:4000/graphql
- **Swagger UI**: http://localhost:4000/api-docs
- **PostgreSQL**: `postgresql://rickmorty:rickmorty123@localhost:5432/rickmorty_db`
- **Redis**: `redis://:redis123@localhost:6379`
- **Adminer (DB UI)**: http://localhost:8080
- **Redis Commander**: http://localhost:8081

## 📊 Key Components

### 1. Database Layer (`src/database/`)
- **Models**: Character data models with Sequelize
- **Migrations**: Database schema migrations
- **Connection**: PostgreSQL connection management
- **Seed**: Initial data population from Rick and Morty API

### 2. GraphQL Layer (`src/graphql/`)
- **Schema**: GraphQL type definitions
- **Resolvers**: Query and mutation resolvers
- **Context**: GraphQL request context
- **Server**: Apollo Server configuration

### 3. Caching Layer (`src/cache/`)
- **Redis client**: Connection and configuration
- **Cache strategies**: Cache-aside pattern implementation
- **Cache invalidation**: TTL-based cache management

### 4. Services (`src/services/`)
- **Character service**: Business logic for character operations
- **RickMorty API service**: Integration with external API

### 5. Middleware (`src/middleware/`)
- **Error handling**: Centralized error management
- **Logging**: Winston-based structured logging
- **Rate limiting**: API request rate limiting
- **Security**: Helmet.js security headers

## 🚀 Available Scripts

### Development
```bash
npm run dev              # Start development server with hot reload
npm run dev:docker       # Development with Docker (legacy)
npm run type-check       # TypeScript type checking
npm run lint             # ESLint code analysis
npm run format           # Prettier code formatting
```

### Database Operations
```bash
npm run migrate          # Run database migrations
npm run seed             # Seed database with initial data
```

### Testing
```bash
npm test                 # Run all tests
npm run test:unit        # Run unit tests only
npm run test:integration # Run integration tests
npm run test:e2e         # Run end-to-end tests
npm run test:coverage    # Run tests with coverage report
```

### Build & Documentation
```bash
npm run build            # Build TypeScript to JavaScript
npm run generate         # Generate GraphQL types
npm run docs:generate    # Generate OpenAPI documentation
```

## 🐳 Docker Setup

### Full Stack (Production-like)
```bash
docker-compose up -d     # Start all services (API + DBs)
```

### Development Databases Only
```bash
docker-compose -f docker-compose.dev-db.yml up -d
```

### Docker Images
- **PostgreSQL**: `postgres:15-alpine`
- **Redis**: `redis:8.4.0-alpine3.22`
- **Node.js**: Multi-stage build (development & production)

## 🔐 Environment Configuration

### Key Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment (development/production) | `development` |
| `PORT` | API server port | `4000` |
| `DATABASE_URL` | PostgreSQL connection URL | - |
| `REDIS_URL` | Redis connection URL | - |
| `RICK_AND_MORTY_API_URL` | External API URL | `https://rickandmortyapi.com/graphql` |
| `LOG_LEVEL` | Logging level | `info` |
| `API_RATE_LIMIT` | Requests per minute | `100` |

### Environment Files
1. `.env.example` - Template with all possible variables
2. `.env.development.local` - Local development defaults
3. `.env` - Actual environment (copy from template)

## 🧪 Testing Strategy

### Test Types
1. **Unit Tests**: Isolated function testing
2. **Integration Tests**: Database and external service integration
3. **E2E Tests**: Full API endpoint testing
4. **Performance Tests**: Load and stress testing

### Test Structure
```
src/__tests__/
├── unit/           # Unit tests
├── integration/    # Integration tests
├── e2e/           # End-to-end tests
└── setup.ts       # Test setup and teardown
```

## 📈 Monitoring & Observability

### Built-in Monitoring
- **Health checks**: `/health` endpoint
- **Structured logging**: Winston with multiple transports
- **Performance tracking**: Request timing decorators
- **Error tracking**: Centralized error handling

### External Integration
- **Redis monitoring**: Redis Commander UI
- **Database monitoring**: Adminer UI
- **API documentation**: Swagger UI
- **GraphQL exploration**: GraphQL Playground

## 🔄 Development Workflow

### Typical Development Flow
1. **Setup**: Run `./scripts/setup-dev.sh`
2. **Start**: `./scripts/dev-db.sh start` + `npm run dev`
3. **Develop**: Make code changes (hot reload enabled)
4. **Test**: Run `npm test` or specific test suites
5. **Build**: `npm run build` for production
6. **Deploy**: Use Docker Compose or container registry

### Code Quality
- **TypeScript**: Static type checking
- **ESLint**: Code style enforcement
- **Prettier**: Code formatting
- **Jest**: Test coverage requirements

## 🚨 Troubleshooting Guide

### Common Issues

#### 1. Port Conflicts
```bash
# Check what's using ports
lsof -i :5432  # PostgreSQL
lsof -i :6379  # Redis
lsof -i :4000  # API
```

#### 2. Database Connection Issues
```bash
# Test PostgreSQL connection
docker exec rickmorty-postgres-dev pg_isready -U rickmorty

# Test Redis connection
docker exec rickmorty-redis-dev redis-cli -a redis123 ping
```

#### 3. Migration Problems
```bash
# Reset and start fresh
./scripts/dev-db.sh reset
./scripts/dev-db.sh migrate
./scripts/dev-db.sh seed
```

#### 4. Dependency Issues
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

## 📚 Documentation Resources

### Project Documentation
- `README.md` - Main project documentation
- `DEVELOPMENT_SETUP.md` - Development environment guide
- `QUICK_START.md` - Quick start instructions
- `API_CLIENT_GUIDE.md` - API usage guide
- `GRAPHQL_SCHEMA_REFERENCE.md` - GraphQL schema reference
- `TESTING_STRATEGY.md` - Testing approach and guidelines

### Generated Documentation
- **Swagger UI**: http://localhost:4000/api-docs
- **GraphQL Playground**: http://localhost:4000/graphql
- **OpenAPI Spec**: `src/docs/openapi.yaml`

## 🎯 Project Status & Roadmap

### Current Status
✅ **Completed**:
- Basic GraphQL API implementation
- PostgreSQL database integration
- Redis caching layer
- Docker containerization
- Comprehensive test suite
- API documentation
- Development environment setup

🔄 **In Progress**:
- Enhanced API documentation generation
- Performance optimizations
- Additional GraphQL queries/mutations

📋 **Planned**:
- Authentication & authorization
- Advanced search capabilities
- Real-time updates with WebSockets
- Monitoring dashboard
- CI/CD pipeline

### Recent Improvements
1. **New development environment** with local API + Docker databases
2. **Enhanced documentation** with detailed setup guides
3. **Improved scripts** for database management
4. **Better environment variable management**

## 🤝 Contributing

### Development Guidelines
1. Follow TypeScript best practices
2. Write tests for new features
3. Update documentation as needed
4. Use conventional commit messages
5. Run tests before submitting changes

### Code Style
- **Indentation**: 2 spaces
- **Quotes**: Single quotes for JS/TS
- **Semicolons**: Always use
- **Line length**: 100 characters max
- **Import order**: External → Internal

## 📞 Support & Resources

### Useful Commands
```bash
# View all available scripts
npm run

# Check TypeScript errors
npm run type-check

# Generate API documentation
npm run docs:generate

# Run specific test file
npm test -- src/__tests__/unit/character.service.test.ts
```

### Debugging Tips
1. Set `LOG_LEVEL=debug` in `.env` for detailed logs
2. Use `DEBUG=true` for additional debug information
3. Check Docker logs: `./scripts/dev-db.sh logs`
4. Monitor API requests in real-time

---

*Last Updated: December 2024*  
*Project Version: 1.0.0*  
*Maintainer: Development Team*