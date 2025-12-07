"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.filterOptions = exports.exampleQueries = exports.playgroundConfig = void 0;
exports.playgroundConfig = {
    settings: {
        'editor.theme': 'dark',
        'editor.cursorShape': 'line',
        'editor.reuseHeaders': true,
        'tracing.hideTracingResponse': false,
        'queryPlan.hideQueryPlanResponse': false,
        'editor.fontSize': 14,
        'editor.fontFamily': `'Source Code Pro', 'Consolas', 'Inconsolata', 'Droid Sans Mono', 'Monaco', monospace`,
        'request.credentials': 'omit',
    },
    tabs: [
        {
            endpoint: '/graphql',
            name: 'Search Characters',
            query: `# Search for Rick and Morty characters with filters
# Try modifying the filters below and run the query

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
}`,
            variables: JSON.stringify({
                filters: {
                    name: "Rick",
                    status: "Alive",
                    species: "Human",
                    page: 1,
                    limit: 10
                }
            }, null, 2),
            responses: [],
        },
        {
            endpoint: '/graphql',
            name: 'Get Single Character',
            query: `# Get a single character by ID
# Change the ID below to get different characters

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
}`,
            variables: JSON.stringify({
                id: "1"
            }, null, 2),
            responses: [],
        },
        {
            endpoint: '/graphql',
            name: 'All Filters Example',
            query: `# Example with all available filters
# Try different combinations of filters

query AllFiltersExample {
  characters(filters: {
    name: "Morty",
    status: "Alive",
    species: "Human",
    gender: "Male",
    page: 1,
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
}`,
            variables: '{}',
            responses: [],
        }
    ]
};
exports.exampleQueries = {
    searchCharacters: `query SearchCharacters($filters: CharacterFilterInput) {
  characters(filters: $filters) {
    characters {
      id
      name
      status
      species
      gender
      image
    }
    total
    page
    totalPages
  }
}`,
    getCharacter: `query GetCharacter($id: ID!) {
  character(id: $id) {
    id
    name
    status
    species
    type
    gender
    origin {
      name
    }
    location {
      name
    }
    image
    episode
  }
}`,
    paginatedSearch: `query PaginatedSearch {
  characters(filters: {
    name: "Rick",
    status: "Alive",
    page: 2,
    limit: 5
  }) {
    characters {
      id
      name
      status
      species
    }
    total
    page
    totalPages
    hasNextPage
    hasPreviousPage
  }
}`
};
exports.filterOptions = {
    status: ['Alive', 'Dead', 'unknown'],
    gender: ['Male', 'Female', 'Genderless', 'unknown'],
    species: ['Human', 'Alien', 'Humanoid', 'Animal', 'Robot', 'Mythological Creature', 'Disease'],
    pagination: {
        defaultPage: 1,
        defaultLimit: 20,
        maxLimit: 100
    }
};
//# sourceMappingURL=playground-config.js.map