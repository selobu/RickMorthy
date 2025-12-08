import Redis from 'ioredis';
export declare class CacheService {
    private client;
    private isConnected;
    private readonly RECONNECT_DELAY;
    private readonly MAX_RECONNECT_ATTEMPTS;
    constructor();
    private initializeRedis;
    private setupEventListeners;
    get(key: string): Promise<string | null>;
    set(key: string, value: string, ttlSeconds?: number): Promise<boolean>;
    delete(key: string): Promise<boolean>;
    deletePattern(pattern: string): Promise<number>;
    exists(key: string): Promise<boolean>;
    expire(key: string, seconds: number): Promise<boolean>;
    ttl(key: string): Promise<number>;
    flushAll(): Promise<boolean>;
    getStats(): Promise<{
        connected: boolean;
        memory: any;
        keys: number;
        info: any;
    }>;
    healthCheck(): Promise<{
        healthy: boolean;
        message: string;
        latency?: number;
    }>;
    disconnect(): Promise<void>;
    isReady(): boolean;
    getClient(): Redis | null;
    getPipeline(): import("ioredis").ChainableCommander;
    incr(key: string): Promise<number>;
    del(key: string): Promise<number>;
}
export declare function connectRedis(): Promise<CacheService>;
export declare function getCacheService(): CacheService | null;
export declare function disconnectRedis(): Promise<void>;
//# sourceMappingURL=redis.d.ts.map