import { Request, Response } from 'express';
import { Redis } from 'ioredis';
import { Sequelize } from 'sequelize';
import { logger } from '../utils/logger';
export interface GraphQLContext {
    req: Request;
    res: Response;
    redis: Redis;
    db: Sequelize;
    logger: typeof logger;
    user?: {
        id: string;
        role: string;
    };
}
export declare function createContext(req: Request, res: Response, redis: Redis, db: Sequelize): GraphQLContext;
export type ResolverContext = GraphQLContext;
//# sourceMappingURL=context.d.ts.map