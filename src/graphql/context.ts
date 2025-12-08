import { Request, Response } from 'express';
import { Redis } from 'ioredis';
import { Sequelize } from 'sequelize';
import { logger } from '../utils/logger';

/**
 * GraphQL context interface
 * This provides access to shared resources across all resolvers
 */
export interface GraphQLContext {
  /** Express request object */
  req: Request;
  
  /** Express response object */
  res: Response;
  
  /** Redis client for caching */
  redis: Redis;
  
  /** Sequelize database connection */
  db: Sequelize;
  
  /** Logger instance */
  logger: typeof logger;
  
  /** User information (if authenticated) */
  user?: {
    id: string;
    role: string;
  };
}

/**
 * Create GraphQL context for each request
 */
export function createContext(req: Request, res: Response, redis: Redis, db: Sequelize): GraphQLContext {
  return {
    req,
    res,
    redis,
    db,
    logger,
    // In a real application, you would extract user info from the request (e.g., JWT token)
    // user: req.user ? { id: req.user.id, role: req.user.role } : undefined
  };
}

/**
 * Type for GraphQL resolver context
 * This is used by type-graphql resolvers
 */
export type ResolverContext = GraphQLContext;