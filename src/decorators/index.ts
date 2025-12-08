/**
 * Standard TypeScript Decorators
 * 
 * This module provides a collection of standard decorators for common use cases.
 * All decorators follow TypeScript's decorator specification and support metadata reflection.
 * 
 * IMPORTANT: reflect-metadata must be imported in the main entry file (app.ts) before any decorators are used.
 */

// Import performance API for timing measurements
import { performance } from 'perf_hooks';

export * from './timing';

/**
 * Decorator factory for validating method parameters
 * 
 * @param validator - Function that validates the parameter
 * @returns Parameter decorator
 */
export function validate(validator: (value: any) => boolean): ParameterDecorator {
  return function (target: Object, propertyKey: string | symbol | undefined, parameterIndex: number) {
    // For parameter decorators, propertyKey can be undefined for constructor parameters
    if (propertyKey === undefined) {
      return;
    }
    
    const existingValidators: Array<{ index: number; validator: (value: any) => boolean }> = 
      Reflect.getOwnMetadata('validators', target, propertyKey) || [];
    
    existingValidators.push({ index: parameterIndex, validator });
    Reflect.defineMetadata('validators', existingValidators, target, propertyKey);
  };
}

/**
 * Method decorator that automatically validates parameters before execution
 */
export function autoValidate(): MethodDecorator {
  return function (
    target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    
    descriptor.value = function (...args: any[]) {
      const validators: Array<{ index: number; validator: (value: any) => boolean }> = 
        Reflect.getOwnMetadata('validators', target, propertyKey) || [];
      
      // Validate all parameters
      validators.forEach(({ index, validator }) => {
        if (index < args.length) {
          if (!validator(args[index])) {
            throw new Error(
              `Validation failed for parameter at index ${index} in method ${methodName}`
            );
          }
        }
      });
      
      return originalMethod.apply(this, args);
    };
    
    return descriptor;
  };
}

/**
 * Decorator for marking methods as deprecated
 * 
 * @param message - Optional deprecation message
 * @returns Method decorator
 */
export function deprecated(message?: string): MethodDecorator {
  return function (
    _target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    const className = _target.constructor.name;
    const deprecationMessage = message || `${className}.${methodName} is deprecated`;
    
    descriptor.value = function (...args: any[]) {
      console.warn(`⚠️ DEPRECATED: ${deprecationMessage}`);
      return originalMethod.apply(this, args);
    };
    
    return descriptor;
  };
}

/**
 * Decorator for retrying failed method calls
 * 
 * @param maxRetries - Maximum number of retry attempts
 * @param delayMs - Delay between retries in milliseconds
 * @returns Method decorator
 */
export function retry(maxRetries: number = 3, delayMs: number = 1000): MethodDecorator {
  return function (
    _target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    
    descriptor.value = async function (...args: any[]) {
      let lastError: Error;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          return await originalMethod.apply(this, args);
        } catch (error) {
          lastError = error as Error;
          
          if (attempt < maxRetries) {
            console.warn(
              `🔄 [${methodName}] Attempt ${attempt} failed, retrying in ${delayMs}ms:`,
              error
            );
            await new Promise(resolve => setTimeout(resolve, delayMs));
          }
        }
      }
      
      console.error(`❌ [${methodName}] All ${maxRetries} attempts failed`);
      throw lastError!;
    };
    
    return descriptor;
  };
}

/**
 * Decorator for throttling method calls
 * 
 * @param delayMs - Minimum delay between calls in milliseconds
 * @returns Method decorator
 */
export function throttle(delayMs: number): MethodDecorator {
  let lastCallTime = 0;
  
  return function (
    _target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    
    descriptor.value = function (...args: any[]) {
      const now = Date.now();
      const timeSinceLastCall = now - lastCallTime;
      
      if (timeSinceLastCall < delayMs) {
        console.log(`⏳ [${methodName}] Throttled, skipping call`);
        return;
      }
      
      lastCallTime = now;
      return originalMethod.apply(this, args);
    };
    
    return descriptor;
  };
}

/**
 * Decorator for debouncing method calls
 * 
 * @param delayMs - Debounce delay in milliseconds
 * @returns Method decorator
 */
export function debounce(delayMs: number): MethodDecorator {
  let timeoutId: NodeJS.Timeout | null = null;
  
  return function (
    _target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    
    descriptor.value = function (...args: any[]) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        console.log(`⏳ [${methodName}] Debounced, resetting timer`);
      }
      
      return new Promise((resolve) => {
        timeoutId = setTimeout(() => {
          console.log(`🚀 [${methodName}] Executing after debounce`);
          const result = originalMethod.apply(this, args);
          resolve(result);
          timeoutId = null;
        }, delayMs);
      });
    };
    
    return descriptor;
  };
}

/**
 * Decorator for measuring memory usage of method calls
 * 
 * @returns Method decorator
 */
export function measureMemory(): MethodDecorator {
  return function (
    _target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    
    descriptor.value = function (...args: any[]) {
      if (global.gc) {
        global.gc(); // Force garbage collection if available
      }
      
      const memoryBefore = process.memoryUsage();
      const startTime = performance.now();
      
      console.log(`🧠 [${methodName}] Memory before:`, {
        heapUsed: `${Math.round(memoryBefore.heapUsed / 1024 / 1024)}MB`,
        heapTotal: `${Math.round(memoryBefore.heapTotal / 1024 / 1024)}MB`,
        rss: `${Math.round(memoryBefore.rss / 1024 / 1024)}MB`
      });
      
      try {
        const result = originalMethod.apply(this, args);
        
        if (result instanceof Promise) {
          return result.then((resolvedResult) => {
            const memoryAfter = process.memoryUsage();
            const endTime = performance.now();
            
            console.log(`🧠 [${methodName}] Memory after:`, {
              heapUsed: `${Math.round(memoryAfter.heapUsed / 1024 / 1024)}MB`,
              heapTotal: `${Math.round(memoryAfter.heapTotal / 1024 / 1024)}MB`,
              rss: `${Math.round(memoryAfter.rss / 1024 / 1024)}MB`,
              heapUsedDelta: `${Math.round((memoryAfter.heapUsed - memoryBefore.heapUsed) / 1024 / 1024)}MB`,
              executionTime: `${(endTime - startTime).toFixed(2)}ms`
            });
            
            return resolvedResult;
          });
        }
        
        const memoryAfter = process.memoryUsage();
        const endTime = performance.now();
        
        console.log(`🧠 [${methodName}] Memory after:`, {
          heapUsed: `${Math.round(memoryAfter.heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(memoryAfter.heapTotal / 1024 / 1024)}MB`,
          rss: `${Math.round(memoryAfter.rss / 1024 / 1024)}MB`,
          heapUsedDelta: `${Math.round((memoryAfter.heapUsed - memoryBefore.heapUsed) / 1024 / 1024)}MB`,
          executionTime: `${(endTime - startTime).toFixed(2)}ms`
        });
        
        return result;
      } catch (error) {
        const memoryAfter = process.memoryUsage();
        const endTime = performance.now();
        
        console.error(`🧠 [${methodName}] Memory after error:`, {
          heapUsed: `${Math.round(memoryAfter.heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(memoryAfter.heapTotal / 1024 / 1024)}MB`,
          rss: `${Math.round(memoryAfter.rss / 1024 / 1024)}MB`,
          heapUsedDelta: `${Math.round((memoryAfter.heapUsed - memoryBefore.heapUsed) / 1024 / 1024)}MB`,
          executionTime: `${(endTime - startTime).toFixed(2)}ms`
        });
        
        throw error;
      }
    };
    
    return descriptor;
  };
}