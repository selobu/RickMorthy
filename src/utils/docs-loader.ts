import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import { logger } from './logger';

/**
 * Utility to load OpenAPI documentation, with fallback to generated docs
 */
export class DocsLoader {
  /**
   * Load OpenAPI documentation from file or generate it
   */
  static loadOpenAPIDocs(): any {
    const staticPath = path.join(__dirname, '../docs/openapi-generated.yaml');
    const generatedPath = path.join(__dirname, '../docs/openapi-generated.yaml');
    
    try {
      // Try to load static documentation first
      if (fs.existsSync(staticPath)) {
        logger.info('Loading static OpenAPI documentation...');
        const content = fs.readFileSync(staticPath, 'utf8');
        return YAML.parse(content);
      }
      
      // Fall back to generated documentation
      if (fs.existsSync(generatedPath)) {
        logger.info('Loading generated OpenAPI documentation...');
        const content = fs.readFileSync(generatedPath, 'utf8');
        return YAML.parse(content);
      }
      
      // If neither exists, generate minimal documentation
      logger.warn('No OpenAPI documentation found, generating minimal docs...');
      return this.generateMinimalDocs();
      
    } catch (error) {
      logger.error('Failed to load OpenAPI documentation:', error);
      return this.generateMinimalDocs();
    }
  }
  
  /**
   * Generate minimal OpenAPI documentation as fallback
   */
  private static generateMinimalDocs(): any {
    return {
      openapi: '3.0.0',
      info: {
        title: 'Rick and Morty Character Search API',
        description: 'Auto-generated documentation (static docs not found)',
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
            description: 'Main GraphQL endpoint for character operations',
            responses: {
              '200': {
                description: 'Successful GraphQL response',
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
              },
            },
          },
        },
      },
    };
  }
  
  /**
   * Check if documentation needs to be regenerated
   */
  static shouldRegenerateDocs(schemaPath: string, docsPath: string): boolean {
    try {
      if (!fs.existsSync(docsPath)) {
        return true;
      }
      
      if (!fs.existsSync(schemaPath)) {
        return false;
      }
      
      const schemaStats = fs.statSync(schemaPath);
      const docsStats = fs.statSync(docsPath);
      
      // Regenerate if schema is newer than docs
      return schemaStats.mtime > docsStats.mtime;
    } catch (error) {
      logger.warn('Error checking documentation timestamps:', error);
      return false;
    }
  }
  
  /**
   * Get documentation statistics
   */
  static getDocsStats(): { hasStatic: boolean; hasGenerated: boolean; needsRegeneration: boolean } {
    const staticPath = path.join(__dirname, '../docs/openapi-generated.yaml');
    const generatedPath = path.join(__dirname, '../docs/openapi-generated.yaml');
    const schemaPath = path.join(__dirname, '../graphql/schema/character.graphql');
    
    return {
      hasStatic: fs.existsSync(staticPath),
      hasGenerated: fs.existsSync(generatedPath),
      needsRegeneration: this.shouldRegenerateDocs(schemaPath, generatedPath),
    };
  }
}