import winston from 'winston';
import { config } from '../config';

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Safe JSON stringify function that handles circular references
const safeStringify = (obj: any, indent = 2): string => {
  const seen = new WeakSet();
  
  const replacer = (_key: string, value: any): any => {
    // Handle null and undefined
    if (value === null || value === undefined) {
      return value;
    }
    
    // Handle circular references
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return `[Circular Reference: ${value.constructor?.name || 'Object'}]`;
      }
      seen.add(value);
      
      // Handle common Sequelize objects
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
  } catch (error) {
    // Fallback: stringify only safe properties
    const safeObj: any = {};
    if (obj && typeof obj === 'object') {
      // Extract only safe properties
      const safeKeys = ['message', 'name', 'stack', 'code', 'sql', 'parameters', 'original'];
      safeKeys.forEach(key => {
        if (obj[key] !== undefined) {
          safeObj[key] = obj[key];
        }
      });
      
      // If it's an Error object, include its properties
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
  // Clean meta object to remove problematic properties
  const cleanMeta: any = {};
  
  // Only include safe properties from meta
  const safeProperties = ['service', 'timestamp', 'level', 'message', 'stack', 'code', 'sql', 'parameters'];
  
  Object.keys(meta).forEach(key => {
    const value = meta[key];
    
    // Skip problematic objects
    if (value && typeof value === 'object') {
      if (value.constructor) {
        const constructorName = value.constructor.name;
        // Skip Sequelize-related objects
        if (['Sequelize', 'PostgresDialect', 'QueryInterface'].includes(constructorName)) {
          cleanMeta[key] = `[${constructorName} instance]`;
          return;
        }
      }
    }
    
    // Include safe properties
    if (safeProperties.includes(key) || 
        (typeof value !== 'object' && typeof value !== 'function')) {
      cleanMeta[key] = value;
    }
  });
  
  const metaString = Object.keys(cleanMeta).length ? ` ${safeStringify(cleanMeta)}` : '';
  const stackString = stack ? `\n${stack}` : '';
  return `${timestamp} [${level}]: ${message}${metaString}${stackString}`;
});

export function createLogger(service: string) {
  const logger = winston.createLogger({
    level: config.logLevel,
    defaultMeta: { service },
    format: combine(
      errors({ stack: true }),
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      logFormat
    ),
    transports: [
      new winston.transports.Console({
        format: combine(
          colorize(),
          logFormat
        ),
      }),
      new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        maxsize: 5242880, // 5MB
        maxFiles: 5,
      }),
      new winston.transports.File({
        filename: 'logs/combined.log',
        maxsize: 5242880, // 5MB
        maxFiles: 5,
      }),
    ],
  });

  // Handle uncaught exceptions
  logger.exceptions.handle(
    new winston.transports.File({ filename: 'logs/exceptions.log' })
  );

  return logger;
}

// Default application logger
export const logger = createLogger('app');