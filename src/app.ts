// Import reflect-metadata first to enable decorator metadata reflection
import 'reflect-metadata';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { expressMiddleware } from '@as-integrations/express4';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import fs from 'fs';
import path from 'path';
import { createLogger } from './utils/logger';
import { requestLogger } from './middleware/logger';
import { errorHandler } from './middleware/errorHandler';
import { createApolloServer } from './graphql/server';
import { connectDatabase, getSequelizeInstance } from './database/connection';
import { connectRedis, getCacheService } from './cache/redis';
// import { startCronJobs } from './jobs/scheduler';
import { config } from './config';
import { Request, Response } from 'express';
import { createContext } from './graphql/context';

export async function createApp() {
  const app = express();
  const logger = createLogger('app');

  // Basic middleware
  app.use(helmet({
    contentSecurityPolicy: config.nodeEnv === 'production' ? undefined : false
  }));
  app.use(cors({
    origin: true, // Allow all origins in development
    credentials: true
  }));
  app.use(compression());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logging
  app.use(requestLogger);

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'rick-and-morty-api',
      version: process.env.npm_package_version || '1.0.0'
    });
  });

  // API Documentation endpoints
  try {
    // Load OpenAPI specification
    const openApiPath = path.join(__dirname, 'docs', 'openapi-generated.yaml');
    const openApiContent = fs.readFileSync(openApiPath, 'utf8');
    const swaggerDocument = YAML.parse(openApiContent);

    // Serve Swagger UI
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
      explorer: true,
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'Rick and Morty API Documentation',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        defaultModelsExpandDepth: 2,
        defaultModelExpandDepth: 2,
        docExpansion: 'list',
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
      }
    }));

    // Serve raw OpenAPI spec
    app.get('/api-docs/json', (_req: Request, res: Response) => {
      res.json(swaggerDocument);
    });

    app.get('/api-docs/yaml', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'text/yaml');
      res.send(openApiContent);
    });

    logger.info('API documentation available at /api-docs');
    
    // Add more prominent console log for documentation
    console.log(`📚 Swagger UI documentation: http://localhost:${config.port}/api-docs`);
    console.log(`📄 OpenAPI JSON spec: http://localhost:${config.port}/api-docs/json`);
    console.log(`📄 OpenAPI YAML spec: http://localhost:${config.port}/api-docs/yaml`);
  } catch (error) {
    logger.warn('Failed to load API documentation:', error);
  }

  try {
    // Initialize database
    logger.info('Connecting to database...');
    await connectDatabase();
    logger.info('Database connected successfully');

    // Initialize Redis
    logger.info('Connecting to Redis...');
    await connectRedis();
    logger.info('Redis connected successfully');

    // Create Apollo Server
    logger.info('Setting up GraphQL server...');
    const apolloServer = await createApolloServer();
    
    // Note you must call `start()` on the `ApolloServer`
    // instance before passing the instance to `expressMiddleware`
    await apolloServer.start();
    // Apply Apollo Server middleware with proper CORS configuration
    app.use(
      '/graphql',
      cors<cors.CorsRequest>(),
      express.json(),
      expressMiddleware(apolloServer, {
        context: async ({ req, res }: { req: Request; res: Response }) => {
          // Get Redis and database instances
          const redis = getCacheService()?.getClient();
          const db = getSequelizeInstance();
          
          if (!redis) {
            throw new Error('Redis client not available');
          }
          
          // Use the createContext function to ensure proper typing
          return createContext(req, res, redis, db);
        },
      })
    );
    logger.info(`GraphQL server ready at http://localhost:${config.port}/graphql`);

    // Start cron jobs (optional)
    if (config.enableCronJobs) {
      logger.info('Starting cron jobs...');
      // startCronJobs();
    }

    // Error handling middleware (should be last)
    app.use(errorHandler);

    logger.info(`Server starting on port ${config.port}`);
    return app;
  } catch (error) {
    logger.error('Failed to initialize application:', error);
    throw error;
  }
}

// Start server if this file is run directly
if (require.main === module) {
  (async () => {
    try {
      const app = await createApp();
      const port = config.port; // Use config.port instead of process.env.PORT || 3000
      app.listen(port, () => {
        console.log(`🚀 Server ready at http://localhost:${port}`);
        console.log(`🚀 GraphQL endpoint: http://localhost:${port}/graphql`);
        console.log(`📚 API Documentation: http://localhost:${port}/api-docs`);
        console.log(`🎮 GraphQL Playground: http://localhost:${port}/graphql`);
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  })();
}