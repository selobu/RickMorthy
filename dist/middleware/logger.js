"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestLogger = requestLogger;
exports.graphqlLogger = graphqlLogger;
const logger_1 = require("../utils/logger");
function requestLogger(req, res, next) {
    const start = Date.now();
    const { method, originalUrl, ip } = req;
    logger_1.logger.info(`Request started: ${method} ${originalUrl} from ${ip}`);
    if (req.body && req.body.operationName) {
        logger_1.logger.debug(`GraphQL operation: ${req.body.operationName}`);
    }
    res.on('finish', () => {
        const duration = Date.now() - start;
        const { statusCode } = res;
        const contentLength = res.get('content-length') || '0';
        const logLevel = statusCode >= 400 ? 'warn' : 'info';
        const message = `Request completed: ${method} ${originalUrl} ${statusCode} ${contentLength}b ${duration}ms`;
        logger_1.logger.log(logLevel, message, {
            method,
            url: originalUrl,
            status: statusCode,
            duration,
            contentLength,
            ip,
        });
    });
    next();
}
function graphqlLogger(info) {
    const { operationName, variables } = info;
    const start = Date.now();
    return {
        didEncounterErrors: (errors) => {
            const duration = Date.now() - start;
            if (errors.length > 0) {
                logger_1.logger.error(`GraphQL error in ${operationName}:`, {
                    operationName,
                    duration,
                    variables,
                    errors: errors.map(e => e.message),
                });
            }
        },
        willSendResponse: (response) => {
            const duration = Date.now() - start;
            logger_1.logger.info(`GraphQL operation ${operationName} completed in ${duration}ms`, {
                operationName,
                duration,
                variables,
                hasErrors: response.errors && response.errors.length > 0,
            });
        },
    };
}
//# sourceMappingURL=logger.js.map