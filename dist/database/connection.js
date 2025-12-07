"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDatabase = connectDatabase;
exports.getSequelizeInstance = getSequelizeInstance;
exports.disconnectDatabase = disconnectDatabase;
const sequelize_1 = require("sequelize");
const config_1 = require("../config");
const logger_1 = require("../utils/logger");
let sequelize;
async function connectDatabase() {
    try {
        const databaseUrl = config_1.config.nodeEnv === 'test' ? config_1.config.databaseTestUrl : config_1.config.databaseUrl;
        sequelize = new sequelize_1.Sequelize(databaseUrl, {
            dialect: 'postgres',
            logging: (msg) => logger_1.logger.debug(msg),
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
        logger_1.logger.info('Database connection established successfully');
        if (config_1.config.nodeEnv === 'development') {
            await sequelize.sync({ alter: true });
            logger_1.logger.info('Database models synchronized');
        }
        return sequelize;
    }
    catch (error) {
        logger_1.logger.error('Unable to connect to the database:', error);
        throw error;
    }
}
function getSequelizeInstance() {
    if (!sequelize) {
        logger_1.logger.error('Database not initialized. Call connectDatabase() first.');
        throw new Error('Database not initialized. Call connectDatabase() first.');
    }
    return sequelize;
}
async function disconnectDatabase() {
    if (sequelize) {
        await sequelize.close();
        logger_1.logger.info('Database connection closed');
    }
}
//# sourceMappingURL=connection.js.map