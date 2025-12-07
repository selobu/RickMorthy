# Rick and Morty Character Search API - Client Developer Guide

## 📋 Overview

Welcome to the Rick and Morty Character Search API! This GraphQL API provides comprehensive character search functionality with caching, filtering, and pagination. This guide will help you integrate with our API effectively.

## 🚀 Quick Start

### Base URLs
- **Development**: `http://localhost:3000`
- **Production**: `https://api.rickmorty.example.com`

### Endpoints
- **GraphQL**: `/graphql` (POST)
- **Health Check**: `/health` (GET)
- **API Documentation**: `/api-docs` (GET)

### Authentication
Currently, the API does not require authentication for public endpoints. Rate limiting is applied to prevent abuse.

## 📚 GraphQL API Reference

### Schema Overview

```graphql
type Character {
  id: ID!
  external_id: Int!
  name: String!
  status: String!  # "Alive", "Dead", "unknown"
  species: String!
  type: String
  gender: String!  # "Male", "Female", "Genderless", "unknown"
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

input CharacterFilterInput {
  name: String
  status: String  # "Alive", "Dead", "unknown"
  species: String
  type: String
  gender: String  # "Male", "Female", "Genderless", "unknown"
  page: Int = 1
  limit: Int = 20
}

type CharacterResponse {
  characters: [Character!]!
  total: Int!
  page: Int!
  totalPages: Int!
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
}

type Query {
  # Search characters with filters
  characters(filters: CharacterFilterInput): CharacterResponse!
  
  # Get a single character by ID
  character(id: ID!): Character
}
```

## 🔍 Query Examples

### 1. Basic Character Search

```graphql
query {
  characters(filters: { limit: 5 }) {
    characters {
      id
      name
      status
      species
      image
    }
    total
    page
    totalPages
  }
}
```

### 2. Search with Filters

```graphql
query SearchCharacters($filters: CharacterFilterInput!) {
  characters(filters: $filters) {
    characters {
      id
      name
      status
      species
      gender
      origin {
        name
      }
      location {
        name
      }
      image
    }
    total
    page
    totalPages
    hasNextPage
    hasPreviousPage
  }
}
```

**Variables:**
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

### 3. Get Single Character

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

**Variables:**
```json
{
  "id": "1"
}
```

### 4. Advanced Filtering

```graphql
query AdvancedSearch($filters: CharacterFilterInput!) {
  characters(filters: $filters) {
    characters {
      id
      name
      status
      species
      gender
      type
    }
    total
  }
}
```

**Variables:**
```json
{
  "filters": {
    "status": "Dead",
    "gender": "Male",
    "species": "Human",
    "page": 2,
    "limit": 20
  }
}
```

## 💻 Client Implementation Examples

### JavaScript/TypeScript with Fetch

```javascript
const API_URL = 'http://localhost:3000/graphql';

async function searchCharacters(filters = {}) {
  const query = `
    query SearchCharacters($filters: CharacterFilterInput!) {
      characters(filters: $filters) {
        characters {
          id
          name
          status
          species
          image
        }
        total
        page
        totalPages
      }
    }
  `;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      variables: { filters },
    }),
  });

  const result = await response.json();
  
  if (result.errors) {
    throw new Error(`GraphQL Error: ${result.errors[0].message}`);
  }
  
  return result.data.characters;
}

// Usage
const characters = await searchCharacters({
  name: 'Morty',
  status: 'Alive',
  page: 1,
  limit: 10
});
```

### Using Apollo Client (React)

```typescript
import { ApolloClient, InMemoryCache, gql, useQuery } from '@apollo/client';

const client = new ApolloClient({
  uri: 'http://localhost:3000/graphql',
  cache: new InMemoryCache(),
});

const GET_CHARACTERS = gql`
  query GetCharacters($filters: CharacterFilterInput!) {
    characters(filters: $filters) {
      characters {
        id
        name
        status
        species
        image
      }
      total
      page
      totalPages
    }
  }
`;

function CharacterSearch({ filters }) {
  const { loading, error, data } = useQuery(GET_CHARACTERS, {
    variables: { filters },
  });

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Error: {error.message}</p>;

  return (
    <div>
      {data.characters.characters.map(character => (
        <div key={character.id}>
          <img src={character.image} alt={character.name} />
          <h3>{character.name}</h3>
          <p>{character.status} - {character.species}</p>
        </div>
      ))}
    </div>
  );
}
```

### Python with requests

```python
import requests
import json

API_URL = "http://localhost:3000/graphql"

def search_characters(name=None, status=None, species=None, page=1, limit=20):
    query = """
    query SearchCharacters($filters: CharacterFilterInput!) {
      characters(filters: $filters) {
        characters {
          id
          name
          status
          species
          image
        }
        total
        page
        totalPages
      }
    }
    """
    
    variables = {
        "filters": {
            "name": name,
            "status": status,
            "species": species,
            "page": page,
            "limit": limit
        }
    }
    
    response = requests.post(
        API_URL,
        json={"query": query, "variables": variables},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code == 200:
        data = response.json()
        if "errors" in data:
            raise Exception(f"GraphQL Error: {data['errors'][0]['message']}")
        return data["data"]["characters"]
    else:
        raise Exception(f"HTTP Error: {response.status_code}")

# Usage
result = search_characters(name="Rick", status="Alive", page=1, limit=10)
print(f"Found {result['total']} characters")
for character in result["characters"]:
    print(f"- {character['name']} ({character['status']})")
```

## ⚡ Performance Tips

### 1. Use Caching Effectively
- The API implements Redis caching with 5-minute TTL for search results
- Cache keys are based on filter combinations
- Subsequent identical requests will be served from cache

### 2. Pagination Best Practices
- Default limit is 20 characters per page
- Maximum limit is 100 characters per page
- Use `hasNextPage` and `hasPreviousPage` for navigation
- Implement infinite scroll or traditional pagination

### 3. Filter Optimization
- Combine filters for more specific results
- Use partial name matching with `name` filter
- Empty/null filters return all characters

## 🛡️ Error Handling

### Common Error Responses

```json
{
  "errors": [
    {
      "message": "Invalid filter value for status",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["characters"]
    }
  ]
}
```

### HTTP Status Codes
- `200`: Successful GraphQL query
- `400`: Invalid GraphQL syntax or variables
- `429`: Rate limit exceeded
- `500`: Internal server error

### Rate Limiting
- Default limit: 100 requests per minute per IP
- Headers included in response:
  - `X-RateLimit-Limit`: Maximum requests per minute
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Time when limit resets

## 📊 Monitoring and Health

### Health Check Endpoint
```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "service": "rick-and-morty-api",
  "version": "1.0.0"
}
```

### Performance Metrics
- Average response time: < 500ms for cached queries
- Average response time: < 2s for uncached queries
- Cache hit rate: > 80% under normal load

## 🔄 Data Synchronization

### External API Integration
- Data is synchronized from the official Rick and Morty API
- Sync occurs every 12 hours via cron job
- Change detection prevents unnecessary updates
- Manual sync can be triggered if needed

### Data Freshness
- `last_sync_at` field indicates when character was last updated
- Cache automatically invalidates on data updates
- Real-time updates for newly added characters

## 🧪 Testing Your Integration

### Example Test Suite

```javascript
// Using Jest for testing
describe('Rick and Morty API Integration', () => {
  test('should search characters with filters', async () => {
    const result = await searchCharacters({ name: 'Rick', limit: 5 });
    
    expect(result.characters).toBeInstanceOf(Array);
    expect(result.total).toBeGreaterThan(0);
    expect(result.page).toBe(1);
    expect(result.characters[0].name).toContain('Rick');
  });
  
  test('should handle pagination correctly', async () => {
    const page1 = await searchCharacters({ page: 1, limit: 10 });
    const page2 = await searchCharacters({ page: 2, limit: 10 });
    
    expect(page1.page).toBe(1);
    expect(page2.page).toBe(2);
    expect(page1.characters).not.toEqual(page2.characters);
  });
});
```

### Mock Responses for Testing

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
          "image": "https://rickandmortyapi.com/api/character/avatar/1.jpeg"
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

## 📈 Best Practices

### 1. Implement Retry Logic
```javascript
async function fetchWithRetry(query, variables, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fetchGraphQL(query, variables);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

### 2. Use Request Batching
- Combine multiple queries into a single request when possible
- Use GraphQL aliases for different filter combinations

### 3. Implement Client-Side Caching
- Cache responses locally when appropriate
- Use ETag or Last-Modified headers if implemented

### 4. Monitor Usage
- Track request counts and response times
- Set up alerts for error rate increases
- Monitor cache hit ratios

## 🔗 Related Resources

### Documentation
- **Interactive API Docs**: `http://localhost:3000/api-docs`
- **OpenAPI Spec**: `http://localhost:3000/api-docs/yaml`
- **GraphQL Playground**: `http://localhost:3000/graphql`

### Official Rick and Morty API
- [Rick and Morty API Documentation](https://rickandmortyapi.com/documentation)
- [GraphQL Endpoint](https://rickandmortyapi.com/graphql)

### Tools and Libraries
- [Apollo Client](https://www.apollographql.com/docs/react/) - React GraphQL client
- [GraphQL Code Generator](https://www.graphql-code-generator.com/) - Type-safe GraphQL
- [Insomnia](https://insomnia.rest/) - API testing tool
- [GraphQL Playground](https://github.com/graphql/graphql-playground) - IDE for GraphQL

## 🆘 Support and Troubleshooting

### Common Issues

1. **CORS Errors**
   - Ensure you're using the correct origin
   - Check CORS configuration if running locally

2. **Rate Limiting**
   - Implement exponential backoff
   - Cache responses client-side
   - Reduce request frequency

3. **Data Inconsistency**
   - Check `last_sync_at` timestamps
   - Force cache refresh if needed
   - Verify external API status

### Getting Help
- Check the health endpoint for service status
- Review error messages in GraphQL responses
- Monitor application logs if you have access
- Contact support for persistent issues

## 📝 Changelog

### Version 1.0.0
- Initial release with character search functionality
- GraphQL API with filtering and pagination
- Redis caching layer
- PostgreSQL database storage
- External API synchronization
- Comprehensive documentation

---

**Last Updated**: December 2025  
**API Version**: 1.0.0  
**Contact**: support@govativ.com