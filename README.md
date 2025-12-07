# Rick and Morty Character Search API

[![GraphQL](https://img.shields.io/badge/GraphQL-E10098?style=for-the-badge&logo=graphql&logoColor=white)](https://graphql.org/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

## Quick Links
- **[Quick Start Guide](QUICK_START.md)** - Get started in 5 minutes
- **[API Client Guide](API_CLIENT_GUIDE.md)** - Complete developer documentation
- **[GraphQL Schema Reference](GRAPHQL_SCHEMA_REFERENCE.md)** - Schema details and examples
- **[Interactive API Docs](http://localhost:4000/api-docs)** - Swagger UI documentation
- **[GraphQL Playground](http://localhost:4000/graphql)** - Interactive GraphQL IDE

## Project Overview
This project is a production-ready backend API that allows searching for Rick and Morty characters using GraphQL. The API integrates with the public Rick and Morty API, implements sophisticated caching with Redis, stores character data in PostgreSQL using Sequelize ORM, and includes comprehensive performance optimizations and monitoring.

## Technical Stack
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

## Divide and Conquer Strategy

### Phase 1: Project Setup & Foundation (Week 1)
**Objective**: Establish the basic project structure and core dependencies.

#### Tasks:
1. **Initialize Project**
   - [ ] Create package.json with basic dependencies
   - [ ] Set up TypeScript configuration (if using TypeScript)
   - [ ] Configure ESLint and Prettier
   - [ ] Create project directory structure

2. **Basic Express Server**
   - [ ] Set up Express.js server
   - [ ] Configure basic middleware (logging, CORS, body-parser)
   - [ ] Create health check endpoint

3. **GraphQL Setup**
   - [ ] Install Apollo Server
   - [ ] Set up GraphQL schema structure
   - [ ] Create basic GraphQL server integration

### Phase 2: Database & Data Layer (Week 2)
**Objective**: Implement database connectivity and data models.

#### Tasks:
1. **Database Configuration**
   - [ ] Set up database connection (PostgreSQL/MySQL)
   - [ ] Configure Sequelize ORM
   - [ ] Create database configuration files

2. **Data Models & Migrations**
   - [ ] Define Character model with fields:
     - id, name, status, species, type, gender, origin, location, image, episode, url, created
   - [ ] Create Sequelize migrations
   - [ ] Set up model associations if needed

3. **Database Population**
   - [ ] Create seed script for initial 15 characters
   - [ ] Implement data fetching from Rick and Morty API
   - [ ] Create database population logic

### Phase 3: GraphQL API Implementation (Week 3)
**Objective**: Build the core GraphQL API functionality.

#### Tasks:
1. **GraphQL Schema Design**
   - [ ] Define Character type with all fields
   - [ ] Create Query type with search functionality
   - [ ] Define input types for filtering

2. **Resolvers Implementation**
   - [ ] Create character search resolver
   - [ ] Implement filtering logic for:
     - Status (Alive, Dead, unknown)
     - Species (Human, Alien, etc.)
     - Gender (Male, Female, Genderless, unknown)
     - Name (partial match)
     - Origin (partial match)
   - [ ] Implement pagination support

3. **External API Integration**
   - [ ] Create service to fetch data from Rick and Morty GraphQL API
   - [ ] Implement error handling for external API calls
   - [ ] Create data transformation layer

### Phase 4: Caching Layer (Week 4)
**Objective**: Implement Redis caching for performance optimization.

#### Tasks:
1. **Redis Setup**
   - [ ] Install and configure Redis client
   - [ ] Create Redis connection manager
   - [ ] Implement connection error handling

2. **Caching Strategy**
   - [ ] Design cache key structure (e.g., `character:search:{filters_hash}`)
   - [ ] Implement cache invalidation logic
   - [ ] Set appropriate TTL (Time To Live) for cache entries

3. **Cache Integration**
   - [ ] Modify resolvers to check cache first
   - [ ] Implement cache-aside pattern
   - [ ] Add cache statistics logging

### Phase 5: Middleware & Monitoring (Week 5)
**Objective**: Add observability and request tracking.

#### Tasks:
1. **Request Logging Middleware**
   - [ ] Create middleware to log request information:
     - Timestamp
     - HTTP method and path
     - Request duration
     - Response status
     - GraphQL operation name (if applicable)
   - [ ] Implement log formatting
   - [ ] Add log rotation configuration

2. **Performance Monitoring**
   - [ ] (Optional) Implement method decorator for execution time logging
   - [ ] Add response time metrics
   - [ ] Create performance dashboard endpoints

### Phase 6: Advanced Features (Optional - Week 6)
**Objective**: Implement optional features for enhanced functionality.

#### Tasks:
1. **Cron Job for Data Updates**
   - [ ] Install node-cron
   - [ ] Create cron job that runs every 12 hours
   - [ ] Implement character data update logic
   - [ ] Add change detection mechanism
   - [ ] Create update logging

2. **Method Decorators**
   - [ ] (Optional) Implement TypeScript decorator for timing
   - [ ] Create reusable decorator pattern
   - [ ] Add configuration options

3. **Design Patterns**
   - [ ] (Optional) Apply Repository pattern for data access
   - [ ] Implement Service layer pattern
   - [ ] Use Factory pattern for cache strategies

### Phase 7: Testing & Quality Assurance (Week 7)
**Objective**: Ensure code quality and reliability.

#### Tasks:
1. **Unit Testing Setup**
   - [ ] Install Jest and testing dependencies
   - [ ] Configure test environment
   - [ ] Create test utilities and mocks

2. **Test Implementation**
   - [ ] Write unit tests for character search query
   - [ ] Test filtering logic
   - [ ] Test cache functionality
   - [ ] Test database operations
   - [ ] Test external API integration

3. **Integration Testing**
   - [ ] Create integration tests for GraphQL endpoints
   - [ ] Test database migrations
   - [ ] Test Redis connectivity
   - [ ] Test full request flow

4. **Code Quality**
   - [ ] Set up CI/CD pipeline
   - [ ] Configure code coverage reporting
   - [ ] Implement linting in CI

### Phase 8: Deployment & Documentation (Week 8)
**Objective**: Prepare for production deployment.

#### Tasks:
1. **Environment Configuration**
   - [ ] Create environment-specific configs (dev, test, prod)
   - [ ] Set up environment variables
   - [ ] Configure database connections for different environments

2. **Dockerization**
   - [ ] Create Dockerfile
   - [ ] Set up docker-compose for local development
   - [ ] Configure multi-stage builds

3. **Documentation**
   - [ ] Create API documentation
   - [ ] Add setup instructions
   - [ ] Create deployment guide
   - [ ] Add troubleshooting section

4. **Performance Optimization**
   - [ ] Implement query optimization
   - [ ] Add database indexing
   - [ ] Configure Redis memory management
   - [ ] Set up monitoring and alerts

## Testing Strategy

### Unit Tests
- **Character Service Tests**: Test business logic for character operations
- **Cache Service Tests**: Test Redis caching functionality
- **Database Tests**: Test Sequelize models and queries
- **API Client Tests**: Test Rick and Morty API integration
- **Middleware Tests**: Test request logging and timing

### Integration Tests
- **GraphQL Endpoint Tests**: Test complete GraphQL queries
- **Database Integration Tests**: Test with real database
- **Redis Integration Tests**: Test cache operations
- **External API Integration Tests**: Test Rick and Morty API calls

### E2E Tests
- **Full Flow Tests**: Test complete character search flow
- **Performance Tests**: Test response times under load
- **Cache Effectiveness Tests**: Test cache hit/miss ratios

### Test Coverage Goals
- **Minimum**: 80% code coverage
- **Critical Paths**: 100% coverage for core business logic
- **Integration Points**: Test all external integrations

## Project Structure
```
rick-and-morty-api/
├── src/
│   ├── config/          # Configuration files
│   ├── database/        # Database models and migrations
│   ├── graphql/         # GraphQL schemas and resolvers
│   ├── services/        # Business logic services
│   ├── middleware/      # Express middleware
│   ├── cache/          # Redis cache implementation
│   ├── jobs/           # Cron jobs and scheduled tasks
│   ├── utils/          # Utility functions
│   ├── types/          # TypeScript type definitions
│   └── app.ts          # Main application file
├── tests/
│   ├── unit/           # Unit tests
│   ├── integration/    # Integration tests
│   └── e2e/           # End-to-end tests
├── scripts/            # Build and deployment scripts
├── docker/             # Docker configuration
└── docs/              # Documentation
```

## Dependencies Checklist

### Core Dependencies
- [ ] express
- [ ] apollo/server
- [ ] graphql
- [ ] sequelize
- [ ] pg / mysql2 (database driver)
- [ ] redis
- [ ] ioredis (Redis client)
- [ ] dotenv (environment variables)

### Development Dependencies
- [ ] typescript (optional)
- [ ] @types/node
- [ ] @types/express
- [ ] ts-node
- [ ] jest
- [ ] supertest (for API testing)
- [ ] eslint
- [ ] prettier
- [ ] nodemon (for development)

### Optional Dependencies
- [ ] node-cron (for scheduled jobs)
- [ ] reflect-metadata (for decorators)
- [ ] winston (for advanced logging)
- [ ] helmet (security headers)
- [ ] compression (response compression)

## Success Criteria

### Functional Requirements
- [ ] GraphQL API with character search endpoint
- [ ] Filtering by status, species, gender, name, and origin
- [ ] Redis caching implemented
- [ ] Database storage with 15 initial characters
- [ ] Request logging middleware

### Non-Functional Requirements
- [ ] Response time < 500ms for cached requests
- [ ] Response time < 2s for uncached requests
- [ ] 99% uptime for API
- [ ] Proper error handling and logging
- [ ] Comprehensive test coverage

### Optional Goals
- [ ] Cron job for data updates
- [ ] Method execution time decorator
- [ ] Unit tests implemented
- [ ] TypeScript used
- [ ] Design patterns applied

## Risk Mitigation

### Technical Risks
1. **External API Dependency**: Implement circuit breaker pattern and fallback mechanisms
2. **Cache Invalidation**: Use TTL-based invalidation with manual override capability
3. **Database Performance**: Implement proper indexing and query optimization
4. **Memory Leaks**: Implement connection pooling and proper resource cleanup

### Project Risks
1. **Scope Creep**: Stick to core requirements first, then optional features
2. **Time Management**: Use the divide and conquer strategy with weekly milestones
3. **Dependency Issues**: Pin dependency versions and test upgrades thoroughly

## Monitoring & Maintenance

### Key Metrics to Monitor
- API response times
- Cache hit/miss ratios
- Database connection pool usage
- Error rates by endpoint
- External API call success rates

### Alerting
- High error rates (> 5%)
- Slow response times (> 2s)
- Cache effectiveness dropping (< 80% hit rate)
- Database connection issues

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL/MySQL database
- Redis server
- npm or yarn

### Installation
1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables
4. Run database migrations: `npm run migrate`
5. Seed the database: `npm run seed`
6. Start the server: `npm start`

### Development
- Run in development mode: `npm run dev`
- Run tests: `npm test`
- Run linting: `npm run lint`
- Build for production: `npm run build`

## Contributing
Please read CONTRIBUTING.md for details on our code of conduct and the process for submitting pull requests.

## License
This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments
- Rick and Morty API for providing character data
- Sequelize team for the excellent ORM
- Redis for the caching solution
- Apollo GraphQL for the server implementation