import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const { method, originalUrl, ip } = req;

  // Log request start
  logger.info(`Request started: ${method} ${originalUrl} from ${ip}`);

  // Log GraphQL operation if present
  if (req.body && req.body.operationName) {
    logger.debug(`GraphQL operation: ${req.body.operationName}`);
  }

  // Capture response finish
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    const contentLength = res.get('content-length') || '0';

    const logLevel = statusCode >= 400 ? 'warn' : 'info';
    const message = `Request completed: ${method} ${originalUrl} ${statusCode} ${contentLength}b ${duration}ms`;

    logger.log(logLevel, message, {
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

// GraphQL specific logging middleware
export function graphqlLogger(info: any) {
  const { operationName, variables } = info;
  const start = Date.now();

  return {
    didEncounterErrors: (errors: any[]) => {
      const duration = Date.now() - start;
      if (errors.length > 0) {
        logger.error(`GraphQL error in ${operationName}:`, {
          operationName,
          duration,
          variables,
          errors: errors.map(e => e.message),
        });
      }
    },
    willSendResponse: (response: any) => {
      const duration = Date.now() - start;
      logger.info(`GraphQL operation ${operationName} completed in ${duration}ms`, {
        operationName,
        duration,
        variables,
        hasErrors: response.errors && response.errors.length > 0,
      });
    },
  };
}