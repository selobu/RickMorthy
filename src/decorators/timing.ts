// Import performance API for timing measurements
import { performance } from 'perf_hooks';

/**
 * Standard TypeScript decorator for measuring method execution time
 * 
 * This decorator measures the execution time of a method and logs it.
 * It supports both synchronous and asynchronous methods.
 * 
 * @param label - Optional label for the timing measurement. If not provided, uses method name.
 * @returns Method decorator
 */
export function timing(label?: string): MethodDecorator {
  return function (
    target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    const timingLabel = label || `${target.constructor.name}.${methodName}`;

    // Override the method
    descriptor.value = function (...args: any[]) {
      const startTime = performance.now();
      
      console.log(`🚀 [${timingLabel}] Starting execution...`);
      
      try {
        // Call the original method
        const result = originalMethod.apply(this, args);
        
        // Handle async methods
        if (result instanceof Promise) {
          return result
            .then((resolvedResult) => {
              const endTime = performance.now();
              const executionTimeMs = endTime - startTime;
              
              console.log(`✅ [${timingLabel}] Completed in ${executionTimeMs.toFixed(2)}ms`);
              return resolvedResult;
            })
            .catch((error) => {
              const endTime = performance.now();
              const executionTimeMs = endTime - startTime;
              
              console.error(`❌ [${timingLabel}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
              throw error;
            });
        }
        
        // Handle sync methods
        const endTime = performance.now();
        const executionTimeMs = endTime - startTime;
        
        console.log(`✅ [${timingLabel}] Completed in ${executionTimeMs.toFixed(2)}ms`);
        return result;
      } catch (error) {
        // Handle sync errors
        const endTime = performance.now();
        const executionTimeMs = endTime - startTime;
        
        console.error(`❌ [${timingLabel}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
        throw error;
      }
    };

    return descriptor;
  };
}

/**
 * Class decorator factory that applies timing to all methods
 * 
 * @param labelPrefix - Optional prefix for all timing labels
 * @returns Class decorator
 */
export function timingAll(labelPrefix?: string): ClassDecorator {
  return function <TFunction extends Function>(constructor: TFunction): TFunction | void {
    // Type guard to ensure it's a constructible function
    if (typeof constructor !== 'function' || !constructor.prototype) {
      return constructor;
    }
    
    const prototype = constructor.prototype;
    
    // Get all method names from the prototype
    const methodNames = Object.getOwnPropertyNames(prototype)
      .filter(name => name !== 'constructor')
      .filter(name => {
        const descriptor = Object.getOwnPropertyDescriptor(prototype, name);
        return descriptor && typeof descriptor.value === 'function';
      });
    
    // Apply timing decorator to each method
    methodNames.forEach(methodName => {
      const descriptor = Object.getOwnPropertyDescriptor(prototype, methodName);
      if (descriptor) {
        const timingLabel = labelPrefix 
          ? `${labelPrefix}.${methodName}`
          : `${constructor.name}.${methodName}`;
        
        const timingDecorator = timing(timingLabel);
        timingDecorator(prototype, methodName, descriptor);
        
        Object.defineProperty(prototype, methodName, descriptor);
      }
    });
    
    return constructor;
  };
}

/**
 * Parameter decorator for logging method arguments
 * 
 * @param target - Target object
 * @param propertyKey - Method name
 * @param parameterIndex - Index of the parameter
 */
export function logParam(target: Object, propertyKey: string | symbol, parameterIndex: number): void {
  const existingMetadata: number[] = Reflect.getOwnMetadata('logParams', target, propertyKey) || [];
  existingMetadata.push(parameterIndex);
  Reflect.defineMetadata('logParams', existingMetadata, target, propertyKey);
}

/**
 * Property decorator for tracking property access
 * 
 * @param target - Target object
 * @param propertyKey - Property name
 */
export function trackAccess(target: Object, propertyKey: string | symbol): void {
  let value: any;
  
  const getter = function() {
    console.log(`📊 Getting value of ${String(propertyKey)}:`, value);
    return value;
  };
  
  const setter = function(newValue: any) {
    console.log(`📊 Setting value of ${String(propertyKey)} to:`, newValue);
    value = newValue;
  };
  
  Object.defineProperty(target, propertyKey, {
    get: getter,
    set: setter,
    enumerable: true,
    configurable: true
  });
}

/**
 * Utility function to measure execution time of any function
 * 
 * @param fn - Function to measure
 * @param label - Label for the measurement
 * @returns The result of the function and the execution time in milliseconds
 */
export async function measureExecutionTime<T>(
  fn: () => T | Promise<T>,
  label: string = 'Function'
): Promise<{ result: T; executionTimeMs: number }> {
  const startTime = performance.now();
  
  console.log(`🚀 [${label}] Starting execution...`);
  
  try {
    const result = await Promise.resolve(fn());
    const endTime = performance.now();
    const executionTimeMs = endTime - startTime;
    
    console.log(`✅ [${label}] Completed in ${executionTimeMs.toFixed(2)}ms`);
    return { result, executionTimeMs };
  } catch (error) {
    const endTime = performance.now();
    const executionTimeMs = endTime - startTime;
    
    console.error(`❌ [${label}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
    throw error;
  }
}

/**
 * Cache decorator for memoizing method results
 * 
 * @param ttl - Time to live in milliseconds (optional)
 * @returns Method decorator
 */
export function cache(ttl?: number): MethodDecorator {
  const cacheStore = new Map<string, { value: any; timestamp: number }>();
  return function (
    _target: Object,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    
    descriptor.value = function (...args: any[]) {
      const cacheKey = `${methodName}:${JSON.stringify(args)}`;
      const now = Date.now();
      
      // Check cache
      const cached = cacheStore.get(cacheKey);
      if (cached && (!ttl || now - cached.timestamp < ttl)) {
        console.log(`💾 [${methodName}] Cache hit`);
        return cached.value;
      }
      
      console.log(`💾 [${methodName}] Cache miss`);
      const result = originalMethod.apply(this, args);
      
      // Handle async methods
      if (result instanceof Promise) {
        return result.then((resolvedResult) => {
          cacheStore.set(cacheKey, { value: resolvedResult, timestamp: now });
          return resolvedResult;
        });
      }
      
      // Handle sync methods
      cacheStore.set(cacheKey, { value: result, timestamp: now });
      return result;
    };
    
    return descriptor;
  };
}