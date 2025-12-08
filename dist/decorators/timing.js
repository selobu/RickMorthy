"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.timing = timing;
exports.timingAll = timingAll;
exports.logParam = logParam;
exports.trackAccess = trackAccess;
exports.measureExecutionTime = measureExecutionTime;
exports.cache = cache;
const perf_hooks_1 = require("perf_hooks");
function timing(label) {
    return function (target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        const timingLabel = label || `${target.constructor.name}.${methodName}`;
        descriptor.value = function (...args) {
            const startTime = perf_hooks_1.performance.now();
            console.log(`🚀 [${timingLabel}] Starting execution...`);
            try {
                const result = originalMethod.apply(this, args);
                if (result instanceof Promise) {
                    return result
                        .then((resolvedResult) => {
                        const endTime = perf_hooks_1.performance.now();
                        const executionTimeMs = endTime - startTime;
                        console.log(`✅ [${timingLabel}] Completed in ${executionTimeMs.toFixed(2)}ms`);
                        return resolvedResult;
                    })
                        .catch((error) => {
                        const endTime = perf_hooks_1.performance.now();
                        const executionTimeMs = endTime - startTime;
                        console.error(`❌ [${timingLabel}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
                        throw error;
                    });
                }
                const endTime = perf_hooks_1.performance.now();
                const executionTimeMs = endTime - startTime;
                console.log(`✅ [${timingLabel}] Completed in ${executionTimeMs.toFixed(2)}ms`);
                return result;
            }
            catch (error) {
                const endTime = perf_hooks_1.performance.now();
                const executionTimeMs = endTime - startTime;
                console.error(`❌ [${timingLabel}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
                throw error;
            }
        };
        return descriptor;
    };
}
function timingAll(labelPrefix) {
    return function (constructor) {
        if (typeof constructor !== 'function' || !constructor.prototype) {
            return constructor;
        }
        const prototype = constructor.prototype;
        const methodNames = Object.getOwnPropertyNames(prototype)
            .filter(name => name !== 'constructor')
            .filter(name => {
            const descriptor = Object.getOwnPropertyDescriptor(prototype, name);
            return descriptor && typeof descriptor.value === 'function';
        });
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
function logParam(target, propertyKey, parameterIndex) {
    const existingMetadata = Reflect.getOwnMetadata('logParams', target, propertyKey) || [];
    existingMetadata.push(parameterIndex);
    Reflect.defineMetadata('logParams', existingMetadata, target, propertyKey);
}
function trackAccess(target, propertyKey) {
    let value;
    const getter = function () {
        console.log(`📊 Getting value of ${String(propertyKey)}:`, value);
        return value;
    };
    const setter = function (newValue) {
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
async function measureExecutionTime(fn, label = 'Function') {
    const startTime = perf_hooks_1.performance.now();
    console.log(`🚀 [${label}] Starting execution...`);
    try {
        const result = await Promise.resolve(fn());
        const endTime = perf_hooks_1.performance.now();
        const executionTimeMs = endTime - startTime;
        console.log(`✅ [${label}] Completed in ${executionTimeMs.toFixed(2)}ms`);
        return { result, executionTimeMs };
    }
    catch (error) {
        const endTime = perf_hooks_1.performance.now();
        const executionTimeMs = endTime - startTime;
        console.error(`❌ [${label}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
        throw error;
    }
}
function cache(ttl) {
    const cacheStore = new Map();
    return function (_target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        descriptor.value = function (...args) {
            const cacheKey = `${methodName}:${JSON.stringify(args)}`;
            const now = Date.now();
            const cached = cacheStore.get(cacheKey);
            if (cached && (!ttl || now - cached.timestamp < ttl)) {
                console.log(`💾 [${methodName}] Cache hit`);
                return cached.value;
            }
            console.log(`💾 [${methodName}] Cache miss`);
            const result = originalMethod.apply(this, args);
            if (result instanceof Promise) {
                return result.then((resolvedResult) => {
                    cacheStore.set(cacheKey, { value: resolvedResult, timestamp: now });
                    return resolvedResult;
                });
            }
            cacheStore.set(cacheKey, { value: result, timestamp: now });
            return result;
        };
        return descriptor;
    };
}
//# sourceMappingURL=timing.js.map