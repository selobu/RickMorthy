import { readFileSync } from 'fs';
import { join } from 'path';
import { GraphQLSchema, buildSchema } from 'graphql';
import YAML from 'yaml';

/**
 * Utility to generate OpenAPI documentation from GraphQL schema
 */
export class OpenAPIGenerator {
  private schema: GraphQLSchema;
  
  constructor(schemaPath: string) {
    const schemaContent = readFileSync(schemaPath, 'utf-8');
    this.schema = buildSchema(schemaContent);
  }
  
  /**
   * Generate OpenAPI specification from GraphQL schema
   */
  generateOpenAPI(): any {
    const queryType = this.schema.getQueryType();
    const types = this.schema.getTypeMap();
    
    const openApiSpec = {
      openapi: '3.0.0',
      info: {
        title: 'Rick and Morty Character Search API',
        description: 'Auto-generated OpenAPI documentation from GraphQL schema',
        version: '1.0.0',
      },
      servers: [
        { url: 'http://localhost:4000', description: 'Development server' },
      ],
      tags: [
        { name: 'GraphQL', description: 'GraphQL API endpoints' },
      ],
      paths: this.generatePaths(queryType),
      components: {
        schemas: this.generateSchemas(types),
      },
    };
    
    return openApiSpec;
  }
  
  /**
   * Generate OpenAPI paths from GraphQL queries
   */
  private generatePaths(queryType: any): any {
    const paths: any = {};
    
    if (queryType) {
      const fields = queryType.getFields();
      
      // Add GraphQL endpoint
      paths['/graphql'] = {
        post: {
          tags: ['GraphQL'],
          summary: 'GraphQL endpoint',
          description: 'Main GraphQL endpoint for all character operations',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    query: { type: 'string', description: 'GraphQL query string' },
                    variables: { type: 'object', description: 'Query variables' },
                    operationName: { type: 'string', description: 'Operation name' },
                  },
                  required: ['query'],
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
                },
              },
            },
          },
        },
      };
      
      // Generate example queries for each GraphQL operation
      const examples: string[] = [];
      Object.keys(fields).forEach(fieldName => {
        const field = fields[fieldName];
        const args = field.args.map((arg: any) => `${arg.name}: ${this.getGraphQLTypeExample(arg.type)}`);
        
        examples.push(`query {
  ${fieldName}(${args.length > 0 ? `${args.join(', ')}` : ''}) {
    ${this.getResponseFields(field.type)}
  }
}`);
      });
      
      if (examples.length > 0) {
        paths['/graphql'].post.description += `\n\n**Available Queries:**\n${Object.keys(fields).map(f => `- \`${f}\``).join('\n')}\n\n**Example Queries:**\n\`\`\`graphql\n${examples.join('\n\n')}\n\`\`\``;
      }
    }
    
    // Add health endpoint
    paths['/health'] = {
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
    };
    
    return paths;
  }
  
  /**
   * Generate OpenAPI schemas from GraphQL types
   */
  private generateSchemas(types: any): any {
    const schemas: any = {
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
    };
    
    // Filter out internal GraphQL types
    const customTypes = Object.keys(types).filter(typeName => 
      !typeName.startsWith('__') && 
      !['Query', 'Mutation', 'Subscription'].includes(typeName) &&
      types[typeName].getFields
    );
    
    customTypes.forEach(typeName => {
      const type = types[typeName];
      const fields = type.getFields();
      
      schemas[typeName] = {
        type: 'object',
        properties: {},
      };
      
      Object.keys(fields).forEach(fieldName => {
        const field = fields[fieldName];
        schemas[typeName].properties[fieldName] = this.convertGraphQLTypeToOpenAPI(field.type);
      });
    });
    
    return schemas;
  }
  
  /**
   * Convert GraphQL type to OpenAPI schema
   */
  private convertGraphQLTypeToOpenAPI(type: any): any {
    const typeName = type.toString();
    
    if (typeName === 'String') {
      return { type: 'string' };
    } else if (typeName === 'Int' || typeName === 'Float') {
      return { type: 'number' };
    } else if (typeName === 'Boolean') {
      return { type: 'boolean' };
    } else if (typeName === 'ID') {
      return { type: 'string', description: 'Unique identifier' };
    } else if (typeName.startsWith('[') && typeName.endsWith(']')) {
      const innerType = typeName.substring(1, typeName.length - 1);
      return {
        type: 'array',
        items: { type: this.getOpenAPIType(innerType) },
      };
    } else {
      return { $ref: `#/components/schemas/${typeName}` };
    }
  }
  
  private getOpenAPIType(graphqlType: string): string {
    const mapping: Record<string, string> = {
      'String': 'string',
      'Int': 'integer',
      'Float': 'number',
      'Boolean': 'boolean',
      'ID': 'string',
    };
    return mapping[graphqlType] || 'string';
  }
  
  private getGraphQLTypeExample(type: any): string {
    const typeName = type.toString();
    
    if (typeName === 'String') return '"example"';
    if (typeName === 'Int') return '1';
    if (typeName === 'Float') return '1.5';
    if (typeName === 'Boolean') return 'true';
    if (typeName === 'ID') return '"1"';
    if (typeName.startsWith('[')) return '[]';
    
    return '{}';
  }
  
  private getResponseFields(type: any): string {
    const typeName = type.toString();
    
    // For simple types, return basic fields
    if (['String', 'Int', 'Float', 'Boolean', 'ID'].includes(typeName)) {
      return '';
    }
    
    // For complex types, return common fields
    if (typeName === 'Character') {
      return 'id\nname\nstatus\nspecies\nimage';
    }
    
    if (typeName === 'CharactersResponse') {
      return 'characters {\n  id\n  name\n  status\n  species\n  image\n}\ntotal\npage\ntotalPages';
    }
    
    return '...';
  }
  
  /**
   * Save OpenAPI spec to YAML file
   */
  saveToFile(outputPath: string): void {
    const spec = this.generateOpenAPI();
    const yamlContent = YAML.stringify(spec);
    
    require('fs').writeFileSync(outputPath, yamlContent, 'utf-8');
    console.log(`OpenAPI documentation generated at: ${outputPath}`);
  }
  
  /**
   * Get OpenAPI spec as JSON
   */
  toJSON(): string {
    return JSON.stringify(this.generateOpenAPI(), null, 2);
  }
  
  /**
   * Get OpenAPI spec as YAML
   */
  toYAML(): string {
    return YAML.stringify(this.generateOpenAPI());
  }
}

// Example usage
if (require.main === module) {
  const generator = new OpenAPIGenerator(
    join(__dirname, '../graphql/schema/character.graphql')
  );
  
  generator.saveToFile(join(__dirname, '../docs/openapi-generated.yaml'));
  
  console.log('Generated OpenAPI spec:');
  console.log(generator.toYAML());
}