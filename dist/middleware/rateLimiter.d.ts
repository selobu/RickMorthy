import { Request, Response, NextFunction } from 'express';
import { CacheService } from '../cache/redis';
export interface RateLimitConfig {
    windowMs: number;
    maxRequests: number;
    message?: string;
    skipSuccessfulRequests?: boolean;
    skipFailedRequests?: boolean;
    keyGenerator?: (req: Request) => string;
    skip?: (req: Request) => boolean;
}
export interface RateLimitRule {
    path: string | RegExp;
    method?: string | string[];
    config: RateLimitConfig;
}
export declare class RateLimiter {
    private cacheService;
    private rules;
    constructor(cacheService: CacheService);
    private getDefaultRules;
    addRule(rule: RateLimitRule): void;
    middleware(): (req: Request, res: Response, next: NextFunction) => Promise<void>;
    private findMatchingRule;
    private generateKey;
    private getRequestCount;
    private incrementRequestCount;
    private getRetryAfter;
    private addRateLimitHeaders;
    resetLimit(key: string): Promise<void>;
    getStatus(req: Request): Promise<{
        limited: boolean;
        current: number;
        limit: number;
        remaining: number;
        resetIn: number;
    }>;
}
export declare function getRateLimiter(cacheService?: CacheService): RateLimiter;
export declare function initRateLimiter(cacheService: CacheService): RateLimiter;
//# sourceMappingURL=rateLimiter.d.ts.map