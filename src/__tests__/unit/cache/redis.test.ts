import { CacheService } from '../../../cache/redis';
import { mock, MockProxy } from 'jest-mock-extended';
import Redis from 'ioredis';

// Mock the logger to avoid console output during tests
jest.mock('../../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

describe('CacheService', () => {
  let cacheService: CacheService;
  let mockRedisClient: MockProxy<Redis>;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Create a fresh instance for each test
    cacheService = new CacheService();
    
    // Mock the Redis client
    mockRedisClient = mock<Redis>();
    (cacheService as any).client = mockRedisClient;
    (cacheService as any).isConnected = true;
  });

  describe('get', () => {
    it('should return cached value when key exists', async () => {
      const testKey = 'test:key';
      const testValue = 'test value';
      
      mockRedisClient.get.mockResolvedValue(testValue);

      const result = await cacheService.get(testKey);

      expect(mockRedisClient.get).toHaveBeenCalledWith(testKey);
      expect(result).toBe(testValue);
    });

    it('should return null when key does not exist', async () => {
      const testKey = 'test:key';
      
      mockRedisClient.get.mockResolvedValue(null);

      const result = await cacheService.get(testKey);

      expect(mockRedisClient.get).toHaveBeenCalledWith(testKey);
      expect(result).toBeNull();
    });

    it('should return null when Redis is not connected', async () => {
      const testKey = 'test:key';
      
      (cacheService as any).isConnected = false;
      (cacheService as any).client = null;

      const result = await cacheService.get(testKey);

      expect(mockRedisClient.get).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('should handle Redis errors gracefully', async () => {
      const testKey = 'test:key';
      const error = new Error('Redis error');
      
      mockRedisClient.get.mockRejectedValue(error);

      const result = await cacheService.get(testKey);

      expect(mockRedisClient.get).toHaveBeenCalledWith(testKey);
      expect(result).toBeNull();
    });
  });

  describe('set', () => {
    it('should set value with TTL successfully', async () => {
      const testKey = 'test:key';
      const testValue = 'test value';
      const ttl = 300; // 5 minutes
      
      mockRedisClient.setex.mockResolvedValue('OK');

      await cacheService.set(testKey, testValue, ttl);

      expect(mockRedisClient.setex).toHaveBeenCalledWith(testKey, ttl, testValue);
    });

    it('should set value without TTL successfully', async () => {
      const testKey = 'test:key';
      const testValue = 'test value';
      
      mockRedisClient.set.mockResolvedValue('OK');

      await cacheService.set(testKey, testValue);

      expect(mockRedisClient.set).toHaveBeenCalledWith(testKey, testValue);
    });

    it('should not attempt to set when Redis is not connected', async () => {
      const testKey = 'test:key';
      const testValue = 'test value';
      
      (cacheService as any).isConnected = false;
      (cacheService as any).client = null;

      await cacheService.set(testKey, testValue);

      expect(mockRedisClient.set).not.toHaveBeenCalled();
      expect(mockRedisClient.setex).not.toHaveBeenCalled();
    });

    it('should handle Redis errors gracefully', async () => {
      const testKey = 'test:key';
      const testValue = 'test value';
      const error = new Error('Redis error');
      
      mockRedisClient.set.mockRejectedValue(error);

      await expect(cacheService.set(testKey, testValue)).resolves.not.toThrow();
    });
  });

  describe('delete', () => {
    it('should delete key successfully', async () => {
      const testKey = 'test:key';
      
      mockRedisClient.del.mockResolvedValue(1);

      await cacheService.delete(testKey);

      expect(mockRedisClient.del).toHaveBeenCalledWith(testKey);
    });

    it('should not attempt to delete when Redis is not connected', async () => {
      const testKey = 'test:key';
      
      (cacheService as any).isConnected = false;
      (cacheService as any).client = null;

      await cacheService.delete(testKey);

      expect(mockRedisClient.del).not.toHaveBeenCalled();
    });

    it('should handle Redis errors gracefully', async () => {
      const testKey = 'test:key';
      const error = new Error('Redis error');
      
      mockRedisClient.del.mockRejectedValue(error);

      await expect(cacheService.delete(testKey)).resolves.not.toThrow();
    });
  });

  describe('exists', () => {
    it('should return true when key exists', async () => {
      const testKey = 'test:key';
      
      mockRedisClient.exists.mockResolvedValue(1);

      const result = await cacheService.exists(testKey);

      expect(mockRedisClient.exists).toHaveBeenCalledWith(testKey);
      expect(result).toBe(true);
    });

    it('should return false when key does not exist', async () => {
      const testKey = 'test:key';
      
      mockRedisClient.exists.mockResolvedValue(0);

      const result = await cacheService.exists(testKey);

      expect(mockRedisClient.exists).toHaveBeenCalledWith(testKey);
      expect(result).toBe(false);
    });

    it('should return false when Redis is not connected', async () => {
      const testKey = 'test:key';
      
      (cacheService as any).isConnected = false;
      (cacheService as any).client = null;

      const result = await cacheService.exists(testKey);

      expect(mockRedisClient.exists).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe('flushAll', () => {
    it('should flush all keys successfully', async () => {
      mockRedisClient.flushall.mockResolvedValue('OK');

      await cacheService.flushAll();

      expect(mockRedisClient.flushall).toHaveBeenCalled();
    });

    it('should not attempt to flush when Redis is not connected', async () => {
      (cacheService as any).isConnected = false;
      (cacheService as any).client = null;

      await cacheService.flushAll();

      expect(mockRedisClient.flushall).not.toHaveBeenCalled();
    });

    it('should handle Redis errors gracefully', async () => {
      const error = new Error('Redis error');
      
      mockRedisClient.flushall.mockRejectedValue(error);

      await expect(cacheService.flushAll()).resolves.not.toThrow();
    });
  });

  describe('getStats', () => {
    it('should return Redis statistics', async () => {
      const mockInfo = `# Memory
used_memory:123456
used_memory_human:120.56K
used_memory_peak:234567
used_memory_peak_human:229.07K
# Server
redis_version:7.0.0
redis_mode:standalone
uptime_in_seconds:12345`;
      
      mockRedisClient.info.mockResolvedValue(mockInfo);

      const stats = await cacheService.getStats();

      expect(mockRedisClient.info).toHaveBeenCalled();
      expect(stats).toEqual({
        used_memory: '123456',
        used_memory_human: '120.56K',
        used_memory_peak: '234567',
        used_memory_peak_human: '229.07K',
        version: '7.0.0',
        mode: 'standalone',
        uptime: '12345'
      });
    });

    it('should handle missing info fields gracefully', async () => {
      const mockInfo = `# Memory
used_memory:123456`;
      
      mockRedisClient.info.mockResolvedValue(mockInfo);

      const stats = await cacheService.getStats();

      expect(stats).toEqual({
        used_memory: '123456',
        used_memory_human: 'unknown',
        used_memory_peak: 'unknown',
        used_memory_peak_human: 'unknown',
        version: 'unknown',
        mode: 'unknown',
        uptime: 'unknown'
      });
    });

    it('should return null stats when Redis is not connected', async () => {
      (cacheService as any).isConnected = false;
      (cacheService as any).client = null;

      const stats = await cacheService.getStats();

      expect(stats).toEqual({
        used_memory: 'unknown',
        used_memory_human: 'unknown',
        used_memory_peak: 'unknown',
        used_memory_peak_human: 'unknown',
        version: 'unknown',
        mode: 'unknown',
        uptime: 'unknown'
      });
    });
  });
});