import { Sequelize } from 'sequelize';
import { connectDatabase, getSequelizeInstance, disconnectDatabase } from '../../../database/connection';
import { config } from '../../../config';
import { logger } from '../../../utils/logger';

// Mock the config module
jest.mock('../../../config', () => ({
  config: {
    nodeEnv: 'test',
    databaseUrl: 'postgresql://postgres:postgres@localhost:5432/rick_and_morty_db',
    databaseTestUrl: 'postgresql://postgres:postgres@localhost:5432/rick_and_morty_test_db'
  }
}));

// Mock the logger module
jest.mock('../../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }
}));

// Mock Sequelize
jest.mock('sequelize', () => {
  const mockSequelize = {
    authenticate: jest.fn(),
    sync: jest.fn(),
    close: jest.fn(),
  };
  
  const MockSequelize = jest.fn(() => mockSequelize);
  (MockSequelize as any).Op = {};
  
  return {
    Sequelize: MockSequelize,
    Op: {},
  };
});

describe('Database Connection', () => {
  let mockSequelize: any;
  let mockLogger: jest.Mocked<typeof logger>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockSequelize = new (Sequelize as any)();
    mockLogger = logger as jest.Mocked<typeof logger>;
  });

  describe('connectDatabase', () => {
    it('should connect to database successfully', async () => {
      // Arrange
      mockSequelize.authenticate.mockResolvedValue(undefined);

      // Act
      const result = await connectDatabase();

      // Assert
      expect(Sequelize).toHaveBeenCalledWith(
        config.databaseTestUrl, // Should use test URL in test environment
        expect.objectContaining({
          dialect: 'postgres',
          logging: expect.any(Function),
          pool: {
            max: 10,
            min: 0,
            acquire: 30000,
            idle: 10000,
          },
          define: {
            timestamps: true,
            underscored: true,
          },
        })
      );
      
      expect(mockSequelize.authenticate).toHaveBeenCalled();
      expect(mockLogger.info).toHaveBeenCalledWith('Database connection established successfully');
      expect(result).toBe(mockSequelize);
    });

    it('should use production database URL in production environment', async () => {
      // Arrange
      (config as any).nodeEnv = 'production';
      mockSequelize.authenticate.mockResolvedValue(undefined);

      // Act
      await connectDatabase();

      // Assert
      expect(Sequelize).toHaveBeenCalledWith(
        config.databaseUrl, // Should use production URL
        expect.any(Object)
      );
    });

    it('should use development database URL in development environment', async () => {
      // Arrange
      (config as any).nodeEnv = 'development';
      mockSequelize.authenticate.mockResolvedValue(undefined);

      // Act
      await connectDatabase();

      // Assert
      expect(Sequelize).toHaveBeenCalledWith(
        config.databaseUrl, // Should use development URL
        expect.any(Object)
      );
    });

    it('should sync models in development environment', async () => {
      // Arrange
      (config as any).nodeEnv = 'development';
      mockSequelize.authenticate.mockResolvedValue(undefined);
      mockSequelize.sync.mockResolvedValue(undefined);

      // Act
      await connectDatabase();

      // Assert
      expect(mockSequelize.sync).toHaveBeenCalledWith({ alter: true });
      expect(mockLogger.info).toHaveBeenCalledWith('Database models synchronized');
    });

    it('should not sync models in production environment', async () => {
      // Arrange
      (config as any).nodeEnv = 'production';
      mockSequelize.authenticate.mockResolvedValue(undefined);

      // Act
      await connectDatabase();

      // Assert
      expect(mockSequelize.sync).not.toHaveBeenCalled();
    });

    it('should not sync models in test environment', async () => {
      // Arrange
      (config as any).nodeEnv = 'test';
      mockSequelize.authenticate.mockResolvedValue(undefined);

      // Act
      await connectDatabase();

      // Assert
      expect(mockSequelize.sync).not.toHaveBeenCalled();
    });

    it('should handle database connection errors', async () => {
      // Arrange
      const error = new Error('Connection failed');
      mockSequelize.authenticate.mockRejectedValue(error);

      // Act & Assert
      await expect(connectDatabase()).rejects.toThrow('Connection failed');
      expect(mockLogger.error).toHaveBeenCalledWith('Unable to connect to the database:', error);
    });

    it('should log debug messages when configured', async () => {
      // Arrange
      mockSequelize.authenticate.mockResolvedValue(undefined);

      // Act
      await connectDatabase();

      // Assert
      const sequelizeCall = (Sequelize as jest.Mock).mock.calls[0];
      const loggingFunction = sequelizeCall[1].logging;
      
      // Call the logging function to verify it calls logger.debug
      loggingFunction('Test SQL query');
      expect(mockLogger.debug).toHaveBeenCalledWith('Test SQL query');
    });
  });

  describe('getSequelizeInstance', () => {
    it('should return sequelize instance when initialized', () => {
      // Arrange
      // First connect to initialize sequelize
      (global as any).sequelize = mockSequelize;

      // Act
      const result = getSequelizeInstance();

      // Assert
      expect(result).toBe(mockSequelize);
    });

    it('should throw error when database not initialized', () => {
      // Arrange
      // Clear the global sequelize instance
      (global as any).sequelize = undefined;

      // Act & Assert
      expect(() => getSequelizeInstance()).toThrow('Database not initialized. Call connectDatabase() first.');
    });
  });

  describe('disconnectDatabase', () => {
    it('should close database connection when sequelize exists', async () => {
      // Arrange
      (global as any).sequelize = mockSequelize;
      mockSequelize.close.mockResolvedValue(undefined);

      // Act
      await disconnectDatabase();

      // Assert
      expect(mockSequelize.close).toHaveBeenCalled();
      expect(mockLogger.info).toHaveBeenCalledWith('Database connection closed');
    });

    it('should not attempt to close when sequelize does not exist', async () => {
      // Arrange
      (global as any).sequelize = undefined;

      // Act
      await disconnectDatabase();

      // Assert
      expect(mockSequelize.close).not.toHaveBeenCalled();
      expect(mockLogger.info).not.toHaveBeenCalled();
    });

    it('should handle errors when closing connection', async () => {
      // Arrange
      (global as any).sequelize = mockSequelize;
      const error = new Error('Close failed');
      mockSequelize.close.mockRejectedValue(error);

      // Act & Assert - Should not throw
      await expect(disconnectDatabase()).resolves.not.toThrow();
    });
  });

  describe('integration', () => {
    it('should maintain singleton instance across calls', async () => {
      // Arrange
      mockSequelize.authenticate.mockResolvedValue(undefined);

      // Act
      const result1 = await connectDatabase();
      const result2 = getSequelizeInstance();

      // Assert
      expect(result1).toBe(mockSequelize);
      expect(result2).toBe(mockSequelize);
      expect(Sequelize).toHaveBeenCalledTimes(1); // Should only create one instance
    });

    it('should allow disconnect and reconnect', async () => {
      // Arrange
      mockSequelize.authenticate.mockResolvedValue(undefined);
      mockSequelize.close.mockResolvedValue(undefined);

      // Act
      await connectDatabase();
      await disconnectDatabase();
      await connectDatabase();

      // Assert
      expect(Sequelize).toHaveBeenCalledTimes(2); // Should create new instance after disconnect
      expect(mockSequelize.close).toHaveBeenCalledTimes(1);
      expect(mockSequelize.authenticate).toHaveBeenCalledTimes(2);
    });
  });
});