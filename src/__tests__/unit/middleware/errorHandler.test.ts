import { Request, Response, NextFunction } from 'express';
import { AppError, errorHandler, notFoundHandler } from '../../../middleware/errorHandler';
import { logger } from '../../../utils/logger';

// Mock the logger module
jest.mock('../../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    log: jest.fn(),
  }
}));

describe('Error Handler Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;
  let mockLogger: jest.Mocked<typeof logger>;
  let jsonResponse: any;
  let statusResponse: any;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Setup mock request
    mockRequest = {
      originalUrl: '/api/characters',
      method: 'GET',
      ip: '127.0.0.1',
    };

    // Setup mock response
    jsonResponse = jest.fn();
    statusResponse = { json: jsonResponse };
    
    mockResponse = {
      status: jest.fn().mockReturnValue(statusResponse),
      json: jsonResponse,
    };

    // Setup mock next function
    mockNext = jest.fn();

    // Get the mocked logger
    mockLogger = logger as jest.Mocked<typeof logger>;
  });

  describe('AppError Class', () => {
    it('should create AppError with correct properties', () => {
      // Arrange
      const message = 'Test error';
      const statusCode = 400;

      // Act
      const error = new AppError(message, statusCode);

      // Assert
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe(message);
      expect(error.statusCode).toBe(statusCode);
      expect(error.isOperational).toBe(true);
      expect(error.stack).toBeDefined();
    });

    it('should capture stack trace', () => {
      // Arrange
      const captureSpy = jest.spyOn(Error, 'captureStackTrace');

      // Act
      new AppError('Test error', 400);

      // Assert
      expect(captureSpy).toHaveBeenCalled();

      // Cleanup
      captureSpy.mockRestore();
    });
  });

  describe('errorHandler', () => {
    it('should handle AppError instances correctly', () => {
      // Arrange
      const error = new AppError('Bad request', 400);

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(jsonResponse).toHaveBeenCalledWith({
        error: {
          message: 'Bad request',
          statusCode: 400,
          timestamp: expect.any(String),
          path: '/api/characters',
        },
      });
      expect(mockLogger.warn).toHaveBeenCalledWith(
        'Error: Bad request',
        expect.objectContaining({
          statusCode: 400,
          isOperational: true,
          url: '/api/characters',
          method: 'GET',
          ip: '127.0.0.1',
        })
      );
    });

    it('should handle generic Error instances', () => {
      // Arrange
      const error = new Error('Generic error');

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(jsonResponse).toHaveBeenCalledWith({
        error: {
          message: 'Internal server error',
          statusCode: 500,
          timestamp: expect.any(String),
          path: '/api/characters',
        },
      });
      expect(mockLogger.error).toHaveBeenCalledWith(
        'Error: Generic error',
        expect.objectContaining({
          statusCode: 500,
          isOperational: false,
        })
      );
    });

    it('should handle ValidationError', () => {
      // Arrange
      const error = new Error('Validation failed');
      error.name = 'ValidationError';

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(jsonResponse).toHaveBeenCalledWith({
        error: {
          message: 'Validation failed',
          statusCode: 400,
          timestamp: expect.any(String),
          path: '/api/characters',
        },
      });
      expect(mockLogger.warn).toHaveBeenCalled();
    });

    it('should handle SequelizeValidationError', () => {
      // Arrange
      const error = new Error('Database validation failed');
      error.name = 'SequelizeValidationError';

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(jsonResponse).toHaveBeenCalledWith({
        error: {
          message: 'Database validation error',
          statusCode: 400,
          timestamp: expect.any(String),
          path: '/api/characters',
        },
      });
      expect(mockLogger.warn).toHaveBeenCalled();
    });

    it('should handle SequelizeUniqueConstraintError', () => {
      // Arrange
      const error = new Error('Duplicate entry');
      error.name = 'SequelizeUniqueConstraintError';

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(jsonResponse).toHaveBeenCalledWith({
        error: {
          message: 'Database validation error',
          statusCode: 400,
          timestamp: expect.any(String),
          path: '/api/characters',
        },
      });
      expect(mockLogger.warn).toHaveBeenCalled();
    });

    it('should include stack trace in logs for operational errors', () => {
      // Arrange
      const error = new AppError('Test error', 400);
      error.stack = 'Error stack trace';

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockLogger.warn).toHaveBeenCalledWith(
        'Error: Test error',
        expect.objectContaining({
          stack: 'Error stack trace',
        })
      );
    });

    it('should include stack trace in logs for non-operational errors', () => {
      // Arrange
      const error = new Error('Generic error');
      error.stack = 'Generic stack trace';

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockLogger.error).toHaveBeenCalledWith(
        'Error: Generic error',
        expect.objectContaining({
          stack: 'Generic stack trace',
        })
      );
    });

    it('should handle errors without stack trace', () => {
      // Arrange
      const error = new Error('No stack error');
      error.stack = undefined;

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockLogger.error).toHaveBeenCalledWith(
        'Error: No stack error',
        expect.objectContaining({
          stack: undefined,
        })
      );
    });

    it('should handle different HTTP methods and URLs', () => {
      // Arrange
      mockRequest.method = 'POST';
      mockRequest.originalUrl = '/api/characters/1';
      mockRequest.ip = '192.168.1.100';
      
      const error = new AppError('Not found', 404);

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockLogger.warn).toHaveBeenCalledWith(
        'Error: Not found',
        expect.objectContaining({
          url: '/api/characters/1',
          method: 'POST',
          ip: '192.168.1.100',
        })
      );
      expect(jsonResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            path: '/api/characters/1',
          }),
        })
      );
    });

    it('should handle IPv6 addresses', () => {
      // Arrange
      mockRequest.ip = '::1';
      const error = new AppError('Test error', 400);

      // Act
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockLogger.warn).toHaveBeenCalledWith(
        'Error: Test error',
        expect.objectContaining({
          ip: '::1',
        })
      );
    });
  });

  describe('notFoundHandler', () => {
    it('should return 404 response for non-existent routes', () => {
      // Arrange
      mockRequest.originalUrl = '/api/non-existent';

      // Act
      notFoundHandler(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(jsonResponse).toHaveBeenCalledWith({
        error: {
          message: 'Route /api/non-existent not found',
          statusCode: 404,
          timestamp: expect.any(String),
        },
      });
    });

    it('should handle different route patterns', () => {
      // Arrange
      mockRequest.originalUrl = '/graphql';

      // Act
      notFoundHandler(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(jsonResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Route /graphql not found',
          }),
        })
      );
    });

    it('should not call logger', () => {
      // Arrange
      mockRequest.originalUrl = '/api/test';

      // Act
      notFoundHandler(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(mockLogger.error).not.toHaveBeenCalled();
      expect(mockLogger.warn).not.toHaveBeenCalled();
      expect(mockLogger.info).not.toHaveBeenCalled();
    });
  });

  describe('integration', () => {
    it('should handle error chain correctly', () => {
      // Arrange
      const validationError = new Error('Field validation failed');
      validationError.name = 'ValidationError';

      // Act
      errorHandler(validationError, mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(jsonResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Field validation failed',
            statusCode: 400,
          }),
        })
      );
    });

    it('should maintain consistent error response format', () => {
      // Arrange
      const errors = [
        new AppError('Bad request', 400),
        new Error('Generic error'),
        new Error('Validation error'),
      ];
      errors[2].name = 'ValidationError';

      // Act & Assert for each error type
      errors.forEach((error, index) => {
        jest.clearAllMocks();
        
        errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

        expect(mockResponse.status).toHaveBeenCalled();
        expect(jsonResponse).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              message: expect.any(String),
              statusCode: expect.any(Number),
              timestamp: expect.any(String),
              path: '/api/characters',
            }),
          })
        );
      });
    });
  });
});