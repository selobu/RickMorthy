"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = validate;
exports.autoValidate = autoValidate;
exports.deprecated = deprecated;
exports.retry = retry;
exports.throttle = throttle;
exports.debounce = debounce;
exports.measureMemory = measureMemory;
require("reflect-metadata");
const perf_hooks_1 = require("perf_hooks");
__exportStar(require("./timing"), exports);
function validate(validator) {
    return function (target, propertyKey, parameterIndex) {
        if (propertyKey === undefined) {
            return;
        }
        const existingValidators = Reflect.getOwnMetadata('validators', target, propertyKey) || [];
        existingValidators.push({ index: parameterIndex, validator });
        Reflect.defineMetadata('validators', existingValidators, target, propertyKey);
    };
}
function autoValidate() {
    return function (target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        descriptor.value = function (...args) {
            const validators = Reflect.getOwnMetadata('validators', target, propertyKey) || [];
            validators.forEach(({ index, validator }) => {
                if (index < args.length) {
                    if (!validator(args[index])) {
                        throw new Error(`Validation failed for parameter at index ${index} in method ${methodName}`);
                    }
                }
            });
            return originalMethod.apply(this, args);
        };
        return descriptor;
    };
}
function deprecated(message) {
    return function (_target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        const className = _target.constructor.name;
        const deprecationMessage = message || `${className}.${methodName} is deprecated`;
        descriptor.value = function (...args) {
            console.warn(`⚠️ DEPRECATED: ${deprecationMessage}`);
            return originalMethod.apply(this, args);
        };
        return descriptor;
    };
}
function retry(maxRetries = 3, delayMs = 1000) {
    return function (_target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        descriptor.value = async function (...args) {
            let lastError;
            for (let attempt = 1; attempt <= maxRetries; attempt++) {
                try {
                    return await originalMethod.apply(this, args);
                }
                catch (error) {
                    lastError = error;
                    if (attempt < maxRetries) {
                        console.warn(`🔄 [${methodName}] Attempt ${attempt} failed, retrying in ${delayMs}ms:`, error);
                        await new Promise(resolve => setTimeout(resolve, delayMs));
                    }
                }
            }
            console.error(`❌ [${methodName}] All ${maxRetries} attempts failed`);
            throw lastError;
        };
        return descriptor;
    };
}
function throttle(delayMs) {
    let lastCallTime = 0;
    return function (_target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        descriptor.value = function (...args) {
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
function debounce(delayMs) {
    let timeoutId = null;
    return function (_target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        descriptor.value = function (...args) {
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
function measureMemory() {
    return function (_target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        descriptor.value = function (...args) {
            if (global.gc) {
                global.gc();
            }
            const memoryBefore = process.memoryUsage();
            const startTime = perf_hooks_1.performance.now();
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
                        const endTime = perf_hooks_1.performance.now();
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
                const endTime = perf_hooks_1.performance.now();
                console.log(`🧠 [${methodName}] Memory after:`, {
                    heapUsed: `${Math.round(memoryAfter.heapUsed / 1024 / 1024)}MB`,
                    heapTotal: `${Math.round(memoryAfter.heapTotal / 1024 / 1024)}MB`,
                    rss: `${Math.round(memoryAfter.rss / 1024 / 1024)}MB`,
                    heapUsedDelta: `${Math.round((memoryAfter.heapUsed - memoryBefore.heapUsed) / 1024 / 1024)}MB`,
                    executionTime: `${(endTime - startTime).toFixed(2)}ms`
                });
                return result;
            }
            catch (error) {
                const memoryAfter = process.memoryUsage();
                const endTime = perf_hooks_1.performance.now();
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
//# sourceMappingURL=index.js.map