#!/usr/bin/env ts-node

/**
 * Script to generate OpenAPI documentation from GraphQL schema
 * Run with: npx ts-node src/utils/generate-openapi.ts
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { buildSchema } from 'graphql';
import YAML from 'yaml';

// Paths
const SCHEMA_PATH = join(__dirname, '../graphql/schema/character.graphql');
const OUTPUT_PATH = join(__dirname, '../docs/openapi-generated.yaml');

function generateOpenAPI() {
  try {
    console.log('📄 Reading GraphQL schema...');
    const schemaContent = readFileSync(SCHEMA_PATH, 'utf-8');
    const schema = buildSchema(schemaContent);
    
    console.log('🔍 Analyzing schema...');
    const queryType = schema.getQueryType();
    
    if (!queryType) {
      throw new Error('No Query type found in schema');
    }
    
    // Extract queries
    const queries = queryType.getFields();
    const queryExamples: string[] = [];
    
    Object.keys(queries).forEach(queryName => {
      const query = queries[queryName];
      const args = query.args.map(arg => `${arg.name}: ${getTypeExample(arg.type)}`);
      
      queryExamples.push(`# ${queryName} - ${query.description || 'No description'}
query {
  ${queryName}(${args.length > 0 ? `filters: { ${args.join(', ')} }` : ''}) {
    ${getResponseFields(query.type)}
  }
}`);
    });
    
    // Generate OpenAPI spec
    const openApiSpec = {
      openapi: '3.0.0',
      info: {
        title: 'Rick and Morty Character Search API',
        description: `Auto-generated from GraphQL schema\n\n**Available GraphQL Queries:**\n${Object.keys(queries).map(q => `- \`${q}\``).join('\n')}\n\n**Example Queries:**\n\`\`\`graphql\n${queryExamples.join('\n\n')}\n\`\`\``,
        version: '1.0.0',
      },
      servers: [
        { url: 'http://localhost:4000', description: 'Development server' },
      ],
      tags: [
        { name: 'GraphQL', description: 'GraphQL API endpoints' },
        { name: 'Health', description: 'Health check endpoints' },
      ],
      paths: {
        '/graphql': {
          post: {
            tags: ['GraphQL'],
            summary: 'GraphQL endpoint',
            description: 'Main GraphQL endpoint for all character operations',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/GraphQLRequest',
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'Successful GraphQL response',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/GraphQLResponse',
                    },
                  },
                },
              },
            },
          },
        },
        '/health': {
          get: {
            tags: ['Health'],
            summary: 'Health check endpoint',
            description: 'Returns the health status of the API service',
            responses: {
              '200': {
                description: 'Service is healthy',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/HealthResponse',
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          HealthResponse: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['healthy', 'unhealthy'] },
              timestamp: { type: 'string', format: 'date-time' },
              service: { type: 'string' },
              version: { type: 'string' },
            },
            required: ['status', 'timestamp', 'service', 'version'],
          },
          GraphQLRequest: {
            type: 'object',
            properties: {
              query: { type: 'string', description: 'GraphQL query string' },
              variables: { type: 'object', description: 'Query variables' },
              operationName: { type: 'string', description: 'Operation name' },
            },
            required: ['query'],
          },
          GraphQLResponse: {
            type: 'object',
            properties: {
              data: { type: 'object', description: 'GraphQL response data' },
              errors: {
                type: 'array',
                items: { type: 'object' },
                description: 'GraphQL errors (if any)',
              },
            },
          },
          Character: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Character ID' },
              name: { type: 'string', description: 'Character name' },
              status: { type: 'string', enum: ['Alive', 'Dead', 'unknown'] },
              species: { type: 'string', description: 'Character species' },
              type: { type: 'string', description: 'Character type/subspecies' },
              gender: { type: 'string', enum: ['Male', 'Female', 'Genderless', 'unknown'] },
              image: { type: 'string', format: 'uri', description: 'Character image URL' },
              url: { type: 'string', format: 'uri', description: 'Character API URL' },
              created: { type: 'string', format: 'date-time', description: 'Creation timestamp' },
            },
            required: ['id', 'name', 'status', 'species', 'gender', 'image', 'url', 'created'],
          },
          Location: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Location name' },
              url: { type: 'string', format: 'uri', description: 'Location API URL' },
            },
            required: ['name', 'url'],
          },
          CharacterFilterInput: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Filter by character name (partial match)' },
              status: { type: 'string', enum: ['Alive', 'Dead', 'unknown'], description: 'Filter by character status' },
              species: { type: 'string', description: 'Filter by character species' },
              gender: { type: 'string', enum: ['Male', 'Female', 'Genderless', 'unknown'], description: 'Filter by character gender' },
              page: { type: 'integer', minimum: 1, default: 1, description: 'Page number for pagination' },
              limit: { type: 'integer', minimum: 1, maximum: 100, default: 20, description: 'Number of items per page' },
            },
          },
          CharactersResponse: {
            type: 'object',
            properties: {
              characters: {
                type: 'array',
                items: { $ref: '#/components/schemas/Character' },
                description: 'List of characters',
              },
              total: { type: 'integer', description: 'Total number of characters matching filters' },
              page: { type: 'integer', description: 'Current page number' },
              totalPages: { type: 'integer', description: 'Total number of pages' },
              hasNextPage: { type: 'boolean', description: 'Whether there is a next page' },
              hasPreviousPage: { type: 'boolean', description: 'Whether there is a previous page' },
            },
            required: ['characters', 'total', 'page', 'totalPages', 'hasNextPage', 'hasPreviousPage'],
          },
        },
      },
    };
    
    // Convert to YAML and save
    const yamlContent = YAML.stringify(openApiSpec);
    writeFileSync(OUTPUT_PATH, yamlContent, 'utf-8');
    
    console.log(`✅ OpenAPI documentation generated at: ${OUTPUT_PATH}`);
    console.log(`📊 Found ${Object.keys(queries).length} GraphQL queries:`);
    Object.keys(queries).forEach(queryName => {
      console.log(`   - ${queryName}`);
    });
    
  } catch (error) {
    console.error('❌ Error generating OpenAPI documentation:', error);
    process.exit(1);
  }
}

function getTypeExample(type: any): string {
  const typeName = type.toString();
  
  if (typeName === 'String') return '"example"';
  if (typeName === 'Int') return '1';
  if (typeName === 'ID') return '"1"';
  if (typeName === 'CharacterFilterInput') return '{}';
  
  return '""';
}

function getResponseFields(type: any): string {
  const typeName = type.toString();
  
  if (typeName === 'Character') {
    return 'id\nname\nstatus\nspecies\ngender\nimage';
  }
  
  if (typeName === 'CharactersResponse') {
    return 'characters {\n  id\n  name\n  status\n  species\n  image\n}\ntotal\npage\ntotalPages\nhasNextPage\nhasPreviousPage';
  }
  
  return '...';
}

// Run if called directly
if (require.main === module) {
  generateOpenAPI();
}

export { generateOpenAPI };