"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
require("reflect-metadata");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const express4_1 = require("@as-integrations/express4");
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const yaml_1 = __importDefault(require("yaml"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const logger_1 = require("./utils/logger");
const logger_2 = require("./middleware/logger");
const errorHandler_1 = require("./middleware/errorHandler");
const server_1 = require("./graphql/server");
const connection_1 = require("./database/connection");
const redis_1 = require("./cache/redis");
const scheduler_1 = require("./jobs/scheduler");
const config_1 = require("./config");
const context_1 = require("./graphql/context");
async function createApp() {
    const app = (0, express_1.default)();
    const logger = (0, logger_1.createLogger)('app');
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)());
    app.use((0, compression_1.default)());
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    app.use(logger_2.requestLogger);
    app.get('/health', (_req, res) => {
        res.json({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            service: 'rick-and-morty-api',
            version: process.env.npm_package_version || '1.0.0'
        });
    });
    try {
        const openApiPath = path_1.default.join(__dirname, 'docs', 'openapi.yaml');
        const openApiContent = fs_1.default.readFileSync(openApiPath, 'utf8');
        const swaggerDocument = yaml_1.default.parse(openApiContent);
        app.use('/api-docs', swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swaggerDocument, {
            explorer: true,
            customCss: '.swagger-ui .topbar { display: none }',
            customSiteTitle: 'Rick and Morty API Documentation',
            swaggerOptions: {
                persistAuthorization: true,
                displayRequestDuration: true,
                defaultModelsExpandDepth: 2,
                defaultModelExpandDepth: 2,
                docExpansion: 'list',
                filter: true,
                showExtensions: true,
                showCommonExtensions: true,
            }
        }));
        app.get('/api-docs/json', (_req, res) => {
            res.json(swaggerDocument);
        });
        app.get('/api-docs/yaml', (_req, res) => {
            res.setHeader('Content-Type', 'text/yaml');
            res.send(openApiContent);
        });
        logger.info('API documentation available at /api-docs');
    }
    catch (error) {
        logger.warn('Failed to load API documentation:', error);
    }
    try {
        logger.info('Connecting to database...');
        await (0, connection_1.connectDatabase)();
        logger.info('Database connected successfully');
        logger.info('Connecting to Redis...');
        await (0, redis_1.connectRedis)();
        logger.info('Redis connected successfully');
        logger.info('Setting up GraphQL server...');
        const apolloServer = await (0, server_1.createApolloServer)();
        await apolloServer.start();
        app.use('/graphql', (0, cors_1.default)(), express_1.default.json(), (0, express4_1.expressMiddleware)(apolloServer, {
            context: async ({ req, res }) => {
                const redis = (0, redis_1.getCacheService)()?.getClient();
                const db = (0, connection_1.getSequelizeInstance)();
                if (!redis) {
                    throw new Error('Redis client not available');
                }
                return (0, context_1.createContext)(req, res, redis, db);
            },
        }));
        logger.info(`GraphQL server ready at http://localhost:${config_1.config.port}/graphql`);
        if (config_1.config.enableCronJobs) {
            logger.info('Starting cron jobs...');
            (0, scheduler_1.startCronJobs)();
        }
        app.use(errorHandler_1.errorHandler);
        logger.info(`Server starting on port ${config_1.config.port}`);
        return app;
    }
    catch (error) {
        logger.error('Failed to initialize application:', error);
        throw error;
    }
}
if (require.main === module) {
    (async () => {
        try {
            const app = await createApp();
            const port = process.env.PORT || 3000;
            app.listen(port, () => {
                console.log(`🚀 Server ready at http://localhost:${port}`);
                console.log(`🚀 GraphQL endpoint: http://localhost:${port}/graphql`);
            });
        }
        catch (error) {
            console.error('Failed to start server:', error);
            process.exit(1);
        }
    })();
}
//# sourceMappingURL=app.js.map