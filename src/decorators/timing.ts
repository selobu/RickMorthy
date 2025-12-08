/**
 * Timing decorator for measuring method execution time
 * 
 * This decorator measures the execution time of a method and logs it to the console.
 * It can be applied to both synchronous and asynchronous methods.
 * 
 * @param label - Optional label for the timing measurement. If not provided, uses method name.
 * @returns Method decorator
 */
export function timing(label?: string): MethodDecorator {
  return function (
    _target: Object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;
    const methodName = String(propertyKey);
    const timingLabel = label || methodName;

    descriptor.value = function (...args: any[]) {
      const startTime = process.hrtime.bigint();
      
      // Log start of execution
      console.log(`[${timingLabel}] Starting execution...`);
      
      try {
        // Call the original method
        const result = originalMethod.apply(this, args);
        
        // Handle async methods
        if (result instanceof Promise) {
          return result.then((resolvedResult) => {
            const endTime = process.hrtime.bigint();
            const executionTimeMs = Number(endTime - startTime) / 1_000_000;
            
            console.log(`[${timingLabel}] Completed in ${executionTimeMs.toFixed(2)}ms`);
            return resolvedResult;
          }).catch((error) => {
            const endTime = process.hrtime.bigint();
            const executionTimeMs = Number(endTime - startTime) / 1_000_000;
            
            console.error(`[${timingLabel}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
            throw error;
          });
        } else {
          // Handle sync methods
          const endTime = process.hrtime.bigint();
          const executionTimeMs = Number(endTime - startTime) / 1_000_000;
          
          console.log(`[${timingLabel}] Completed in ${executionTimeMs.toFixed(2)}ms`);
          return result;
        }
      } catch (error) {
        // Handle sync errors
        const endTime = process.hrtime.bigint();
        const executionTimeMs = Number(endTime - startTime) / 1_000_000;
        
        console.error(`[${timingLabel}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
        throw error;
      }
    };

    return descriptor;
  };
}

/**
 * Class decorator that applies timing to all methods
 * 
 * This decorator automatically applies the timing decorator to all methods
 * of a class (excluding constructor and private methods).
 * 
 * @param labelPrefix - Optional prefix for all timing labels
 * @returns Class decorator
 */
export function timingAll(labelPrefix?: string): ClassDecorator {
  return function <TFunction extends Function>(constructor: TFunction): TFunction {
    const prototype = constructor.prototype;
    
    // Get all method names from the prototype
    const methodNames = Object.getOwnPropertyNames(prototype)
      .filter(name => name !== 'constructor')
      .filter(name => typeof prototype[name] === 'function');
    
    // Apply timing decorator to each method
    methodNames.forEach(methodName => {
      const descriptor = Object.getOwnPropertyDescriptor(prototype, methodName);
      if (descriptor && typeof descriptor.value === 'function') {
        const timingLabel = labelPrefix ? `${labelPrefix}.${methodName}` : methodName;
        const timingDecorator = timing(timingLabel);
        timingDecorator(prototype, methodName, descriptor);
        Object.defineProperty(prototype, methodName, descriptor);
      }
    });
    
    return constructor;
  };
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
  const startTime = process.hrtime.bigint();
  
  console.log(`[${label}] Starting execution...`);
  
  try {
    const result = await Promise.resolve(fn());
    const endTime = process.hrtime.bigint();
    const executionTimeMs = Number(endTime - startTime) / 1_000_000;
    
    console.log(`[${label}] Completed in ${executionTimeMs.toFixed(2)}ms`);
    return { result, executionTimeMs };
  } catch (error) {
    const endTime = process.hrtime.bigint();
    const executionTimeMs = Number(endTime - startTime) / 1_000_000;
    
    console.error(`[${label}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
    throw error;
  }
}