"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheService = void 0;
exports.connectRedis = connectRedis;
exports.getCacheService = getCacheService;
exports.disconnectRedis = disconnectRedis;
const ioredis_1 = __importDefault(require("ioredis"));
const logger_1 = require("../utils/logger");
let cacheServiceInstance = null;
class CacheService {
    client = null;
    isConnected = false;
    RECONNECT_DELAY = 5000;
    MAX_RECONNECT_ATTEMPTS = 5;
    constructor() {
        this.initializeRedis();
    }
    initializeRedis() {
        try {
            const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
            this.client = new ioredis_1.default(redisUrl, {
                retryStrategy: (times) => {
                    if (times > this.MAX_RECONNECT_ATTEMPTS) {
                        logger_1.logger.error('Max Redis reconnection attempts reached');
                        return null;
                    }
                    const delay = Math.min(times * this.RECONNECT_DELAY, 30000);
                    logger_1.logger.warn(`Redis reconnecting attempt ${times}, delay: ${delay}ms`);
                    return delay;
                },
                maxRetriesPerRequest: 3,
                enableReadyCheck: true,
                connectTimeout: 10000,
                lazyConnect: true
            });
            this.setupEventListeners();
            this.client.connect().then(() => {
                this.isConnected = true;
                logger_1.logger.info('Redis connected successfully');
            }).catch((error) => {
                logger_1.logger.error('Failed to connect to Redis:', error);
                this.isConnected = false;
            });
        }
        catch (error) {
            logger_1.logger.error('Error initializing Redis:', error);
            this.isConnected = false;
        }
    }
    setupEventListeners() {
        if (!this.client)
            return;
        this.client.on('connect', () => {
            logger_1.logger.debug('Redis connecting...');
        });
        this.client.on('ready', () => {
            this.isConnected = true;
            logger_1.logger.info('Redis ready');
        });
        this.client.on('error', (error) => {
            logger_1.logger.error('Redis error:', error);
            this.isConnected = false;
        });
        this.client.on('close', () => {
            logger_1.logger.warn('Redis connection closed');
            this.isConnected = false;
        });
        this.client.on('reconnecting', () => {
            logger_1.logger.info('Redis reconnecting...');
        });
        this.client.on('end', () => {
            logger_1.logger.warn('Redis connection ended');
            this.isConnected = false;
        });
    }
    async get(key) {
        if (!this.isConnected || !this.client) {
            logger_1.logger.debug('Redis not connected, skipping cache get', { key });
            return null;
        }
        try {
            const value = await this.client.get(key);
            if (value) {
                logger_1.logger.debug('Cache hit', { key });
            }
            else {
                logger_1.logger.debug('Cache miss', { key });
            }
            return value;
        }
        catch (error) {
            logger_1.logger.error('Error getting from cache:', error, { key });
            return null;
        }
    }
    async set(key, value, ttlSeconds) {
        if (!this.isConnected || !this.client) {
            logger_1.logger.debug('Redis not connected, skipping cache set', { key });
            return false;
        }
        try {
            if (ttlSeconds) {
                await this.client.setex(key, ttlSeconds, value);
            }
            else {
                await this.client.set(key, value);
            }
            logger_1.logger.debug('Cache set', { key, ttlSeconds });
            return true;
        }
        catch (error) {
            logger_1.logger.error('Error setting cache:', error, { key });
            return false;
        }
    }
    async delete(key) {
        if (!this.isConnected || !this.client) {
            logger_1.logger.debug('Redis not connected, skipping cache delete', { key });
            return false;
        }
        try {
            const result = await this.client.del(key);
            logger_1.logger.debug('Cache deleted', { key, result });
            return result > 0;
        }
        catch (error) {
            logger_1.logger.error('Error deleting from cache:', error, { key });
            return false;
        }
    }
    async deletePattern(pattern) {
        if (!this.isConnected || !this.client) {
            logger_1.logger.debug('Redis not connected, skipping pattern delete', { pattern });
            return 0;
        }
        try {
            const keys = await this.client.keys(pattern);
            if (keys.length === 0) {
                return 0;
            }
            const result = await this.client.del(...keys);
            logger_1.logger.debug('Cache pattern deleted', { pattern, keysDeleted: result });
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error deleting cache pattern:', error, { pattern });
            return 0;
        }
    }
    async exists(key) {
        if (!this.isConnected || !this.client) {
            return false;
        }
        try {
            const result = await this.client.exists(key);
            return result === 1;
        }
        catch (error) {
            logger_1.logger.error('Error checking cache existence:', error, { key });
            return false;
        }
    }
    async expire(key, seconds) {
        if (!this.isConnected || !this.client) {
            return false;
        }
        try {
            const result = await this.client.expire(key, seconds);
            return result === 1;
        }
        catch (error) {
            logger_1.logger.error('Error setting cache expiration:', error, { key, seconds });
            return false;
        }
    }
    async ttl(key) {
        if (!this.isConnected || !this.client) {
            return -2;
        }
        try {
            return await this.client.ttl(key);
        }
        catch (error) {
            logger_1.logger.error('Error getting cache TTL:', error, { key });
            return -2;
        }
    }
    async flushAll() {
        if (!this.isConnected || !this.client) {
            logger_1.logger.debug('Redis not connected, skipping flush');
            return false;
        }
        try {
            await this.client.flushall();
            logger_1.logger.info('Cache flushed');
            return true;
        }
        catch (error) {
            logger_1.logger.error('Error flushing cache:', error);
            return false;
        }
    }
    async getStats() {
        if (!this.isConnected || !this.client) {
            return {
                connected: false,
                memory: {},
                keys: 0,
                info: {}
            };
        }
        try {
            const info = await this.client.info();
            const keys = await this.client.dbsize();
            const infoLines = info.split('\r\n');
            const memoryInfo = {};
            for (const line of infoLines) {
                if (line.startsWith('used_memory:')) {
                    memoryInfo.used_memory = line.split(':')[1];
                }
                else if (line.startsWith('used_memory_human:')) {
                    memoryInfo.used_memory_human = line.split(':')[1];
                }
                else if (line.startsWith('used_memory_peak:')) {
                    memoryInfo.used_memory_peak = line.split(':')[1];
                }
                else if (line.startsWith('used_memory_peak_human:')) {
                    memoryInfo.used_memory_peak_human = line.split(':')[1];
                }
            }
            return {
                connected: true,
                memory: memoryInfo,
                keys,
                info: {
                    version: infoLines.find(l => l.startsWith('redis_version:'))?.split(':')[1] || 'unknown',
                    mode: infoLines.find(l => l.startsWith('redis_mode:'))?.split(':')[1] || 'unknown',
                    uptime: infoLines.find(l => l.startsWith('uptime_in_seconds:'))?.split(':')[1] || 'unknown'
                }
            };
        }
        catch (error) {
            logger_1.logger.error('Error getting cache stats:', error);
            return {
                connected: false,
                memory: {},
                keys: 0,
                info: {}
            };
        }
    }
    async healthCheck() {
        if (!this.client) {
            return {
                healthy: false,
                message: 'Redis client not initialized'
            };
        }
        try {
            const start = Date.now();
            await this.client.ping();
            const latency = Date.now() - start;
            return {
                healthy: true,
                message: 'Redis is healthy',
                latency
            };
        }
        catch (error) {
            return {
                healthy: false,
                message: `Redis health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            };
        }
    }
    async disconnect() {
        if (this.client) {
            try {
                await this.client.quit();
                logger_1.logger.info('Redis disconnected');
            }
            catch (error) {
                logger_1.logger.error('Error disconnecting Redis:', error);
            }
            finally {
                this.client = null;
                this.isConnected = false;
            }
        }
    }
    isReady() {
        return this.isConnected;
    }
    getClient() {
        return this.client;
    }
    getPipeline() {
        if (!this.client) {
            throw new Error('Redis client not initialized');
        }
        return this.client.pipeline();
    }
    async incr(key) {
        if (!this.isConnected || !this.client) {
            logger_1.logger.debug('Redis not connected, skipping incr', { key });
            return 0;
        }
        try {
            const result = await this.client.incr(key);
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error incrementing counter:', error, { key });
            return 0;
        }
    }
    async del(key) {
        if (!this.isConnected || !this.client) {
            logger_1.logger.debug('Redis not connected, skipping del', { key });
            return 0;
        }
        try {
            const result = await this.client.del(key);
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error deleting key:', error, { key });
            return 0;
        }
    }
}
exports.CacheService = CacheService;
async function connectRedis() {
    if (!cacheServiceInstance) {
        cacheServiceInstance = new CacheService();
        const maxWaitTime = 10000;
        const startTime = Date.now();
        while (!cacheServiceInstance.isReady() && Date.now() - startTime < maxWaitTime) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        if (!cacheServiceInstance.isReady()) {
            logger_1.logger.warn('Redis connection not ready after timeout, but CacheService instance created');
        }
    }
    return cacheServiceInstance;
}
function getCacheService() {
    return cacheServiceInstance;
}
async function disconnectRedis() {
    if (cacheServiceInstance) {
        await cacheServiceInstance.disconnect();
        cacheServiceInstance = null;
    }
}
//# sourceMappingURL=redis.js.map