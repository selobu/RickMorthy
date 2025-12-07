import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { AppError } from './errorHandler';
import { CacheService } from '../cache/redis';

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  message?: string; // Custom error message
  skipSuccessfulRequests?: boolean; // Don't count successful requests
  skipFailedRequests?: boolean; // Don't count failed requests
  keyGenerator?: (req: Request) => string; // Custom key generator
  skip?: (req: Request) => boolean; // Skip condition
}

export interface RateLimitRule {
  path: string | RegExp;
  method?: string | string[];
  config: RateLimitConfig;
}

export class RateLimiter {
  private cacheService: CacheService;
  private rules: RateLimitRule[];

  constructor(cacheService: CacheService) {
    this.cacheService = cacheService;
    this.rules = this.getDefaultRules();
  }

  private getDefaultRules(): RateLimitRule[] {
    return [
      // Health endpoint - very generous limits
      {
        path: '/health',
        method: 'GET',
        config: {
          windowMs: 60 * 1000, // 1 minute
          maxRequests: 100,
          message: 'Too many health check requests',
        },
      },
      // GraphQL endpoint - moderate limits
      {
        path: '/graphql',
        method: 'POST',
        config: {
          windowMs: 60 * 1000, // 1 minute
          maxRequests: 60, // 1 request per second average
          message: 'Too many GraphQL requests',
          skipSuccessfulRequests: false,
          skipFailedRequests: false,
        },
      },
      // All other endpoints - strict limits
      {
        path: /.*/, // Match all paths
        config: {
          windowMs: 60 * 1000, // 1 minute
          maxRequests: 30,
          message: 'Too many requests',
        },
      },
    ];
  }

  public addRule(rule: RateLimitRule): void {
    this.rules.unshift(rule); // Add to beginning for priority
  }

  public middleware() {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        // Find matching rule
        const rule = this.findMatchingRule(req);
        if (!rule) {
          return next();
        }

        // Check if request should be skipped
        if (rule.config.skip && rule.config.skip(req)) {
          return next();
        }

        // Generate cache key
        const key = this.generateKey(req, rule);
        
        // Get current request count
        const currentCount = await this.getRequestCount(key);
        
        // Check if limit exceeded
        if (currentCount >= rule.config.maxRequests) {
          const retryAfter = await this.getRetryAfter(key, rule.config.windowMs);
          
          logger.warn('Rate limit exceeded', {
            ip: req.ip,
            method: req.method,
            path: req.path,
            key,
            currentCount,
            maxRequests: rule.config.maxRequests,
            retryAfter,
          });

          res.setHeader('Retry-After', Math.ceil(retryAfter / 1000));
          throw new AppError(
            rule.config.message || 'Too many requests, please try again later.',
            429
          );
        }

        // Increment request count
        await this.incrementRequestCount(key, rule.config.windowMs);

        // Add rate limit headers to response
        this.addRateLimitHeaders(res, currentCount + 1, rule.config.maxRequests, rule.config.windowMs);

        next();
      } catch (error) {
        next(error);
      }
    };
  }

  private findMatchingRule(req: Request): RateLimitRule | undefined {
    for (const rule of this.rules) {
      // Check path match
      const pathMatches = typeof rule.path === 'string' 
        ? req.path === rule.path 
        : rule.path.test(req.path);

      if (!pathMatches) {
        continue;
      }

      // Check method match
      if (rule.method) {
        const methods = Array.isArray(rule.method) ? rule.method : [rule.method];
        if (!methods.includes(req.method)) {
          continue;
        }
      }

      return rule;
    }
    return undefined;
  }

  private generateKey(req: Request, rule: RateLimitRule): string {
    if (rule.config.keyGenerator) {
      return rule.config.keyGenerator(req);
    }

    // Default key: ip + path + method
    const ip = req.ip || 'unknown';
    const path = req.path;
    const method = req.method;
    
    return `rate-limit:${ip}:${path}:${method}:${rule.config.windowMs}`;
  }

  private async getRequestCount(key: string): Promise<number> {
    try {
      const count = await this.cacheService.get(key);
      return count ? parseInt(count, 10) : 0;
    } catch (error) {
      logger.error('Failed to get request count from cache:', error);
      return 0; // Fail open - don't block requests if cache fails
    }
  }

  private async incrementRequestCount(key: string, windowMs: number): Promise<void> {
    try {
      const pipeline = this.cacheService.getPipeline();
      
      // Increment counter
      pipeline.incr(key);
      
      // Set expiration if this is the first request
      pipeline.expire(key, Math.ceil(windowMs / 1000));
      
      await pipeline.exec();
    } catch (error) {
      logger.error('Failed to increment request count:', error);
      // Fail open - don't block requests if cache fails
    }
  }

  private async getRetryAfter(key: string, windowMs: number): Promise<number> {
    try {
      const ttl = await this.cacheService.ttl(key);
      return ttl > 0 ? ttl * 1000 : windowMs;
    } catch (error) {
      logger.error('Failed to get TTL from cache:', error);
      return windowMs;
    }
  }

  private addRateLimitHeaders(
    res: Response,
    current: number,
    limit: number,
    windowMs: number
  ): void {
    const remaining = Math.max(0, limit - current);
    const resetTime = Math.ceil(windowMs / 1000);

    res.setHeader('X-RateLimit-Limit', limit.toString());
    res.setHeader('X-RateLimit-Remaining', remaining.toString());
    res.setHeader('X-RateLimit-Reset', resetTime.toString());
  }

  // Public method to reset rate limit for a specific key
  public async resetLimit(key: string): Promise<void> {
    try {
      await this.cacheService.del(key);
    } catch (error) {
      logger.error('Failed to reset rate limit:', error);
    }
  }

  // Method to get current rate limit status
  public async getStatus(req: Request): Promise<{
    limited: boolean;
    current: number;
    limit: number;
    remaining: number;
    resetIn: number;
  }> {
    const rule = this.findMatchingRule(req);
    if (!rule) {
      return {
        limited: false,
        current: 0,
        limit: 0,
        remaining: 0,
        resetIn: 0,
      };
    }

    const key = this.generateKey(req, rule);
    const current = await this.getRequestCount(key);
    const ttl = await this.cacheService.ttl(key);
    
    return {
      limited: current >= rule.config.maxRequests,
      current,
      limit: rule.config.maxRequests,
      remaining: Math.max(0, rule.config.maxRequests - current),
      resetIn: ttl > 0 ? ttl : Math.ceil(rule.config.windowMs / 1000),
    };
  }
}

// Create singleton instance
let rateLimiterInstance: RateLimiter | null = null;

export function getRateLimiter(cacheService?: CacheService): RateLimiter {
  if (!rateLimiterInstance && cacheService) {
    rateLimiterInstance = new RateLimiter(cacheService);
  } else if (!rateLimiterInstance) {
    throw new Error('RateLimiter not initialized. Call initRateLimiter first.');
  }
  return rateLimiterInstance;
}

export function initRateLimiter(cacheService: CacheService): RateLimiter {
  if (!rateLimiterInstance) {
    rateLimiterInstance = new RateLimiter(cacheService);
  }
  return rateLimiterInstance;
}