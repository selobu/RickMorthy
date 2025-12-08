import Redis from 'ioredis';
import { logger } from '../utils/logger';

// Singleton instance
let cacheServiceInstance: CacheService | null = null;

export class CacheService {
  private client: Redis | null = null;
  private isConnected: boolean = false;
  private readonly RECONNECT_DELAY = 5000; // 5 seconds
  private readonly MAX_RECONNECT_ATTEMPTS = 5;

  constructor() {
    this.initializeRedis();
  }

  private initializeRedis(): void {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      
      this.client = new Redis(redisUrl, {
        retryStrategy: (times) => {
          if (times > this.MAX_RECONNECT_ATTEMPTS) {
            logger.error('Max Redis reconnection attempts reached');
            return null; // Stop retrying
          }
          
          const delay = Math.min(times * this.RECONNECT_DELAY, 30000);
          logger.warn(`Redis reconnecting attempt ${times}, delay: ${delay}ms`);
          return delay;
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        connectTimeout: 10000,
        lazyConnect: true
      });

      this.setupEventListeners();
      
      // Test connection
      this.client.connect().then(() => {
        this.isConnected = true;
        logger.info('Redis connected successfully');
      }).catch((error) => {
        logger.error('Failed to connect to Redis:', error);
        this.isConnected = false;
      });
    } catch (error) {
      logger.error('Error initializing Redis:', error);
      this.isConnected = false;
    }
  }

  private setupEventListeners(): void {
    if (!this.client) return;

    this.client.on('connect', () => {
      logger.debug('Redis connecting...');
    });

    this.client.on('ready', () => {
      this.isConnected = true;
      logger.info('Redis ready');
    });

    this.client.on('error', (error) => {
      logger.error('Redis error:', error);
      this.isConnected = false;
    });

    this.client.on('close', () => {
      logger.warn('Redis connection closed');
      this.isConnected = false;
    });

    this.client.on('reconnecting', () => {
      logger.info('Redis reconnecting...');
    });

    this.client.on('end', () => {
      logger.warn('Redis connection ended');
      this.isConnected = false;
    });
  }

  async get(key: string): Promise<string | null> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping cache get', { key });
      return null;
    }

    try {
      const value = await this.client.get(key);
      
      if (value) {
        logger.debug('Cache hit', { key });
      } else {
        logger.debug('Cache miss', { key });
      }
      
      return value;
    } catch (error) {
      logger.error('Error getting from cache:', error, { key });
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<boolean> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping cache set', { key });
      return false;
    }

    try {
      if (ttlSeconds) {
        await this.client.setex(key, ttlSeconds, value);
      } else {
        await this.client.set(key, value);
      }
      
      logger.debug('Cache set', { key, ttlSeconds });
      return true;
    } catch (error) {
      logger.error('Error setting cache:', error, { key });
      return false;
    }
  }

  async delete(key: string): Promise<boolean> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping cache delete', { key });
      return false;
    }

    try {
      const result = await this.client.del(key);
      logger.debug('Cache deleted', { key, result });
      return result > 0;
    } catch (error) {
      logger.error('Error deleting from cache:', error, { key });
      return false;
    }
  }

  async deletePattern(pattern: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping pattern delete', { pattern });
      return 0;
    }

    try {
      const keys = await this.client.keys(pattern);
      
      if (keys.length === 0) {
        return 0;
      }

      const result = await this.client.del(...keys);
      logger.debug('Cache pattern deleted', { pattern, keysDeleted: result });
      return result;
    } catch (error) {
      logger.error('Error deleting cache pattern:', error, { pattern });
      return 0;
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.isConnected || !this.client) {
      return false;
    }

    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Error checking cache existence:', error, { key });
      return false;
    }
  }

  async expire(key: string, seconds: number): Promise<boolean> {
    if (!this.isConnected || !this.client) {
      return false;
    }

    try {
      const result = await this.client.expire(key, seconds);
      return result === 1;
    } catch (error) {
      logger.error('Error setting cache expiration:', error, { key, seconds });
      return false;
    }
  }

  async ttl(key: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      return -2; // Key doesn't exist (mimics Redis behavior)
    }

    try {
      return await this.client.ttl(key);
    } catch (error) {
      logger.error('Error getting cache TTL:', error, { key });
      return -2;
    }
  }

  async flushAll(): Promise<boolean> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping flush');
      return false;
    }

    try {
      await this.client.flushall();
      logger.info('Cache flushed');
      return true;
    } catch (error) {
      logger.error('Error flushing cache:', error);
      return false;
    }
  }

  async getStats(): Promise<{
    connected: boolean;
    memory: any;
    keys: number;
    info: any;
  }> {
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
      
      // Parse Redis info
      const infoLines = info.split('\r\n');
      const memoryInfo: any = {};
      
      for (const line of infoLines) {
        if (line.startsWith('used_memory:')) {
          memoryInfo.used_memory = line.split(':')[1];
        } else if (line.startsWith('used_memory_human:')) {
          memoryInfo.used_memory_human = line.split(':')[1];
        } else if (line.startsWith('used_memory_peak:')) {
          memoryInfo.used_memory_peak = line.split(':')[1];
        } else if (line.startsWith('used_memory_peak_human:')) {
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
    } catch (error) {
      logger.error('Error getting cache stats:', error);
      return {
        connected: false,
        memory: {},
        keys: 0,
        info: {}
      };
    }
  }

  async healthCheck(): Promise<{
    healthy: boolean;
    message: string;
    latency?: number;
  }> {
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
    } catch (error) {
      return {
        healthy: false,
        message: `Redis health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
        logger.info('Redis disconnected');
      } catch (error) {
        logger.error('Error disconnecting Redis:', error);
      } finally {
        this.client = null;
        this.isConnected = false;
      }
    }
  }

  isReady(): boolean {
    return this.isConnected;
  }

  getClient(): Redis | null {
    return this.client;
  }

  getPipeline() {
    if (!this.client) {
      throw new Error('Redis client not initialized');
    }
    return this.client.pipeline();
  }

  async incr(key: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping incr', { key });
      return 0;
    }

    try {
      const result = await this.client.incr(key);
      return result;
    } catch (error) {
      logger.error('Error incrementing counter:', error, { key });
      return 0;
    }
  }

  async del(key: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping del', { key });
      return 0;
    }

    try {
      const result = await this.client.del(key);
      return result;
    } catch (error) {
      logger.error('Error deleting key:', error, { key });
      return 0;
    }
  }
}

/**
 * Connect to Redis and return a singleton instance of CacheService
 * This function is used by the main app to initialize Redis connection
 */
export async function connectRedis(): Promise<CacheService> {
  if (!cacheServiceInstance) {
    cacheServiceInstance = new CacheService();
    
    // Wait for connection to be established
    const maxWaitTime = 10000; // 10 seconds
    const startTime = Date.now();
    
    while (!cacheServiceInstance.isReady() && Date.now() - startTime < maxWaitTime) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    if (!cacheServiceInstance.isReady()) {
      logger.warn('Redis connection not ready after timeout, but CacheService instance created');
    }
  }
  
  return cacheServiceInstance;
}

/**
 * Get the singleton instance of CacheService
 * Returns null if connectRedis hasn't been called yet
 */
export function getCacheService(): CacheService | null {
  return cacheServiceInstance;
}

/**
 * Disconnect Redis and clear the singleton instance
 */
export async function disconnectRedis(): Promise<void> {
  if (cacheServiceInstance) {
    await cacheServiceInstance.disconnect();
    cacheServiceInstance = null;
  }
}