import { Request, Response, NextFunction } from 'express';
import { requestLogger, graphqlLogger } from '../../../middleware/logger';

// Mock the logger utility
jest.mock('../../../utils/logger', () => ({
  logger: {
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    log: jest.fn()
  }
}));

import { logger } from '../../../utils/logger';

describe('Request Logger Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;
  let mockLogger: jest.Mocked<typeof logger>;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Setup mock request
    mockRequest = {
      method: 'GET',
      originalUrl: '/api/characters',
      ip: '127.0.0.1',
      body: {}
    };

    // Setup mock response
    mockResponse = {
      statusCode: 200,
      get: jest.fn(),
      on: jest.fn()
    };

    // Setup mock next function
    mockNext = jest.fn();

    // Get the mocked logger
    mockLogger = logger as jest.Mocked<typeof logger>;
  });

  describe('requestLogger', () => {
    it('should log request start and call next', () => {
      // Arrange
      const startSpy = jest.spyOn(Date, 'now').mockReturnValue(1000);

      // Act
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockLogger.info).toHaveBeenCalledWith(
        'Request started: GET /api/characters from 127.0.0.1'
      );
      expect(mockNext).toHaveBeenCalled();
      
      // Cleanup
      startSpy.mockRestore();
    });

    it('should log GraphQL operation when present in request body', () => {
      // Arrange
      mockRequest.body = {
        operationName: 'GetCharacters'
      };

      // Act
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockLogger.debug).toHaveBeenCalledWith(
        'GraphQL operation: GetCharacters'
      );
    });

    it('should log request completion with correct details', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      const duration = endTime - startTime;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime) // For start time
        .mockReturnValueOnce(endTime); // For finish time

      (mockResponse.get as jest.Mock).mockReturnValue('1024');
      (mockResponse.on as jest.Mock).mockImplementation((event, callback) => {
        if (event === 'finish') {
          callback();
        }
      });

      // Act
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert - Check that finish event handler was set up
      expect(mockResponse.on).toHaveBeenCalledWith('finish', expect.any(Function));

      // Trigger the finish event handler
      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      finishCallback();

      // Assert - Check the log message
      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'Request completed: GET /api/characters 200 1024b 100ms',
        {
          method: 'GET',
          url: '/api/characters',
          status: 200,
          duration: 100,
          contentLength: '1024',
          ip: '127.0.0.1'
        }
      );
    });

    it('should log warnings for error status codes (4xx, 5xx)', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      mockResponse.statusCode = 404;
      (mockResponse.get as jest.Mock).mockReturnValue('512');
      (mockResponse.on as jest.Mock).mockImplementation((event, callback) => {
        if (event === 'finish') {
          callback();
        }
      });

      // Act
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Trigger the finish event handler
      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      finishCallback();

      // Assert - Should use warn level for 404
      expect(mockLogger.log).toHaveBeenCalledWith(
        'warn',
        'Request completed: GET /api/characters 404 512b 100ms',
        expect.any(Object)
      );
    });

    it('should handle missing content-length header', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      (mockResponse.get as jest.Mock).mockReturnValue(null);
      (mockResponse.on as jest.Mock).mockImplementation((event, callback) => {
        if (event === 'finish') {
          callback();
        }
      });

      // Act
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Trigger the finish event handler
      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      finishCallback();

      // Assert - Should use 0 when content-length is missing
      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'Request completed: GET /api/characters 200 0b 100ms',
        expect.objectContaining({
          contentLength: '0'
        })
      );
    });

    it('should handle different HTTP methods and URLs', () => {
      // Arrange
      mockRequest.method = 'POST';
      mockRequest.originalUrl = '/api/characters/1/comments';
      mockRequest.ip = '192.168.1.100';

      // Act
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockLogger.info).toHaveBeenCalledWith(
        'Request started: POST /api/characters/1/comments from 192.168.1.100'
      );
    });

    it('should handle IPv6 addresses', () => {
      // Arrange
      mockRequest.ip = '::1';

      // Act
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockLogger.info).toHaveBeenCalledWith(
        'Request started: GET /api/characters from ::1'
      );
    });
  });

  describe('graphqlLogger', () => {
    it('should create GraphQL logger with correct structure', () => {
      // Arrange
      const mockInfo = {
        operationName: 'GetCharacter',
        variables: { id: '1' }
      };

      // Act
      const result = graphqlLogger(mockInfo);

      // Assert
      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
      expect(result.didEncounterErrors).toBeDefined();
      expect(result.willSendResponse).toBeDefined();
    });

    it('should log GraphQL errors when they occur', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      const duration = endTime - startTime;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      const mockInfo = {
        operationName: 'GetCharacter',
        variables: { id: '1' }
      };

      const errors = [
        new Error('Character not found'),
        new Error('Database connection failed')
      ];

      // Act
      const logger = graphqlLogger(mockInfo);
      logger.didEncounterErrors(errors);

      // Assert
      expect(mockLogger.error).toHaveBeenCalledWith(
        `GraphQL error in GetCharacter:`,
        {
          operationName: 'GetCharacter',
          duration: 100,
          errors: ['Character not found', 'Database connection failed']
        }
      );
    });

    it('should log GraphQL operation completion', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      const duration = endTime - startTime;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      const mockInfo = {
        operationName: 'SearchCharacters',
        variables: { name: 'Rick' }
      };

      const response = {
        errors: null
      };

      // Act
      const logger = graphqlLogger(mockInfo);
      logger.willSendResponse(response);

      // Assert
      expect(mockLogger.info).toHaveBeenCalledWith(
        `GraphQL operation SearchCharacters completed in 100ms`,
        {
          operationName: 'SearchCharacters',
          duration: 100,
          hasErrors: false
        }
      );
    });

    it('should handle GraphQL operations with errors in response', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      const mockInfo = {
        operationName: 'UpdateCharacter',
        variables: { id: '1', name: 'New Name' }
      };

      const response = {
        errors: [{ message: 'Validation failed' }]
      };

      // Act
      const logger = graphqlLogger(mockInfo);
      logger.willSendResponse(response);

      // Assert
      expect(mockLogger.info).toHaveBeenCalledWith(
        `GraphQL operation UpdateCharacter completed in 100ms`,
        {
          operationName: 'UpdateCharacter',
          duration: 100,
          hasErrors: true
        }
      );
    });

    it('should handle GraphQL operations without operationName', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      const mockInfo = {
        operationName: undefined,
        variables: {}
      };

      const errors = [new Error('Unknown operation')];

      // Act
      const logger = graphqlLogger(mockInfo);
      logger.didEncounterErrors(errors);

      // Assert
      expect(mockLogger.error).toHaveBeenCalledWith(
        `GraphQL error in undefined:`,
        {
          operationName: undefined,
          duration: 100,
          errors: ['Unknown operation']
        }
      );
    });

    it('should handle empty errors array', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      const mockInfo = {
        operationName: 'GetCharacter',
        variables: { id: '1' }
      };

      const errors: any[] = [];

      // Act
      const logger = graphqlLogger(mockInfo);
      logger.didEncounterErrors(errors);

      // Assert
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('should handle complex GraphQL variables', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(startTime)
        .mockReturnValueOnce(endTime);

      const mockInfo = {
        operationName: 'ComplexQuery',
        variables: {
          filter: {
            status: 'Alive',
            species: ['Human', 'Alien'],
            page: 1,
            limit: 20
          }
        }
      };

      const response = {
        errors: null
      };

      // Act
      const logger = graphqlLogger(mockInfo);
      logger.willSendResponse(response);

      // Assert
      expect(mockLogger.info).toHaveBeenCalledWith(
        `GraphQL operation ComplexQuery completed in 100ms`,
        {
          operationName: 'ComplexQuery',
          duration: 100,
          hasErrors: false
        }
      );
    });
  });

  describe('integration between requestLogger and graphqlLogger', () => {
    it('should work together without conflicts', () => {
      // Arrange
      const startTime = 1000;
      const endTime = 1100;
      
      jest.spyOn(Date, 'now')
        .mockReturnValue(startTime);

      // Setup request with GraphQL operation
      mockRequest.body = {
        operationName: 'GetCharacter',
        variables: { id: '1' }
      };

      (mockResponse.on as jest.Mock).mockImplementation((event, callback) => {
        if (event === 'finish') {
          callback();
        }
      });

      // Act - Use both loggers
      requestLogger(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      const graphqlLoggerInstance = graphqlLogger(mockRequest.body);
      
      // Update time for GraphQL logger
      jest.spyOn(Date, 'now').mockReturnValue(endTime);
      graphqlLoggerInstance.willSendResponse({ errors: null });

      // Assert
      expect(mockLogger.debug).toHaveBeenCalledWith(
        'GraphQL operation: GetCharacter'
      );
      expect(mockLogger.info).toHaveBeenCalledWith(
        'Request started: GET /api/characters from 127.0.0.1'
      );
      expect(mockLogger.info).toHaveBeenCalledWith(
        'GraphQL operation GetCharacter completed in 100ms',
        expect.any(Object)
      );
    });
  });
});