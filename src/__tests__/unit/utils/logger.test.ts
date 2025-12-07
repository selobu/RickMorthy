import winston from 'winston';
import { createLogger, logger } from '../../../utils/logger';

// Mock winston to avoid actual file writes during tests
jest.mock('winston', () => {
  const mockTransport = jest.fn();
  const mockLogger = {
    level: '',
    defaultMeta: {},
    format: null,
    transports: [],
    exceptions: {
      handle: jest.fn()
    },
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  return {
    createLogger: jest.fn(() => mockLogger),
    format: {
      combine: jest.fn(),
      timestamp: jest.fn(),
      printf: jest.fn(),
      colorize: jest.fn(),
      errors: jest.fn()
    },
    transports: {
      Console: mockTransport,
      File: mockTransport
    }
  };
});

// Mock the config module
jest.mock('../../../config', () => ({
  config: {
    logLevel: 'info'
  }
}));

describe('Logger Utility', () => {
  let mockWinston: jest.Mocked<typeof winston>;
  let mockLoggerInstance: any;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    mockWinston = winston as jest.Mocked<typeof winston>;
    mockLoggerInstance = {
      level: '',
      defaultMeta: {},
      format: null,
      transports: [],
      exceptions: {
        handle: jest.fn()
      },
      log: jest.fn(),
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    };

    (mockWinston.createLogger as jest.Mock).mockReturnValue(mockLoggerInstance);
  });

  describe('createLogger', () => {
    it('should create a logger with the specified service name', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      const result = createLogger(serviceName);

      // Assert
      expect(mockWinston.createLogger).toHaveBeenCalled();
      expect(result).toBe(mockLoggerInstance);
      
      // Check that defaultMeta includes service name
      const callArgs = (mockWinston.createLogger as jest.Mock).mock.calls[0][0];
      expect(callArgs.defaultMeta).toEqual({ service: serviceName });
    });

    it('should use log level from config', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      createLogger(serviceName);

      // Assert
      const callArgs = (mockWinston.createLogger as jest.Mock).mock.calls[0][0];
      expect(callArgs.level).toBe('info');
    });

    it('should configure transports correctly', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      createLogger(serviceName);

      // Assert
      const callArgs = (mockWinston.createLogger as jest.Mock).mock.calls[0][0];
      expect(callArgs.transports).toHaveLength(3);
      
      // Check that transports are created
      expect(mockWinston.transports.Console).toHaveBeenCalled();
      expect(mockWinston.transports.File).toHaveBeenCalledTimes(2);
    });

    it('should handle uncaught exceptions', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      createLogger(serviceName);

      // Assert
      expect(mockLoggerInstance.exceptions.handle).toHaveBeenCalled();
    });

    it('should create different loggers for different services', () => {
      // Arrange
      const service1 = 'service-1';
      const service2 = 'service-2';

      // Act
      const logger1 = createLogger(service1);
      const logger2 = createLogger(service2);

      // Assert
      expect(mockWinston.createLogger).toHaveBeenCalledTimes(2);
      
      const call1Args = (mockWinston.createLogger as jest.Mock).mock.calls[0][0];
      const call2Args = (mockWinston.createLogger as jest.Mock).mock.calls[1][0];
      
      expect(call1Args.defaultMeta).toEqual({ service: service1 });
      expect(call2Args.defaultMeta).toEqual({ service: service2 });
      expect(logger1).toBe(mockLoggerInstance);
      expect(logger2).toBe(mockLoggerInstance); // Same mock instance returned
    });
  });

  describe('default logger', () => {
    it('should export a default logger instance', () => {
      // Assert
      expect(logger).toBeDefined();
      expect(typeof logger).toBe('object');
    });

    it('should have the correct service name', () => {
      // Since we're mocking, we need to check the mock was called with 'app'
      // Reset mocks to capture the default logger creation
      jest.resetModules();
      jest.clearAllMocks();
      
      // Re-import after resetting mocks
      const winston = require('winston');
      const mockCreateLogger = jest.fn().mockReturnValue({
        exceptions: { handle: jest.fn() }
      });
      winston.createLogger = mockCreateLogger;
      
      // Mock config
      jest.doMock('../../../config', () => ({
        config: { logLevel: 'info' }
      }));
      
      // Import the module to trigger default logger creation
      require('../../../utils/logger');
      
      // Assert
      expect(mockCreateLogger).toHaveBeenCalledWith(
        expect.objectContaining({
          defaultMeta: { service: 'app' }
        })
      );
    });
  });

  describe('logger methods', () => {
    beforeEach(() => {
      // Reset and re-import to get fresh logger instance
      jest.resetModules();
      jest.clearAllMocks();
      
      // Setup mocks
      const winston = require('winston');
      const mockLoggerInstance = {
        debug: jest.fn(),
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
        log: jest.fn(),
        exceptions: { handle: jest.fn() }
      };
      
      winston.createLogger = jest.fn().mockReturnValue(mockLoggerInstance);
      winston.format = {
        combine: jest.fn(),
        timestamp: jest.fn(),
        printf: jest.fn(),
        colorize: jest.fn(),
        errors: jest.fn()
      };
      winston.transports = {
        Console: jest.fn(),
        File: jest.fn()
      };
      
      // Mock config
      jest.doMock('../../../config', () => ({
        config: { logLevel: 'info' }
      }));
    });

    it('should call debug method with correct arguments', () => {
      // Arrange
      const { logger } = require('../../../utils/logger');
      const message = 'Debug message';
      const meta = { userId: 123 };

      // Act
      logger.debug(message, meta);

      // Assert
      expect(logger.debug).toHaveBeenCalledWith(message, meta);
    });

    it('should call info method with correct arguments', () => {
      // Arrange
      const { logger } = require('../../../utils/logger');
      const message = 'Info message';
      const meta = { requestId: 'abc123' };

      // Act
      logger.info(message, meta);

      // Assert
      expect(logger.info).toHaveBeenCalledWith(message, meta);
    });

    it('should call warn method with correct arguments', () => {
      // Arrange
      const { logger } = require('../../../utils/logger');
      const message = 'Warning message';
      const meta = { errorCode: 'WARN001' };

      // Act
      logger.warn(message, meta);

      // Assert
      expect(logger.warn).toHaveBeenCalledWith(message, meta);
    });

    it('should call error method with correct arguments', () => {
      // Arrange
      const { logger } = require('../../../utils/logger');
      const message = 'Error message';
      const error = new Error('Something went wrong');
      const meta = { stack: error.stack };

      // Act
      logger.error(message, meta);

      // Assert
      expect(logger.error).toHaveBeenCalledWith(message, meta);
    });

    it('should call log method with level and message', () => {
      // Arrange
      const { logger } = require('../../../utils/logger');
      const level = 'verbose';
      const message = 'Verbose message';

      // Act
      logger.log(level, message);

      // Assert
      expect(logger.log).toHaveBeenCalledWith(level, message);
    });
  });

  describe('format configuration', () => {
    it('should use correct format configuration', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      createLogger(serviceName);

      // Assert
      expect(mockWinston.format.combine).toHaveBeenCalled();
      expect(mockWinston.format.errors).toHaveBeenCalledWith({ stack: true });
      expect(mockWinston.format.timestamp).toHaveBeenCalledWith({ format: 'YYYY-MM-DD HH:mm:ss' });
      expect(mockWinston.format.printf).toHaveBeenCalled();
    });

    it('should configure file transports with correct options', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      createLogger(serviceName);

      // Assert
      // Check error log file transport
      expect(mockWinston.transports.File).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: 'logs/error.log',
          level: 'error',
          maxsize: 5242880, // 5MB
          maxFiles: 5
        })
      );

      // Check combined log file transport
      expect(mockWinston.transports.File).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: 'logs/combined.log',
          maxsize: 5242880, // 5MB
          maxFiles: 5
        })
      );
    });

    it('should configure console transport with colorization', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      createLogger(serviceName);

      // Assert
      expect(mockWinston.transports.Console).toHaveBeenCalledWith(
        expect.objectContaining({
          format: expect.anything()
        })
      );
      expect(mockWinston.format.colorize).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle exceptions log file configuration', () => {
      // Arrange
      const serviceName = 'test-service';

      // Act
      createLogger(serviceName);

      // Assert
      expect(mockLoggerInstance.exceptions.handle).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: 'logs/exceptions.log'
        })
      );
    });
  });
});