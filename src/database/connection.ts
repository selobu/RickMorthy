import { Sequelize } from 'sequelize';
import { config } from '../config';
import { logger } from '../utils/logger';

let sequelize: Sequelize;

export async function connectDatabase() {
  try {
    const databaseUrl = config.nodeEnv === 'test' ? config.databaseTestUrl : config.databaseUrl;
    
    sequelize = new Sequelize(databaseUrl, {
      dialect: 'postgres',
      logging: (msg) => logger.debug(msg),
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
    });

    await sequelize.authenticate();
    logger.info('Database connection established successfully');

    // Sync models in development
    if (config.nodeEnv === 'development') {
      await sequelize.sync({ alter: true });
      logger.info('Database models synchronized');
    }

    return sequelize;
  } catch (error) {
    logger.error('Unable to connect to the database:', error);
    throw error;
  }
}

export function getSequelizeInstance(): Sequelize {
  if (!sequelize) {
    logger.error('Database not initialized. Call connectDatabase() first.');
    throw new Error('Database not initialized. Call connectDatabase() first.');
  }
  return sequelize;
}

export async function disconnectDatabase() {
  if (sequelize) {
    await sequelize.close();
    logger.info('Database connection closed');
  }
}