# Testing Strategy for Rick and Morty API

## Overview
This document outlines the comprehensive testing strategy for the Rick and Morty Character Search API. The strategy follows a multi-layered approach to ensure code quality, reliability, and performance.

## Testing Pyramid

### 1. Unit Tests (Foundation - 60% of tests)
**Purpose**: Test individual components in isolation

#### Components to Test:
- **Character Service**: Business logic for character operations
- **Cache Service**: Redis caching functionality
- **Database Models**: Sequelize models and validations
- **API Client**: Rick and Morty API integration
- **Middleware**: Request logging and timing
- **Utilities**: Helper functions and validators

#### Testing Tools:
- Jest for test runner and assertions
- ts-jest for TypeScript support
- jest-mock-extended for mocking

#### Example Test Structure:
```typescript
describe('CharacterService', () => {
  let characterService: CharacterService;
  let mockCache: jest.Mocked<CharacterCache>;
  let mockDatabase: jest.Mocked<DatabaseService>;

  beforeEach(() => {
    mockCache = mock<CharacterCache>();
    mockDatabase = mock<DatabaseService>();
    characterService = new CharacterService(mockCache, mockDatabase);
  });

  describe('searchCharacters', () => {
    it('should return cached results when available', async () => {
      const filters = { status: 'Alive' };
      const cachedResult = [{ id: 1, name: 'Rick', status: 'Alive' }];
      
      mockCache.get.mockResolvedValue(cachedResult);
      
      const result = await characterService.searchCharacters(filters);
      
      expect(mockCache.get).toHaveBeenCalledWith('character:search:status=Alive');
      expect(result).toEqual(cachedResult);
    });

    it('should fetch from database when cache miss', async () => {
      const filters = { status: 'Dead' };
      const dbResult = [{ id: 2, name: 'Morty', status: 'Dead' }];
      
      mockCache.get.mockResolvedValue(null);
      mockDatabase.findCharacters.mockResolvedValue(dbResult);
      mockCache.set.mockResolvedValue(undefined);
      
      const result = await characterService.searchCharacters(filters);
      
      expect(mockDatabase.findCharacters).toHaveBeenCalledWith(filters);
      expect(mockCache.set).toHaveBeenCalled();
      expect(result).toEqual(dbResult);
    });
  });
});
```

### 2. Integration Tests (Middle Layer - 30% of tests)
**Purpose**: Test interactions between components

#### Integration Points:
- **GraphQL Resolvers**: Test complete GraphQL query execution
- **Database Integration**: Test with real database (test instance)
- **Redis Integration**: Test cache operations with Redis
- **External API Integration**: Test Rick and Morty API calls
- **Middleware Chain**: Test request/response flow

#### Testing Approach:
- Use test database with migrations
- Mock external dependencies (Rick and Morty API)
- Test complete request/response cycles
- Verify data consistency across layers

#### Example Integration Test:
```typescript
describe('GraphQL Character Query Integration', () => {
  let testServer: ApolloServer;
  let testDatabase: Sequelize;

  beforeAll(async () => {
    // Setup test database
    testDatabase = new Sequelize('test_db', 'test', 'test', {
      dialect: 'postgres',
      logging: false,
    });
    
    // Run migrations
    await testDatabase.sync({ force: true });
    
    // Create test server with test dependencies
    testServer = createTestServer(testDatabase);
  });

  afterAll(async () => {
    await testDatabase.close();
  });

  it('should return characters with status filter', async () => {
    // Seed test data
    await Character.create({
      id: 1,
      name: 'Rick Sanchez',
      status: 'Alive',
      species: 'Human',
      gender: 'Male'
    });

    const query = `
      query SearchCharacters($filters: CharacterFilterInput) {
        characters(filters: $filters) {
          id
          name
          status
          species
          gender
        }
      }
    `;

    const variables = {
      filters: {
        status: 'Alive'
      }
    };

    const response = await testServer.executeOperation({
      query,
      variables
    });

    expect(response.errors).toBeUndefined();
    expect(response.data?.characters).toHaveLength(1);
    expect(response.data?.characters[0].name).toBe('Rick Sanchez');
  });
});
```

### 3. End-to-End Tests (Top Layer - 10% of tests)
**Purpose**: Test complete system functionality

#### E2E Test Scenarios:
- **Complete Character Search Flow**: API call → Cache check → Database → External API
- **Performance Testing**: Response times under load
- **Cache Effectiveness**: Hit/miss ratio testing
- **Error Handling**: Graceful degradation scenarios
- **Data Consistency**: Verify data integrity across systems

#### Tools for E2E Testing:
- Supertest for HTTP testing
- Artillery for load testing
- Custom scripts for cache testing

#### Example E2E Test:
```typescript
describe('Character Search E2E', () => {
  let app: Express;
  let redisClient: Redis;

  beforeAll(async () => {
    // Start application with test configuration
    app = await createApp({
      database: 'test_db',
      redis: 'redis://localhost:6379/1'
    });
    
    redisClient = new Redis('redis://localhost:6379/1');
    await redisClient.flushdb();
  });

  afterAll(async () => {
    await redisClient.quit();
  });

  it('should complete full search flow', async () => {
    // Clear cache
    await redisClient.del('character:search:status=Alive');
    
    // Make GraphQL request
    const response = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            characters(filters: { status: "Alive" }) {
              id
              name
              status
            }
          }
        `
      })
      .set('Content-Type', 'application/json');

    expect(response.status).toBe(200);
    expect(response.body.data.characters).toBeDefined();
    
    // Verify cache was populated
    const cached = await redisClient.get('character:search:status=Alive');
    expect(cached).not.toBeNull();
    
    // Second request should hit cache
    const cachedResponse = await request(app)
      .post('/graphql')
      .send({
        query: `
          query {
            characters(filters: { status: "Alive" }) {
              id
              name
            }
          }
        `
      });

    expect(cachedResponse.status).toBe(200);
  });
});
```

## Test Categories

### 1. Functional Tests
**Objective**: Verify requirements are met

#### Test Cases:
- Character search with all filter combinations
- Pagination functionality
- Cache behavior (hit/miss scenarios)
- Database population and updates
- Error handling for invalid inputs

### 2. Performance Tests
**Objective**: Ensure performance requirements are met

#### Test Scenarios:
- Response time for cached queries (< 500ms)
- Response time for uncached queries (< 2s)
- Cache hit ratio under load (> 80%)
- Database query performance
- Concurrent user handling

#### Load Testing:
```javascript
// Artillery load test configuration
config:
  target: 'http://localhost:3000'
  phases:
    - duration: 60
      arrivalRate: 10
      name: Warm up
    - duration: 120
      arrivalRate: 50
      name: Load test
    - duration: 60
      arrivalRate: 5
      name: Cool down

scenarios:
  - flow:
    - post:
        url: "/graphql"
        json:
          query: |
            query {
              characters(filters: { status: "Alive" }) {
                id
                name
                status
              }
            }
```

### 3. Reliability Tests
**Objective**: Ensure system stability

#### Test Scenarios:
- External API failure handling
- Database connection loss
- Redis connection issues
- Memory leak detection
- Long-running operation stability

### 4. Security Tests
**Objective**: Verify security measures

#### Test Cases:
- Input validation and sanitization
- SQL injection prevention
- Rate limiting effectiveness
- CORS configuration
- Error message security (no sensitive data leakage)

## Test Environment Setup

### Development Environment
```
Test Database: PostgreSQL test instance
Test Redis: Redis test instance (database 1)
Test Port: 3001 (to avoid conflicts)
Test Data: Mock Rick and Morty API responses
```

### CI/CD Pipeline
```yaml
# GitHub Actions example
name: Test Suite
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: test
          POSTGRES_DB: test_db
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run unit tests
        run: npm test:unit
      
      - name: Run integration tests
        run: npm test:integration
        env:
          DATABASE_URL: postgres://postgres:test@localhost:5432/test_db
          REDIS_URL: redis://localhost:6379/1
      
      - name: Generate coverage report
        run: npm run test:coverage
      
      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
```

## Test Data Management

### Mock Data Strategy
```typescript
// test/fixtures/characters.ts
export const mockCharacters = [
  {
    id: 1,
    name: 'Rick Sanchez',
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Male',
    origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
    location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
    image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
    episode: ['https://rickandmortyapi.com/api/episode/1'],
    url: 'https://rickandmortyapi.com/api/character/1',
    created: '2017-11-04T18:48:46.250Z'
  },
  // ... more mock characters
];

// test/fixtures/apiResponses.ts
export const mockRickAndMortyResponse = {
  data: {
    characters: {
      results: mockCharacters,
      info: {
        count: 826,
        pages: 42,
        next: 2,
        prev: null
      }
    }
  }
};
```

### Database Test Data
- Use separate test database
- Run migrations before each test suite
- Seed with controlled test data
- Clean up after tests

## Test Coverage Goals

### Minimum Coverage Requirements
```
Overall Code Coverage: 80%
Character Service: 90%
Cache Service: 85%
GraphQL Resolvers: 85%
Database Models: 80%
Middleware: 75%
Utilities: 85%
```

### Coverage Reporting
- Use Jest coverage reports
- Integrate with Codecov or Coveralls
- Set up coverage thresholds
- Fail builds on coverage regression

## Testing Best Practices

### 1. Test Isolation
- Each test should be independent
- Clean up test data after each test
- Use beforeEach/afterEach for setup/teardown
- Mock external dependencies

### 2. Meaningful Test Names
```typescript
// Good
it('should return cached characters when cache hit occurs')

// Better
it('should return characters from cache when search filters match cached key')

// Best
describe('Character search with status filter', () => {
  describe('when cache contains matching results', () => {
    it('should return cached data without database query')
  })
})
```

### 3. Arrange-Act-Assert Pattern
```typescript
it('should filter characters by species', () => {
  // Arrange
  const filters = { species: 'Human' };
  const expectedCharacters = mockCharacters.filter(c => c.species === 'Human');
  mockDatabase.findCharacters.mockResolvedValue(expectedCharacters);

  // Act
  const result = await characterService.searchCharacters(filters);

  // Assert
  expect(mockDatabase.findCharacters).toHaveBeenCalledWith(filters);
  expect(result).toEqual(expectedCharacters);
});
```

### 4. Edge Case Testing
- Empty result sets
- Invalid input parameters
- Network timeouts
- Database constraints violations
- Cache expiration scenarios

### 5. Performance Test Considerations
- Test with realistic data volumes
- Measure both average and percentile response times
- Test under concurrent load
- Monitor resource usage during tests

## Test Execution Strategy

### Development Workflow
```
1. Write test alongside implementation (TDD approach)
2. Run unit tests frequently during development
3. Run integration tests before commits
4. Run full test suite before pushing
```

### CI/CD Pipeline
```
On Pull Request:
1. Run unit tests
2. Run integration tests
3. Check code coverage
4. Run linting

On Merge to Main:
1. Run full test suite
2. Run performance tests
3. Deploy to staging
4. Run E2E tests in staging
```

### Manual Testing Checklist
```
✅ GraphQL queries work in playground
✅ Filtering by all criteria works
✅ Cache is being used appropriately
✅ Database is populated correctly
✅ Logging shows relevant information
✅ Error handling is graceful
✅ Performance meets requirements
```

## Monitoring Test Effectiveness

### Key Metrics
- **Test Execution Time**: Keep under 5 minutes for CI
- **Flaky Test Rate**: < 1% of tests
- **Code Coverage Trend**: Monitor for regressions
- **Bug Escape Rate**: Bugs found in production vs caught in tests

### Continuous Improvement
- Regularly review and update tests
- Remove redundant tests
- Add tests for bugs found in production
- Refactor tests for better maintainability

## Conclusion

This testing strategy provides a comprehensive approach to ensuring the quality and reliability of the Rick and Morty Character Search API. By implementing unit, integration, and end-to-end tests, we can catch issues early, maintain code quality, and ensure the system meets both functional and non-functional requirements.

The strategy emphasizes:
1. **Thorough coverage** of all critical paths
2. **Realistic testing** of integration points
3. **Performance validation** against requirements
4. **Continuous improvement** through metrics and monitoring

Following this strategy will result in a robust, reliable API that delivers excellent performance and meets all project requirements.