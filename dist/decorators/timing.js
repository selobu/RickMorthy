"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.timing = timing;
exports.timingAll = timingAll;
exports.measureExecutionTime = measureExecutionTime;
function timing(label) {
    return function (_target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        const methodName = String(propertyKey);
        const timingLabel = label || methodName;
        descriptor.value = function (...args) {
            const startTime = process.hrtime.bigint();
            console.log(`[${timingLabel}] Starting execution...`);
            try {
                const result = originalMethod.apply(this, args);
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
                }
                else {
                    const endTime = process.hrtime.bigint();
                    const executionTimeMs = Number(endTime - startTime) / 1_000_000;
                    console.log(`[${timingLabel}] Completed in ${executionTimeMs.toFixed(2)}ms`);
                    return result;
                }
            }
            catch (error) {
                const endTime = process.hrtime.bigint();
                const executionTimeMs = Number(endTime - startTime) / 1_000_000;
                console.error(`[${timingLabel}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
                throw error;
            }
        };
        return descriptor;
    };
}
function timingAll(labelPrefix) {
    return function (constructor) {
        const prototype = constructor.prototype;
        const methodNames = Object.getOwnPropertyNames(prototype)
            .filter(name => name !== 'constructor')
            .filter(name => typeof prototype[name] === 'function');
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
async function measureExecutionTime(fn, label = 'Function') {
    const startTime = process.hrtime.bigint();
    console.log(`[${label}] Starting execution...`);
    try {
        const result = await Promise.resolve(fn());
        const endTime = process.hrtime.bigint();
        const executionTimeMs = Number(endTime - startTime) / 1_000_000;
        console.log(`[${label}] Completed in ${executionTimeMs.toFixed(2)}ms`);
        return { result, executionTimeMs };
    }
    catch (error) {
        const endTime = process.hrtime.bigint();
        const executionTimeMs = Number(endTime - startTime) / 1_000_000;
        console.error(`[${label}] Failed after ${executionTimeMs.toFixed(2)}ms:`, error);
        throw error;
    }
}
//# sourceMappingURL=timing.js.map