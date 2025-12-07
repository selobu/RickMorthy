# Rick and Morty Character Search API Documentation

## Overview

This API provides a GraphQL interface for searching and retrieving Rick and Morty characters with advanced filtering, caching, and database storage capabilities.

## Quick Links

- **GraphQL Playground**: `http://localhost:3000/graphql`
- **Swagger UI**: `http://localhost:3000/api-docs`
- **Health Check**: `http://localhost:3000/health`
- **OpenAPI Spec**: `http://localhost:3000/api-docs/json`

## Base URLs

- **Development**: `http://localhost:3000`
- **Production**: `https://api.rickmorty.example.com`

## Authentication

Currently, this API does not require authentication. All endpoints are publicly accessible.

## Rate Limiting

- **Default**: 100 requests per minute per IP
- **GraphQL**: Complex queries may have lower limits
- **Health Check**: Unlimited

## REST Endpoints

### Health Check

```http
GET /health
```

Returns the health status of the API service.

**Response Example:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "service": "rick-and-morty-api",
  "version": "1.0.0"
}
```

## GraphQL API

### Endpoint

```http
POST /graphql
Content-Type: application/json
```

### Schema

#### Types

##### Character
```graphql
type Character {
  id: ID!
  external_id: String!
  name: String!
  status: String!
  species: String!
  type: String
  gender: String!
  origin: Location
  location: Location
  image: String!
  episode: [String!]!
  url: String!
  created: String!
}

type Location {
  name: String!
  url: String!
}
```

##### CharacterResponse
```graphql
type CharacterResponse {
  characters: [Character!]!
  total: Int!
  page: Int!
  totalPages: Int!
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
}
```

##### CharacterFilterInput
```graphql
input CharacterFilterInput {
  name: String
  status: String
  species: String
  type: String
  gender: String
  page: Int = 1
  limit: Int = 20
}
```

### Queries

#### Search Characters

Search for Rick and Morty characters with optional filters.

```graphql
query SearchCharacters($filters: CharacterFilterInput) {
  characters(filters: $filters) {
    characters {
      id
      name
      status
      species
      gender
      image
      origin {
        name
      }
      location {
        name
      }
    }
    total
    page
    totalPages
    hasNextPage
    hasPreviousPage
  }
}
```

**Variables Example:**
```json
{
  "filters": {
    "name": "Rick",
    "status": "Alive",
    "species": "Human",
    "page": 1,
    "limit": 10
  }
}
```

**Response Example:**
```json
{
  "data": {
    "characters": {
      "characters": [
        {
          "id": "1",
          "name": "Rick Sanchez",
          "status": "Alive",
          "species": "Human",
          "gender": "Male",
          "image": "https://rickandmortyapi.com/api/character/avatar/1.jpeg",
          "origin": {
            "name": "Earth (C-137)"
          },
          "location": {
            "name": "Citadel of Ricks"
          }
        }
      ],
      "total": 1,
      "page": 1,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPreviousPage": false
    }
  }
}
```

#### Get Single Character

Get a single character by ID.

```graphql
query GetCharacter($id: ID!) {
  character(id: $id) {
    id
    name
    status
    species
    type
    gender
    origin {
      name
      url
    }
    location {
      name
      url
    }
    image
    episode
    url
    created
  }
}
```

**Variables Example:**
```json
{
  "id": "1"
}
```

### Filter Options

#### Status
- `Alive`
- `Dead`
- `unknown`

#### Gender
- `Male`
- `Female`
- `Genderless`
- `unknown`

#### Pagination
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

## Examples

### Example 1: Search for all alive human characters

```graphql
query {
  characters(filters: { status: "Alive", species: "Human" }) {
    characters {
      id
      name
      status
      species
      image
    }
    total
  }
}
```

### Example 2: Search for characters with name containing "Morty"

```graphql
query {
  characters(filters: { name: "Morty" }) {
    characters {
      id
      name
      status
      species
      gender
    }
    total
  }
}
```

### Example 3: Paginated search with all filters

```graphql
query {
  characters(filters: {
    name: "Rick",
    status: "Alive",
    species: "Human",
    gender: "Male",
    page: 2,
    limit: 5
  }) {
    characters {
      id
      name
      status
      species
      gender
      origin {
        name
      }
    }
    total
    page
    totalPages
    hasNextPage
    hasPreviousPage
  }
}
```

## Error Handling

### GraphQL Errors

GraphQL errors follow the standard GraphQL error format:

```json
{
  "errors": [
    {
      "message": "Cannot query field \"invalidField\" on type \"Character\".",
      "locations": [
        {
          "line": 2,
          "column": 3
        }
      ],
      "path": ["query"]
    }
  ]
}
```

### HTTP Errors

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 400 | Bad Request (invalid GraphQL query) |
| 500 | Internal Server Error |

## Caching Strategy

The API implements Redis caching with the following strategy:

### Cache Keys
- Character search: `character:search:{filters_hash}`
- Single character: `character:{id}`

### Cache Duration
- Search results: 5 minutes
- Individual characters: 10 minutes

### Cache Invalidation
- Automatic TTL expiration
- Manual invalidation on data updates

## Performance

### Response Times
- **Cached requests**: < 100ms
- **Uncached requests**: < 500ms
- **External API calls**: < 2s

### Rate Limits
- **GraphQL queries**: 100/minute
- **Health checks**: Unlimited

## Monitoring

### Health Metrics
- API response times
- Cache hit/miss ratios
- Database connection status
- External API availability

### Logging
- Request/response logging
- GraphQL query logging
- Error logging with stack traces
- Performance metrics

## Development

### Local Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd rick-and-morty-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start services with Docker**
   ```bash
   docker-compose up -d
   ```

5. **Run database migrations**
   ```bash
   npm run migrate
   ```

6. **Seed the database**
   ```bash
   npm run seed
   ```

7. **Start the server**
   ```bash
   npm run dev
   ```

### Testing

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests
npm run test:integration

# Run with coverage
npm run test:coverage
```

## Deployment

### Docker Deployment

```bash
# Build the image
docker build -t rick-morty-api .

# Run the container
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  -e REDIS_URL=redis://host:6379 \
  rick-morty-api
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `DATABASE_URL` | PostgreSQL connection URL | - |
| `REDIS_URL` | Redis connection URL | - |
| `RICKMORTY_API_URL` | External API URL | `https://rickandmortyapi.com/graphql` |
| `ENABLE_CRON_JOBS` | Enable scheduled jobs | `false` |
| `CACHE_TTL` | Cache duration in seconds | `300` |

## Troubleshooting

### Common Issues

1. **Database connection failed**
   - Check DATABASE_URL environment variable
   - Verify PostgreSQL is running
   - Check network connectivity

2. **Redis connection failed**
   - Check REDIS_URL environment variable
   - Verify Redis is running
   - Check Redis configuration

3. **GraphQL playground not loading**
   - Ensure `NODE_ENV` is not set to `production`
   - Check Apollo Server introspection is enabled

4. **Slow response times**
   - Check Redis cache hit ratio
   - Monitor external API response times
   - Check database query performance

### Debug Mode

Enable debug logging by setting:
```bash
DEBUG=app,graphql,cache,database
```

## Support

For issues and questions:
1. Check the [GitHub Issues](https://github.com/your-repo/issues)
2. Review the troubleshooting section above
3. Contact support@example.com

## Changelog

### v1.0.0 (2024-01-01)
- Initial release
- GraphQL character search API
- Redis caching implementation
- PostgreSQL database storage
- Health check endpoint
- Comprehensive documentation

## License

MIT License - see [LICENSE](LICENSE) file for details.