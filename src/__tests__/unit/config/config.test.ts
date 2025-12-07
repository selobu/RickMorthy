import { config, Config } from '../../../config';

describe('Configuration Module', () => {
  // Save original environment variables
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset environment variables before each test
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    // Restore original environment variables
    process.env = originalEnv;
  });

  describe('config object', () => {
    it('should have all required properties', () => {
      // Assert
      expect(config).toBeDefined();
      expect(typeof config).toBe('object');
      
      // Check all properties exist
      expect(config.port).toBeDefined();
      expect(config.nodeEnv).toBeDefined();
      expect(config.databaseUrl).toBeDefined();
      expect(config.databaseTestUrl).toBeDefined();
      expect(config.redisUrl).toBeDefined();
      expect(config.redisCacheTTL).toBeDefined();
      expect(config.rickAndMortyApiUrl).toBeDefined();
      expect(config.logLevel).toBeDefined();
      expect(config.enableCronJobs).toBeDefined();
      expect(config.cronUpdateSchedule).toBeDefined();
      expect(config.apiRateLimit).toBeDefined();
    });

    it('should use default values when environment variables are not set', () => {
      // Arrange - Clear environment variables
      process.env = {};

      // Need to reload the module to pick up cleared env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert
      expect(freshConfig.port).toBe(3000);
      expect(freshConfig.nodeEnv).toBe('development');
      expect(freshConfig.databaseUrl).toBe('postgresql://postgres:postgres@localhost:5432/rick_and_morty_db');
      expect(freshConfig.databaseTestUrl).toBe('postgresql://postgres:postgres@localhost:5432/rick_and_morty_test_db');
      expect(freshConfig.redisUrl).toBe('redis://localhost:6379');
      expect(freshConfig.redisCacheTTL).toBe(3600);
      expect(freshConfig.rickAndMortyApiUrl).toBe('https://rickandmortyapi.com/graphql');
      expect(freshConfig.logLevel).toBe('info');
      expect(freshConfig.enableCronJobs).toBe(false);
      expect(freshConfig.cronUpdateSchedule).toBe('0 */12 * * *');
      expect(freshConfig.apiRateLimit).toBe(100);
    });

    it('should parse numeric values correctly', () => {
      // Arrange
      process.env.PORT = '4000';
      process.env.REDIS_CACHE_TTL = '1800';
      process.env.API_RATE_LIMIT = '500';

      // Need to reload the module to pick up new env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert
      expect(freshConfig.port).toBe(4000);
      expect(freshConfig.redisCacheTTL).toBe(1800);
      expect(freshConfig.apiRateLimit).toBe(500);
    });

    it('should parse boolean values correctly', () => {
      // Arrange
      process.env.ENABLE_CRON_JOBS = 'true';

      // Need to reload the module to pick up new env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert
      expect(freshConfig.enableCronJobs).toBe(true);

      // Test false value
      process.env.ENABLE_CRON_JOBS = 'false';
      jest.resetModules();
      const { config: freshConfig2 } = require('../../../config');
      expect(freshConfig2.enableCronJobs).toBe(false);

      // Test non-boolean string (should be false)
      process.env.ENABLE_CRON_JOBS = 'not-a-boolean';
      jest.resetModules();
      const { config: freshConfig3 } = require('../../../config');
      expect(freshConfig3.enableCronJobs).toBe(false);
    });

    it('should handle environment-specific configurations', () => {
      // Arrange
      process.env.NODE_ENV = 'production';
      process.env.DATABASE_URL = 'postgresql://prod:password@prod-host:5432/prod_db';
      process.env.REDIS_URL = 'redis://prod-redis:6379';

      // Need to reload the module to pick up new env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert
      expect(freshConfig.nodeEnv).toBe('production');
      expect(freshConfig.databaseUrl).toBe('postgresql://prod:password@prod-host:5432/prod_db');
      expect(freshConfig.redisUrl).toBe('redis://prod-redis:6379');
    });

    it('should handle test environment configuration', () => {
      // Arrange
      process.env.NODE_ENV = 'test';
      process.env.DATABASE_TEST_URL = 'postgresql://test:test@localhost:5432/test_db';

      // Need to reload the module to pick up new env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert
      expect(freshConfig.nodeEnv).toBe('test');
      expect(freshConfig.databaseTestUrl).toBe('postgresql://test:test@localhost:5432/test_db');
    });
  });

  describe('Config interface', () => {
    it('should match the structure of the config object', () => {
      // This is a type-level test to ensure the interface matches the implementation
      const testConfig: Config = {
        port: 3000,
        nodeEnv: 'development',
        databaseUrl: 'postgresql://localhost:5432/test',
        databaseTestUrl: 'postgresql://localhost:5432/test',
        redisUrl: 'redis://localhost:6379',
        redisCacheTTL: 3600,
        rickAndMortyApiUrl: 'https://api.example.com',
        logLevel: 'info',
        enableCronJobs: false,
        cronUpdateSchedule: '0 */12 * * *',
        apiRateLimit: 100,
      };

      // If this compiles, the interface matches
      expect(testConfig).toBeDefined();
    });
  });

  describe('validation', () => {
    it('should warn about missing required environment variables in production', () => {
      // Arrange
      process.env.NODE_ENV = 'production';
      delete process.env.DATABASE_URL;
      delete process.env.REDIS_URL;

      // Mock console.warn to capture warnings
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Need to reload the module to trigger validation
      jest.resetModules();
      require('../../../config');

      // Assert
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Warning: DATABASE_URL is not set in environment variables'
      );
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Warning: REDIS_URL is not set in environment variables'
      );

      // Cleanup
      consoleWarnSpy.mockRestore();
    });

    it('should not warn about missing REDIS_URL in non-production environments', () => {
      // Arrange
      process.env.NODE_ENV = 'development';
      delete process.env.DATABASE_URL;
      delete process.env.REDIS_URL;

      // Mock console.warn to capture warnings
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Need to reload the module to trigger validation
      jest.resetModules();
      require('../../../config');

      // Assert
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Warning: DATABASE_URL is not set in environment variables'
      );
      expect(consoleWarnSpy).not.toHaveBeenCalledWith(
        'Warning: REDIS_URL is not set in environment variables'
      );

      // Cleanup
      consoleWarnSpy.mockRestore();
    });

    it('should not warn when all required environment variables are set', () => {
      // Arrange
      process.env.NODE_ENV = 'production';
      process.env.DATABASE_URL = 'postgresql://prod:password@prod-host:5432/prod_db';
      process.env.REDIS_URL = 'redis://prod-redis:6379';

      // Mock console.warn to capture warnings
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Need to reload the module to trigger validation
      jest.resetModules();
      require('../../../config');

      // Assert
      expect(consoleWarnSpy).not.toHaveBeenCalled();

      // Cleanup
      consoleWarnSpy.mockRestore();
    });
  });

  describe('edge cases', () => {
    it('should handle invalid numeric environment variables', () => {
      // Arrange
      process.env.PORT = 'not-a-number';
      process.env.REDIS_CACHE_TTL = 'invalid';
      process.env.API_RATE_LIMIT = 'NaN';

      // Need to reload the module to pick up new env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert - should fall back to defaults
      expect(freshConfig.port).toBe(3000); // NaN becomes 3000
      expect(freshConfig.redisCacheTTL).toBe(3600); // NaN becomes 3600
      expect(freshConfig.apiRateLimit).toBe(100); // NaN becomes 100
    });

    it('should handle empty string environment variables', () => {
      // Arrange
      process.env.PORT = '';
      process.env.LOG_LEVEL = '';
      process.env.CRON_UPDATE_SCHEDULE = '';

      // Need to reload the module to pick up new env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert - should use defaults
      expect(freshConfig.port).toBe(3000);
      expect(freshConfig.logLevel).toBe('info');
      expect(freshConfig.cronUpdateSchedule).toBe('0 */12 * * *');
    });

    it('should handle whitespace in environment variables', () => {
      // Arrange
      process.env.PORT = ' 4000 ';
      process.env.LOG_LEVEL = ' debug ';
      process.env.NODE_ENV = ' production ';

      // Need to reload the module to pick up new env vars
      jest.resetModules();
      const { config: freshConfig } = require('../../../config');

      // Assert - should trim whitespace
      expect(freshConfig.port).toBe(4000);
      expect(freshConfig.logLevel).toBe('debug');
      expect(freshConfig.nodeEnv).toBe('production');
    });
  });
});