export declare function timing(label?: string): MethodDecorator;
export declare function timingAll(labelPrefix?: string): ClassDecorator;
export declare function measureExecutionTime<T>(fn: () => T | Promise<T>, label?: string): Promise<{
    result: T;
    executionTimeMs: number;
}>;
//# sourceMappingURL=timing.d.ts.map