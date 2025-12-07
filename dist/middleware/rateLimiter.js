"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimiter = void 0;
exports.getRateLimiter = getRateLimiter;
exports.initRateLimiter = initRateLimiter;
const logger_1 = require("../utils/logger");
const errorHandler_1 = require("./errorHandler");
class RateLimiter {
    cacheService;
    rules;
    constructor(cacheService) {
        this.cacheService = cacheService;
        this.rules = this.getDefaultRules();
    }
    getDefaultRules() {
        return [
            {
                path: '/health',
                method: 'GET',
                config: {
                    windowMs: 60 * 1000,
                    maxRequests: 100,
                    message: 'Too many health check requests',
                },
            },
            {
                path: '/graphql',
                method: 'POST',
                config: {
                    windowMs: 60 * 1000,
                    maxRequests: 60,
                    message: 'Too many GraphQL requests',
                    skipSuccessfulRequests: false,
                    skipFailedRequests: false,
                },
            },
            {
                path: /.*/,
                config: {
                    windowMs: 60 * 1000,
                    maxRequests: 30,
                    message: 'Too many requests',
                },
            },
        ];
    }
    addRule(rule) {
        this.rules.unshift(rule);
    }
    middleware() {
        return async (req, res, next) => {
            try {
                const rule = this.findMatchingRule(req);
                if (!rule) {
                    return next();
                }
                if (rule.config.skip && rule.config.skip(req)) {
                    return next();
                }
                const key = this.generateKey(req, rule);
                const currentCount = await this.getRequestCount(key);
                if (currentCount >= rule.config.maxRequests) {
                    const retryAfter = await this.getRetryAfter(key, rule.config.windowMs);
                    logger_1.logger.warn('Rate limit exceeded', {
                        ip: req.ip,
                        method: req.method,
                        path: req.path,
                        key,
                        currentCount,
                        maxRequests: rule.config.maxRequests,
                        retryAfter,
                    });
                    res.setHeader('Retry-After', Math.ceil(retryAfter / 1000));
                    throw new errorHandler_1.AppError(rule.config.message || 'Too many requests, please try again later.', 429);
                }
                await this.incrementRequestCount(key, rule.config.windowMs);
                this.addRateLimitHeaders(res, currentCount + 1, rule.config.maxRequests, rule.config.windowMs);
                next();
            }
            catch (error) {
                next(error);
            }
        };
    }
    findMatchingRule(req) {
        for (const rule of this.rules) {
            const pathMatches = typeof rule.path === 'string'
                ? req.path === rule.path
                : rule.path.test(req.path);
            if (!pathMatches) {
                continue;
            }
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
    generateKey(req, rule) {
        if (rule.config.keyGenerator) {
            return rule.config.keyGenerator(req);
        }
        const ip = req.ip || 'unknown';
        const path = req.path;
        const method = req.method;
        return `rate-limit:${ip}:${path}:${method}:${rule.config.windowMs}`;
    }
    async getRequestCount(key) {
        try {
            const count = await this.cacheService.get(key);
            return count ? parseInt(count, 10) : 0;
        }
        catch (error) {
            logger_1.logger.error('Failed to get request count from cache:', error);
            return 0;
        }
    }
    async incrementRequestCount(key, windowMs) {
        try {
            const pipeline = this.cacheService.getPipeline();
            pipeline.incr(key);
            pipeline.expire(key, Math.ceil(windowMs / 1000));
            await pipeline.exec();
        }
        catch (error) {
            logger_1.logger.error('Failed to increment request count:', error);
        }
    }
    async getRetryAfter(key, windowMs) {
        try {
            const ttl = await this.cacheService.ttl(key);
            return ttl > 0 ? ttl * 1000 : windowMs;
        }
        catch (error) {
            logger_1.logger.error('Failed to get TTL from cache:', error);
            return windowMs;
        }
    }
    addRateLimitHeaders(res, current, limit, windowMs) {
        const remaining = Math.max(0, limit - current);
        const resetTime = Math.ceil(windowMs / 1000);
        res.setHeader('X-RateLimit-Limit', limit.toString());
        res.setHeader('X-RateLimit-Remaining', remaining.toString());
        res.setHeader('X-RateLimit-Reset', resetTime.toString());
    }
    async resetLimit(key) {
        try {
            await this.cacheService.del(key);
        }
        catch (error) {
            logger_1.logger.error('Failed to reset rate limit:', error);
        }
    }
    async getStatus(req) {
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
exports.RateLimiter = RateLimiter;
let rateLimiterInstance = null;
function getRateLimiter(cacheService) {
    if (!rateLimiterInstance && cacheService) {
        rateLimiterInstance = new RateLimiter(cacheService);
    }
    else if (!rateLimiterInstance) {
        throw new Error('RateLimiter not initialized. Call initRateLimiter first.');
    }
    return rateLimiterInstance;
}
function initRateLimiter(cacheService) {
    if (!rateLimiterInstance) {
        rateLimiterInstance = new RateLimiter(cacheService);
    }
    return rateLimiterInstance;
}
//# sourceMappingURL=rateLimiter.js.map