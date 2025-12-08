export declare function timing(label?: string): MethodDecorator;
export declare function timingAll(labelPrefix?: string): ClassDecorator;
export declare function logParam(target: Object, propertyKey: string | symbol, parameterIndex: number): void;
export declare function trackAccess(target: Object, propertyKey: string | symbol): void;
export declare function measureExecutionTime<T>(fn: () => T | Promise<T>, label?: string): Promise<{
    result: T;
    executionTimeMs: number;
}>;
export declare function cache(ttl?: number): MethodDecorator;
//# sourceMappingURL=timing.d.ts.map