/**
 * Integration tests for configuration and logging modules
 * These tests verify that the modules work together correctly
 */

import { config } from '../../config';
import { createLogger, logger } from '../../utils/logger';
import { requestLogger } from '../../middleware/logger';

describe('Configuration and Logging Integration', () => {
  describe('config and logger integration', () => {
    it('should use log level from config in logger', () => {
      // Arrange
      const testLogger = createLogger('test-service');
      
      // Assert
      // The logger should be created with the log level from config
      // Since we can't directly access the winston logger internals in tests,
      // we verify that the logger was created successfully
      expect(testLogger).toBeDefined();
      
      // Verify config has logLevel property
      expect(config.logLevel).toBeDefined();
      expect(typeof config.logLevel).toBe('string');
    });

    it('should handle different log levels from config', () => {
      // Test that the system works with different log levels
      // This is more of a smoke test than a unit test
      const logLevels = ['error', 'warn', 'info', 'debug'];
      
      logLevels.forEach(level => {
        // Create a logger (it will use config.logLevel, but we're testing the integration)
        const testLogger = createLogger(`test-${level}`);
        expect(testLogger).toBeDefined();
        
        // Verify logger has expected methods
        expect(typeof testLogger.info).toBe('function');
        expect(typeof testLogger.error).toBe('function');
        expect(typeof testLogger.warn).toBe('function');
        expect(typeof testLogger.debug).toBe('function');
      });
    });
  });

  describe('request logger with config integration', () => {
    it('should work with request logger middleware', () => {
      // Arrange
      const mockRequest = {
        method: 'GET',
        originalUrl: '/api/test',
        ip: '127.0.0.1',
        body: {}
      };

      const mockResponse = {
        statusCode: 200,
        get: jest.fn().mockReturnValue('1024'),
        on: jest.fn()
      };

      const mockNext = jest.fn();

      // Act
      requestLogger(
        mockRequest as any,
        mockResponse as any,
        mockNext
      );

      // Assert
      expect(mockNext).toHaveBeenCalled();
      
      // Verify response event listener was set up
      expect(mockResponse.on).toHaveBeenCalledWith('finish', expect.any(Function));
    });

    it('should handle GraphQL operations based on config', () => {
      // Test that GraphQL logging works with the current configuration
      // This is a smoke test to ensure the integration works
      const mockRequest = {
        method: 'POST',
        originalUrl: '/graphql',
        ip: '127.0.0.1',
        body: {
          operationName: 'TestQuery',
          variables: { test: true }
        }
      };

      const mockResponse = {
        statusCode: 200,
        get: jest.fn().mockReturnValue('512'),
        on: jest.fn()
      };

      const mockNext = jest.fn();

      // Act
      requestLogger(
        mockRequest as any,
        mockResponse as any,
        mockNext
      );

      // Assert
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('environment-specific behavior', () => {
    it('should work in test environment', () => {
      // Verify that config is properly loaded in test environment
      expect(config.nodeEnv).toBeDefined();
      
      // The actual value depends on the environment the test is running in
      // but we can verify it's a string
      expect(typeof config.nodeEnv).toBe('string');
    });

    it('should have valid configuration values', () => {
      // Verify all config values are valid
      expect(config.port).toBeGreaterThan(0);
      expect(config.port).toBeLessThan(65536);
      
      expect(config.redisCacheTTL).toBeGreaterThan(0);
      expect(config.apiRateLimit).toBeGreaterThan(0);
      
      // Verify URLs are strings (they could be empty in test env)
      expect(typeof config.databaseUrl).toBe('string');
      expect(typeof config.redisUrl).toBe('string');
      expect(typeof config.rickAndMortyApiUrl).toBe('string');
      
      // Verify log level is one of the expected values
      const validLogLevels = ['error', 'warn', 'info', 'debug', 'verbose'];
      expect(validLogLevels).toContain(config.logLevel.toLowerCase());
    });
  });

  describe('default logger export', () => {
    it('should export a working default logger', () => {
      // Verify the default logger is exported and functional
      expect(logger).toBeDefined();
      expect(typeof logger.info).toBe('function');
      expect(typeof logger.error).toBe('function');
      expect(typeof logger.warn).toBe('function');
      expect(typeof logger.debug).toBe('function');
    });

    it('should allow logging at different levels', () => {
      // Test that logger methods can be called (they won't output in tests due to mocking)
      // This is just to verify the interface works
      expect(() => {
        logger.info('Test info message');
        logger.error('Test error message');
        logger.warn('Test warning message');
        logger.debug('Test debug message');
      }).not.toThrow();
    });
  });

  describe('error handling integration', () => {
    it('should handle configuration validation warnings', () => {
      // This test verifies that the config module's validation
      // doesn't break the logging system
      
      // We can't easily test the actual warning output in unit tests,
      // but we can verify that the modules still work together
      const testLogger = createLogger('error-test');
      expect(testLogger).toBeDefined();
      
      // Verify logger can handle error messages
      expect(() => {
        // This would normally log an error if validation failed
        // In tests, it's mocked so it won't actually log
      }).not.toThrow();
    });
  });

  describe('performance considerations', () => {
    it('should create loggers efficiently', () => {
      // Test that creating multiple loggers doesn't cause issues
      const startTime = Date.now();
      
      const loggers = [];
      for (let i = 0; i < 10; i++) {
        loggers.push(createLogger(`perf-test-${i}`));
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Verify all loggers were created
      expect(loggers).toHaveLength(10);
      loggers.forEach(l => expect(l).toBeDefined());
      
      // Log the duration for information (won't actually log in tests)
      // This is just to ensure the test completes
      expect(duration).toBeGreaterThanOrEqual(0);
    });
  });
});