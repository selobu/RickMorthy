# Rick and Morty API - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. Prerequisites
- Node.js 18+ or Docker
- PostgreSQL (optional - Docker provides it)
- Redis (optional - Docker provides it)

### 2. Clone and Setup
```bash
# Clone the repository
git clone <repository-url>
cd RickMorthy

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

### 3. Start with Docker (Recommended)
```bash
# Start all services
docker-compose up

# Or run in background
docker-compose up -d
```

Services will be available at:
- **API**: http://localhost:4000
- **GraphQL**: http://localhost:4000/graphql
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379
- **Adminer (DB UI)**: http://localhost:8080
- **Redis Commander**: http://localhost:8081

### 4. Make Your First API Call

**Using curl:**
```bash
# Health check
curl http://localhost:4000/health

# GraphQL query
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { characters(filters: { limit: 3 }) { characters { id name status species } total } }"
  }'
```

**Using JavaScript:**
```javascript
const response = await fetch('http://localhost:4000/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `
      query {
        characters(filters: { name: "Rick", status: "Alive" }) {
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
    `
  })
});

const data = await response.json();
console.log(data.data.characters);
```

### 5. Explore the API

**Interactive Documentation:**
Open http://localhost:4000/api-docs in your browser for Swagger UI.

**GraphQL Playground:**
Visit http://localhost:4000/graphql to test queries interactively.

### 6. Common Queries

**Search characters:**
```graphql
query {
  characters(filters: { 
    name: "Morty", 
    status: "Alive",
    page: 1,
    limit: 10 
  }) {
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

**Get single character:**
```graphql
query {
  character(id: "1") {
    id
    name
    status
    species
    origin { name }
    location { name }
    image
  }
}
```

### 7. Environment Variables

Key variables in `.env`:
```bash
# Server
PORT=4000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/rick_and_morty_db

# Redis
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL=3600

# External API
RICK_AND_MORTY_API_URL=https://rickandmortyapi.com/graphql
```

### 8. Development Commands

```bash
# Start development server
npm run dev

# Run tests
npm test
npm run test:unit
npm run test:integration

# Build for production
npm run build

# Run migrations
npm run migrate

# Seed database
npm run seed

# Lint and format
npm run lint
npm run format
```

### 9. Testing the API

**Health endpoint:**
```bash
curl http://localhost:4000/health
# Should return: {"status":"healthy","timestamp":"...","service":"rick-and-morty-api","version":"1.0.0"}
```

**GraphQL with filters:**
```bash
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { characters(filters: { status: \"Alive\", species: \"Human\" }) { characters { name status species } total } }"
  }'
```

### 10. Next Steps

1. **Explore the full documentation**: Read `API_CLIENT_GUIDE.md`
2. **Check out examples**: See implementation examples in the guide
3. **Monitor the service**: Visit health and metrics endpoints
4. **Set up in production**: Review Docker and deployment configurations

---

**Need Help?**
- Check the health endpoint for service status
- Review logs: `docker-compose logs api`
- Visit interactive docs: http://localhost:4000/api-docs
- See full documentation in `API_CLIENT_GUIDE.md`

**Quick Links:**
- 🏠 **API**: http://localhost:4000
- 📚 **Docs**: http://localhost:4000/api-docs  
- 🎮 **GraphQL**: http://localhost:4000/graphql
- 🗄️ **Database UI**: http://localhost:8080
- 🔴 **Redis UI**: http://localhost:8081