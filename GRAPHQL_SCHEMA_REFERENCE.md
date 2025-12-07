# GraphQL Schema Reference

## 📋 Complete Schema Definition

```graphql
"""
Rick and Morty Character Search API
Version: 1.0.0
"""
type Query {
  """
  Search for characters with various filters
  
  Example:
  ```graphql
  query {
    characters(filters: { name: "Rick", status: "Alive" }) {
      characters {
        id
        name
        status
      }
      total
    }
  }
  ```
  """
  characters(filters: CharacterFilterInput): CharacterResponse!
  
  """
  Get a single character by ID
  
  Example:
  ```graphql
  query {
    character(id: "1") {
      id
      name
      status
      species
    }
  }
  ```
  """
  character(id: ID!): Character
}

"""
A character from the Rick and Morty universe
"""
type Character {
  """Internal database ID (UUID)"""
  id: ID!
  
  """Original Rick and Morty API ID"""
  external_id: Int!
  
  """Character name"""
  name: String!
  
  """Character status"""
  status: CharacterStatus!
  
  """Character species"""
  species: String!
  
  """Character type/subspecies"""
  type: String
  
  """Character gender"""
  gender: CharacterGender!
  
  """Character's origin location"""
  origin: Location
  
  """Character's current location"""
  location: Location
  
  """Character image URL"""
  image: String!
  
  """List of episode URLs where character appears"""
  episode: [String!]!
  
  """Original API URL"""
  url: String!
  
  """Creation timestamp in the original API"""
  created: String!
}

"""
Location information
"""
type Location {
  """Location name"""
  name: String!
  
  """Location API URL"""
  url: String!
}

"""
Character search filters
"""
input CharacterFilterInput {
  """Filter by character name (case-insensitive partial match)"""
  name: String
  
  """Filter by character status"""
  status: CharacterStatus
  
  """Filter by character species"""
  species: String
  
  """Filter by character type/subspecies"""
  type: String
  
  """Filter by character gender"""
  gender: CharacterGender
  
  """
  Page number for pagination
  
  Default: 1
  Minimum: 1
  """
  page: Int = 1
  
  """
  Number of items per page
  
  Default: 20
  Minimum: 1
  Maximum: 100
  """
  limit: Int = 20
}

"""
Character search response with pagination
"""
type CharacterResponse {
  """List of characters matching filters"""
  characters: [Character!]!
  
  """Total number of characters matching filters"""
  total: Int!
  
  """Current page number"""
  page: Int!
  
  """Total number of pages"""
  totalPages: Int!
  
  """Whether there are more pages after this one"""
  hasNextPage: Boolean!
  
  """Whether there are pages before this one"""
  hasPreviousPage: Boolean!
}

"""
Character status enumeration
"""
enum CharacterStatus {
  """Character is alive"""
  Alive
  
  """Character is dead"""
  Dead
  
  """Character status is unknown"""
  unknown
}

"""
Character gender enumeration
"""
enum CharacterGender {
  """Male character"""
  Male
  
  """Female character"""
  Female
  
  """Genderless character"""
  Genderless
  
  """Gender is unknown"""
  unknown
}
```

## 🔍 Query Templates

### Basic Search
```graphql
query BasicSearch {
  characters(filters: { limit: 10 }) {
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

### Filtered Search with Variables
```graphql
query FilteredSearch($filters: CharacterFilterInput!) {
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
    }
    total
    page
    totalPages
    hasNextPage
    hasPreviousPage
  }
}
```

### Get Single Character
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

## 📊 Response Examples

### Successful Search Response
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
      "total": 826,
      "page": 1,
      "totalPages": 42,
      "hasNextPage": true,
      "hasPreviousPage": false
    }
  }
}
```

### Single Character Response
```json
{
  "data": {
    "character": {
      "id": "1",
      "external_id": 1,
      "name": "Rick Sanchez",
      "status": "Alive",
      "species": "Human",
      "type": "",
      "gender": "Male",
      "origin": {
        "name": "Earth (C-137)",
        "url": "https://rickandmortyapi.com/api/location/1"
      },
      "location": {
        "name": "Citadel of Ricks",
        "url": "https://rickandmortyapi.com/api/location/3"
      },
      "image": "https://rickandmortyapi.com/api/character/avatar/1.jpeg",
      "episode": [
        "https://rickandmortyapi.com/api/episode/1",
        "https://rickandmortyapi.com/api/episode/2"
      ],
      "url": "https://rickandmortyapi.com/api/character/1",
      "created": "2017-11-04T18:48:46.250Z"
    }
  }
}
```

### Error Response
```json
{
  "errors": [
    {
      "message": "Invalid filter value for status: 'InvalidStatus'",
      "locations": [
        {
          "line": 2,
          "column": 3
        }
      ],
      "path": ["characters"]
    }
  ],
  "data": null
}
```

## 🎯 Filter Combinations

### Valid Status Values
- `"Alive"`
- `"Dead"`
- `"unknown"`

### Valid Gender Values
- `"Male"`
- `"Female"`
- `"Genderless"`
- `"unknown"`

### Filter Examples

**Find all alive humans:**
```graphql
{
  characters(filters: { status: "Alive", species: "Human" }) {
    # ...
  }
}
```

**Find female characters:**
```graphql
{
  characters(filters: { gender: "Female" }) {
    # ...
  }
}
```

**Search by name with pagination:**
```graphql
{
  characters(filters: { 
    name: "Smith", 
    page: 2, 
    limit: 20 
  }) {
    # ...
  }
}
```

**Multiple filters:**
```graphql
{
  characters(filters: { 
    status: "Alive",
    species: "Alien",
    gender: "Male"
  }) {
    # ...
  }
}
```

## ⚡ Performance Notes

### Cache Behavior
- Search results are cached for 5 minutes
- Cache key includes all filter parameters
- Single character results cached for 10 minutes
- Cache automatically invalidates on data updates

### Pagination Limits
- Default page size: 20 items
- Maximum page size: 100 items
- Page numbers start at 1
- Empty pages return empty character arrays

### Response Size Optimization
- Only request fields you need
- Use fragments for repeated field sets
- Consider pagination for large result sets

## 🔧 TypeScript Types

For TypeScript users, here are the corresponding types:

```typescript
interface Character {
  id: string;
  external_id: number;
  name: string;
  status: 'Alive' | 'Dead' | 'unknown';
  species: string;
  type: string | null;
  gender: 'Male' | 'Female' | 'Genderless' | 'unknown';
  origin: Location | null;
  location: Location | null;
  image: string;
  episode: string[];
  url: string;
  created: string;
}

interface Location {
  name: string;
  url: string;
}

interface CharacterFilterInput {
  name?: string;
  status?: 'Alive' | 'Dead' | 'unknown';
  species?: string;
  type?: string;
  gender?: 'Male' | 'Female' | 'Genderless' | 'unknown';
  page?: number;
  limit?: number;
}

interface CharacterResponse {
  characters: Character[];
  total: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
```

## 🚨 Common Errors

### Invalid Filter Values
```json
{
  "errors": [{
    "message": "Invalid filter value for status: 'InvalidValue'"
  }]
}
```

### Invalid Page Number
```json
{
  "errors": [{
    "message": "Page must be greater than 0"
  }]
}
```

### Character Not Found
```json
{
  "data": {
    "character": null
  }
}
```

## 📝 Best Practices

### 1. Use Fragments for Repeated Queries
```graphql
fragment CharacterDetails on Character {
  id
  name
  status
  species
  image
}

query {
  characters(filters: { status: "Alive" }) {
    characters {
      ...CharacterDetails
      origin { name }
    }
  }
}
```

### 2. Batch Multiple Queries
```graphql
query BatchSearch {
  aliveHumans: characters(filters: { status: "Alive", species: "Human" }) {
    characters { id name }
    total
  }
  
  deadAliens: characters(filters: { status: "Dead", species: "Alien" }) {
    characters { id name }
    total
  }
}
```

### 3. Use Aliases for Different Filters
```graphql
query {
  ricks: characters(filters: { name: "Rick" }) {
    characters { id name }
  }
  
  mortys: characters(filters: { name: "Morty" }) {
    characters { id name }
  }
}
```

## 🔗 Related Resources

- **Interactive Playground**: `http://localhost:4000/graphql`
- **API Documentation**: `http://localhost:4000/api-docs`
- **Full Client Guide**: `API_CLIENT_GUIDE.md`
- **Quick Start**: `QUICK_START.md`

---

**Schema Version**: 1.0.0  
**Last Updated**: January 2024  
**GraphQL Endpoint**: `/graphql`