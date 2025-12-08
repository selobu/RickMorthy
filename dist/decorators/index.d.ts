import 'reflect-metadata';
export * from './timing';
export declare function validate(validator: (value: any) => boolean): ParameterDecorator;
export declare function autoValidate(): MethodDecorator;
export declare function deprecated(message?: string): MethodDecorator;
export declare function retry(maxRetries?: number, delayMs?: number): MethodDecorator;
export declare function throttle(delayMs: number): MethodDecorator;
export declare function debounce(delayMs: number): MethodDecorator;
export declare function measureMemory(): MethodDecorator;
//# sourceMappingURL=index.d.ts.map