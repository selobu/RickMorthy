"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.createLogger = createLogger;
const winston_1 = __importDefault(require("winston"));
const config_1 = require("../config");
const { combine, timestamp, printf, colorize, errors } = winston_1.default.format;
const safeStringify = (obj, indent = 2) => {
    const seen = new WeakSet();
    const replacer = (_key, value) => {
        if (value === null || value === undefined) {
            return value;
        }
        if (typeof value === 'object' && value !== null) {
            if (seen.has(value)) {
                return `[Circular Reference: ${value.constructor?.name || 'Object'}]`;
            }
            seen.add(value);
            if (value.constructor) {
                const constructorName = value.constructor.name;
                if (['Sequelize', 'PostgresDialect', 'QueryInterface', 'Model', 'Association'].includes(constructorName)) {
                    return `[${constructorName} instance]`;
                }
            }
        }
        return value;
    };
    try {
        return JSON.stringify(obj, replacer, indent);
    }
    catch (error) {
        const safeObj = {};
        if (obj && typeof obj === 'object') {
            const safeKeys = ['message', 'name', 'stack', 'code', 'sql', 'parameters', 'original'];
            safeKeys.forEach(key => {
                if (obj[key] !== undefined) {
                    safeObj[key] = obj[key];
                }
            });
            if (obj instanceof Error) {
                safeObj.name = obj.name;
                safeObj.message = obj.message;
                safeObj.stack = obj.stack;
            }
        }
        return JSON.stringify(safeObj, null, indent);
    }
};
const logFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
    const cleanMeta = {};
    const safeProperties = ['service', 'timestamp', 'level', 'message', 'stack', 'code', 'sql', 'parameters'];
    Object.keys(meta).forEach(key => {
        const value = meta[key];
        if (value && typeof value === 'object') {
            if (value.constructor) {
                const constructorName = value.constructor.name;
                if (['Sequelize', 'PostgresDialect', 'QueryInterface'].includes(constructorName)) {
                    cleanMeta[key] = `[${constructorName} instance]`;
                    return;
                }
            }
        }
        if (safeProperties.includes(key) ||
            (typeof value !== 'object' && typeof value !== 'function')) {
            cleanMeta[key] = value;
        }
    });
    const metaString = Object.keys(cleanMeta).length ? ` ${safeStringify(cleanMeta)}` : '';
    const stackString = stack ? `\n${stack}` : '';
    return `${timestamp} [${level}]: ${message}${metaString}${stackString}`;
});
function createLogger(service) {
    const logger = winston_1.default.createLogger({
        level: config_1.config.logLevel,
        defaultMeta: { service },
        format: combine(errors({ stack: true }), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
        transports: [
            new winston_1.default.transports.Console({
                format: combine(colorize(), logFormat),
            }),
            new winston_1.default.transports.File({
                filename: 'logs/error.log',
                level: 'error',
                maxsize: 5242880,
                maxFiles: 5,
            }),
            new winston_1.default.transports.File({
                filename: 'logs/combined.log',
                maxsize: 5242880,
                maxFiles: 5,
            }),
        ],
    });
    logger.exceptions.handle(new winston_1.default.transports.File({ filename: 'logs/exceptions.log' }));
    return logger;
}
exports.logger = createLogger('app');
//# sourceMappingURL=logger.js.map